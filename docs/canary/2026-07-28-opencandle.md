# OpenCandle 本地 canary

日期：2026-07-28
状态：通过

## 范围

- 上游仓库：`Kahtaf/OpenCandle`
- 上游提交：`b7a4bcc6fec6486050e3364956b035fc4b5f7aa9`
- 上游版本：`0.13.0`
- ddg-kit：当前工作区本地 tarball
- 操作位置：独立浅 clone
- 未创建提交、远程、push、PR 或发布

本次只验证 `src/providers/web-search.ts` 的 DDG Web/News 能力。OpenCandle 的
SQLite、GUI、agent 和其他 provider 不在范围内。

## 迁移改动

- 依赖从 `duck-duck-scrape` 换为本地 `ddg-kit` tarball
- provider 的 value/type import 换为 `ddg-kit`
- provider 测试改为 partial mock，保留真实枚举和 `DdgError`
- 错误测试从旧错误文案改为 `BOT_CHALLENGE` typed error

OpenCandle 不向第三个参数传 Needle 配置，因此无需请求参数映射。Web 和 News
结果字段满足现有映射函数。

## 验证结果

- 原始 provider 基线：37/37 通过
- 迁移后 provider 测试：37/37 通过
- `tsc --noEmit`：通过
- 相关文件 Biome check：通过
- live News：返回 3 条结果
- live 映射：`provider: ddg`，结果类别为 `news`

安装使用 `npm ci --ignore-scripts`。当前 Windows 环境缺少
`better-sqlite3` 从源码构建所需的 VC++ toolset，但该原生模块不参与 DDG
provider。本次没有运行 OpenCandle 全仓 gates。

## 发现

OpenCandle 当前 OpenSpec 仍把实现依赖写成 `duck-duck-scrape`。路线图约束本次
canary 只替换依赖、import、mock 和错误映射，所以临时迁移没有修改 OpenSpec。
如果准备提交上游 PR，应把现行 spec 的依赖名称同步为 `ddg-kit`。
