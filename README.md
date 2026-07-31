# sfmc-module-example

SFMC SAPI 模块模板。clone 后先改名，再在平台主仓联调。

## 一次性设置

```bash
node scripts/rename.mjs my-feature --scope <你的npm用户名> --name "我的功能"
# 官方模块: --official（包名 @sfmc-bds/module-<id>）
npm install
npm run typecheck
npm test
```

推荐扩展（打开仓时会提示）：**ESLint**（诊断 `@sfmc-bds/eslint-plugin`）、**SFMC Module**、**Node.js Test Runner**。

```bash
npm run lint
```

## 日常开发

在模块仓：`npm test`，或扩展 `SFMC: Run Module Tests` / `SFMC: Start Watch`（设置 `sfmc.root` 指向平台工作目录）。

在平台工作目录联调：

```bash
sfmc mod install my-feature --from dir:<本仓绝对路径> --link
sfmc mod enable my-feature
sfmc mod reload
```

## 发布

```bash
node <主仓>/tools/verify-module-publish.mjs   # 可选预检
npm publish --access public
```

也可使用 `.github/workflows/release.yml`（Trusted Publishing + 薄 index PR）。详见主仓 `docs/dev/publish.md`。

## 目录结构

```text
.
├── package.json
├── .vscode/          # ESLint / SFMC Module / 测试推荐扩展
├── eslint.config.js
├── scripts/rename.mjs
├── sapi/
│   ├── manifest.json
│   ├── tsconfig.json
│   └── src/index.ts
├── test/
└── .github/workflows/
```

## 注意

- `descriptor.id` 必须与 `sapi/manifest.json` 的 `id` 一致（逻辑 id，如 `feature-my-feature`）。
- 修改 `manifest.json` 后需重启 BDS；Watch / `mod reload` 不会热更启动期缓存。
