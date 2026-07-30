#!/usr/bin/env node
// @ts-check
/**
 * test/mock-minecraft-loader.mjs — Node ESM loader hook
 *
 * 拦截 @minecraft/* 的 import：读其 index.d.ts 的导出名，生成 ESM stub。
 * npm 上的 @minecraft/* 只发 .d.ts，没有 runtime index.js。
 *
 * 用法（须在 tsx 之前 --import）：
 *   "test": "node --test --import ./test/mock-minecraft-loader.mjs --import tsx/esm test/*.test.ts"
 */

import fs from "node:fs";
import { createRequire, register } from "node:module";
import path from "node:path";

register(import.meta.url);

const require = createRequire(import.meta.url);

const MINE = new Set([
  "@minecraft/server",
  "@minecraft/server-ui",
  "@minecraft/server-net",
  "@minecraft/server-admin",
  "@minecraft/server-gametest",
  "@minecraft/server-editor",
  "@minecraft/diagnostics",
  "@minecraft/vanilla-data",
]);

/** @type {Map<string, string>} */
const cache = new Map();

function isMine(specifier) {
  return MINE.has(specifier) || [...MINE].some((m) => specifier.startsWith(`${m}/`));
}

/** 从 package 的 index.d.ts 提取可运行时绑定的导出名（跳过 type/interface）。 */
function exportNamesFromDts(pkgName) {
  let pkgJsonPath;
  try {
    pkgJsonPath = require.resolve(`${pkgName}/package.json`);
  } catch {
    return [];
  }
  const dtsPath = path.join(path.dirname(pkgJsonPath), "index.d.ts");
  if (!fs.existsSync(dtsPath)) return [];
  const src = fs.readFileSync(dtsPath, "utf8");
  /** @type {Set<string>} */
  const names = new Set();

  for (const m of src.matchAll(/^export\s+(?:declare\s+)?(?:class|function|const|enum|namespace|var|let)\s+(\w+)/gm)) {
    names.add(m[1]);
  }
  for (const m of src.matchAll(/^export\s+\{([^}]+)\}/gm)) {
    for (const part of m[1].split(",")) {
      const seg = part.trim();
      if (!seg || seg.startsWith("type ")) continue;
      const asMatch = seg.match(/^(?:type\s+)?(\w+)(?:\s+as\s+(\w+))?$/);
      if (!asMatch) continue;
      /* `export { Foo as Bar }` → Bar；跳过纯 type re-export */
      if (/^type\s/.test(seg)) continue;
      names.add(asMatch[2] ?? asMatch[1]);
    }
  }
  return [...names];
}

/** 包未安装时的兜底导出名（SDK 会 import 这些）。 */
const FALLBACK_EXPORTS = {
  "@minecraft/diagnostics": ["sentry", "SentryEventLevel"],
  "@minecraft/vanilla-data": ["MinecraftBlockTypes", "MinecraftItemTypes", "MinecraftEntityTypes"],
  "@minecraft/server-admin": ["secrets", "variables", "SecretString", "ServerSecrets", "ServerVariables"],
};

function buildStubSource(pkgName) {
  const cached = cache.get(pkgName);
  if (cached) return cached;

  const fromDts = exportNamesFromDts(pkgName);
  const names = [...new Set([...fromDts, ...(FALLBACK_EXPORTS[pkgName] ?? [])])];
  const lines = [
    "const noop = () => {};",
    "const evBus = () => ({ subscribe: noop, unsubscribe: noop });",
    "function stub(name) {",
    "  function Ctor() { return Object.create(null); }",
    "  Object.defineProperty(Ctor, 'name', { value: name });",
    "  return new Proxy(Ctor, {",
    "    apply: () => undefined,",
    "    construct: () => new Proxy({}, { get: (_t, p) => typeof p === 'string' ? stub(p) : undefined }),",
    "    get(t, p) {",
    "      if (p === 'prototype') return t.prototype;",
    "      if (p === 'name' || p === 'length') return t[p];",
    "      if (typeof p === 'symbol') return undefined;",
    "      return stub(String(p));",
    "    },",
    "  });",
    "}",
  ];

  const specials = {
    system: `export const system = {
  afterEvents: { startup: evBus(), shutdown: evBus(), scriptEventReceive: evBus() },
  beforeEvents: { chatSend: evBus(), worldInitialize: evBus() },
  run: noop, runTimeout: () => 0, runInterval: () => 0, clearRun: noop,
  waitTicks: () => Promise.resolve(),
};`,
    world: `export const world = {
  afterEvents: { worldLoad: evBus(), playerSpawn: evBus(), chatSend: evBus(), entityDie: evBus(), itemUse: evBus(), blockBreak: evBus() },
  beforeEvents: { chatSend: evBus(), playerSpawn: evBus(), itemUse: evBus() },
  getDimension: () => ({ getEntities: () => [] }),
  getPlayers: () => [],
  getAllPlayers: () => [],
};`,
    http: `export const http = { request: async () => ({ status: 200, body: '{}' }) };`,
    HttpRequestMethod: `export const HttpRequestMethod = { Get: 'Get', Post: 'Post', Put: 'Put', Delete: 'Delete', Head: 'Head' };`,
    HttpRequest: `export class HttpRequest {
  constructor(uri) { this.uri = uri; this.method = 'Get'; this.headers = []; this.body = ''; }
  setMethod(m) { this.method = m; return this; }
  setBody(b) { this.body = b; return this; }
  setHeaders(h) { this.headers = h; return this; }
}`,
    secrets: `export const secrets = { get() { return undefined; } };`,
    variables: `export const variables = { get() { return undefined; } };`,
    sentry: `export const sentry = { init: noop, captureException: noop, captureEvent: noop, addBreadcrumb: noop };`,
    SentryEventLevel: `export const SentryEventLevel = { Error: 'error', Warning: 'warning', Info: 'info', Debug: 'debug' };`,
  };

  const emitted = new Set();
  for (const [name, code] of Object.entries(specials)) {
    if (names.includes(name) || name === "system" || name === "world") {
      lines.push(code);
      emitted.add(name);
    }
  }

  for (const name of names) {
    if (emitted.has(name)) continue;
    if (!/^[A-Za-z_$][\w$]*$/.test(name)) continue;
    lines.push(`export const ${name} = stub(${JSON.stringify(name)});`);
  }

  if (!emitted.has("system") && pkgName === "@minecraft/server") lines.push(specials.system);
  if (!emitted.has("world") && pkgName === "@minecraft/server") lines.push(specials.world);

  const source = lines.join("\n");
  cache.set(pkgName, source);
  return source;
}

export async function resolve(specifier, context, nextResolve) {
  if (isMine(specifier)) {
    const root = [...MINE].find((m) => specifier === m || specifier.startsWith(`${m}/`)) ?? specifier;
    return {
      url: `minecraft-stub:${root}`,
      shortCircuit: true,
    };
  }
  return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
  if (url.startsWith("minecraft-stub:")) {
    const pkgName = url.slice("minecraft-stub:".length);
    return {
      format: "module",
      shortCircuit: true,
      source: buildStubSource(pkgName),
    };
  }
  return nextLoad(url, context);
}
