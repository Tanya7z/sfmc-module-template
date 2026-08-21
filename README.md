> **已弃用**：请改用 `npm create @sfmc-bds/module@latest`（包 `@sfmc-bds/create-module`）。本仓库仅作历史存档。
# sfmc-module-example

SFMC SAPI 模块模板。clone 后先改名，再在本机用扩展与假引擎开发；真机联调时把模块 link 进 SFMC **工作目录**（含 `configs/`、`modules/`，不必是平台源码仓）。

## 最短成功路径

```bash
node scripts/rename.mjs my-feature --scope <你的npm用户名> --name "我的功能"
# 官方模块: --official（包名 @sfmc-bds/module-<id>）
npm install
npm run typecheck
npm test
npm run lint
```

用 VS Code / Cursor **单独打开本仓根**（含 `package.json` + `sapi/manifest.json`）。推荐扩展会提示安装：**ESLint**、**Prettier**、**SFMC Module**、**Node.js Test Runner**。

1. 侧栏点 **脚本沙箱**（或命令面板 `SFMC: 脚本沙箱`）— 不依赖 `sfmc.root`
2. 需要真机联调时：设 `sfmc.root` 为 SFMC 工作目录，再 `SFMC: Start Watch` / `SFMC: Reload to BDS`
3. 调试模块源码：`SFMC: 启动并调试`（playground-host + source map）

## 日常命令

| 命令                          | 作用                                         |
| ----------------------------- | -------------------------------------------- |
| `npm run build` / `typecheck` | `tsc --noEmit`                               |
| `npm test`                    | 假引擎 + `createSandbox`（minecraft-loader） |
| `npm run lint`                | ESLint（`@sfmc-bds/eslint-plugin`）          |
| `npm run format`              | Prettier                                     |

Testing 面板可跑 `test/**/*.test.ts`；或 `SFMC: Run Module Tests`（冒烟经 `!` + chatSend）。

## link 进工作目录

```bash
sfmc mod install my-feature --from dir:<本仓绝对路径> --link
sfmc mod enable my-feature
sfmc mod reload
```

`sfmc.root` 与 CLI 读写同一 `${工作目录}/modules/module-lock.json`。

## 发布

```bash
# 可选预检（在已装 SFMC 工具的环境）
node <SFMC平台仓>/tools/verify-module-publish.mjs
npm publish --access public
```

也可使用 `.github/workflows/release.yml`（Trusted Publishing + 薄 index PR）。详见平台文档 `docs/dev/publish.md`。

## 目录结构

```text
.
├── package.json          # exports → sapi/src/index.ts；scripts: build/test/lint/format
├── .vscode/              # ESLint / Prettier / SFMC Module / 测试
├── .sfmc/                # 脚本沙箱示例图（可改）
├── eslint.config.js
├── .prettierrc.json
├── scripts/rename.mjs
├── sapi/
│   ├── manifest.json     # schemaVersion 2；id = feature-<短名>
│   ├── tsconfig.json
│   └── src/index.ts      # export DESCRIPTOR + ModuleRegistry.register
├── test/
└── .github/workflows/
```

## 注意

- `DESCRIPTOR.id` / `MODULE_ID` 必须与 `sapi/manifest.json` 的 `id` 一致（逻辑 id，如 `feature-my-feature`）。
- 修改 `manifest.json` 后需重启 BDS；Watch / `mod reload` 不会热更启动期缓存。
- `npm test` 需要 `@sfmc-bds/sdk` 导出 `./testing` 与 `./testing/minecraft-loader`。若当前 npm beta 尚无 loader，可临时：`npm i file:<平台仓>/modules/sdk/@sfmc-sdk`。
- 术语：业务包叫**模块**；第三方 BP/RP 叫**附加包**；运行时根叫**工作目录**（`sfmc.root`）。
