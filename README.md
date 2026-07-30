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

## 日常开发（在平台主仓执行）

```bash
sfmc mod install my-feature --from dir:<本仓绝对路径> --link
sfmc mod enable my-feature
sfmc mod reload
sfmc mod watch
```

## 测试

```bash
sfmc mod test
# 或
npm test
```

## 发布

```bash
sfmc mod publish --dry-run
sfmc mod publish --bump patch
sfmc mod publish --gh-push
```

也可使用 `.github/workflows/release.yml`（Trusted Publishing + 薄 index PR）。

## 目录结构

```text
.
├── package.json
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
- 修改 `manifest.json` 后需重启 BDS；`sfmc mod watch` 不会热更启动期缓存。
