/**
 * test/example.test.ts — 模块 lifecycle + 命令冒烟
 *
 * 跑法：npm test（含 mock-minecraft-loader，拦截 @minecraft/*）
 */

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  assertMsg,
  createFakeDb,
  createFakePlayer,
  createFakeWorld,
  runCleanup,
  runLifecycle,
} from "@sfmc-bds/sdk/testing";

import { DESCRIPTOR, MODULE_ID, PERM } from "../sapi/src/index.js";

test("descriptor 已正确导出，id 与 manifest 一致", () => {
  assert.equal(DESCRIPTOR.id, MODULE_ID);
  assert.match(DESCRIPTOR.id, /^feature-[a-z][a-z0-9]*(-[a-z0-9]+)*$/);
  assert.equal(DESCRIPTOR.afterWorldLoad, false);
  assert.equal(typeof DESCRIPTOR.lifecycle.registerPermissions, "function");
  assert.equal(typeof DESCRIPTOR.lifecycle.registerCommands, "function");
  assert.equal(typeof DESCRIPTOR.lifecycle.registerEvents, "function");
  assert.equal(typeof DESCRIPTOR.lifecycle.init, "function");
  assert.equal(typeof DESCRIPTOR.lifecycle.cleanup, "function");
});

test("lifecycle: register* → init 全跑通", async () => {
  const world = createFakeWorld();
  const db = createFakeDb();
  const r = await runLifecycle(DESCRIPTOR, { world, db });
  assert.equal(r.ok, true, `lifecycle 抛出: ${r.error instanceof Error ? r.error.message : String(r.error)}`);
});

test("命令 example 触发后，玩家收到 §f[*] 前缀的 Msg.info", async () => {
  const player = createFakePlayer({ id: "tester-1", name: "tester" });

  DESCRIPTOR.lifecycle.registerPermissions?.();
  DESCRIPTOR.lifecycle.registerCommands?.();

  const { Command } = await import("@sfmc-bds/sdk/sapi/runtime");
  const entry = Command.list["example"];
  assert.ok(entry, "registerCommands 后 Command.list 应含 example");
  const handler = entry.callback as (p: typeof player) => unknown;

  handler(player);
  assert.ok(assertMsg(player, "示例模块已就绪", "§"), "玩家 log 应含预期文本");
  assert.equal(player.log.length, 1);
  assert.match(player.log[0]!, /^§f\[\*\] /);
});

test("命令 handler 接受 undefined player", async () => {
  DESCRIPTOR.lifecycle.registerPermissions?.();
  DESCRIPTOR.lifecycle.registerCommands?.();
  const { Command } = await import("@sfmc-bds/sdk/sapi/runtime");
  const entry = Command.list["example"];
  assert.ok(entry);
  assert.doesNotThrow(() => {
    (entry.callback as (p: undefined) => unknown)(undefined);
  });
});

test("cleanup 不抛错", async () => {
  const r = await runCleanup(DESCRIPTOR);
  assert.equal(r.ok, true, `cleanup 抛出: ${r.error instanceof Error ? r.error.message : String(r.error)}`);
});

test("PERM 格式正确", () => {
  assert.match(PERM, /^[a-z][a-z0-9_]*\.use$/);
});
