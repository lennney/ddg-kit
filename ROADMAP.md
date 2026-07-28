# ddg-kit 路线图

状态：R0–R7 已完成；`0.1.0` 本地正式版发布提交已完成，公开发布未授权。

## 产品目标

提供一个独立、低层、无 MCP 绑定的 Node.js/TypeScript DuckDuckGo 搜索包。
它是 `duck-duck-scrape` 常用 Web/News interface 的全新兼容实现，不继承旧仓库
历史，也不把 Agent Search 的聚合、排序、证据评分或 Token 预算放进来。

P0 完成的含义是“形成可审查的本地发布候选”，不等于已经发布、被下游采用或获得
独立验收。

## 已确认决定

- 首选包名：`ddg-kit`
- 仓库：独立本地仓库
- P0：Web + News
- 最低运行时：Node.js 18.17
- 发布、远程建仓、推送、外部 PR 和联系原作者：分别授权
- 实现来源：greenfield；公共 interface 和可观察行为用于兼容，不复制旧实现

## 交付顺序

### R0 — 仓库基线

状态：完成

产物：

- 本地 Git 仓库，默认分支 `main`
- npm/TypeScript 构建骨架
- Apache-2.0 许可证与来源声明
- 研究证据归档
- 路线图与模块设计

验收：

- `npm install`
- `npm run check`
- Git 能准确显示全部初始文件，且没有远程仓库和提交

### R1 — DDGK-001：公共 interface 与消费兼容

状态：完成

产物：

- `SafeSearchType`、`SearchTimeType`
- Web/News options、results 和 `DdgError`
- `search`、`searchNews`、`createDdgClient`
- 只读 default namespace façade
- packed-consumer fixtures

验收：

- named、namespace、default、dynamic import 全部通过
- ESM 与 CJS 在 Node 18、20、22 下从实际 tarball 安装通过
- enum 数值和主要字段由类型/运行时 fixture 锁定
- 不公开 transport 或 representation 内部 seam

### R2 — DDGK-002：HTTP transport

状态：完成

产物：

- 内部 transport port
- Undici production adapter
- fixture test adapter
- 显式代理、响应大小上限和凭证脱敏

验收：

- 代理启用、禁用和环境变量规则可观察且有测试
- 超时、取消、4xx、5xx、超大响应形成结构化结果
- 错误和日志不包含代理用户名、密码或 URL 凭证

### R3 — DDGK-003：Web 纵向切片

状态：完成

产物：

- preload URL 发现与校验
- Web 解析
- HTML 解析
- Lite 解析
- 有限 representation fallback

验收：

- 冻结 fixtures 覆盖 Web、HTML、Lite 和成功空结果
- challenge 立即停止，不进入下一 representation
- HTML 仅在规定条件下尝试 Lite
- offset、vqd 等不能保持的选项不得被静默忽略

### R4 — DDGK-004：News 纵向切片

状态：完成

产物：

- News token/request/parse 路径
- News options 和 result 映射

验收：

- News fixtures 通过
- News 失败不会降级成普通 Web 结果
- 时间、安全搜索、offset 和最大结果数语义明确

### R5 — DDGK-005：client 策略

状态：完成

产物：

- 默认 client façade
- 显式 client 实例
- 单次逻辑查询总 deadline
- AbortSignal 贯穿
- client 内有界 challenge cooldown

验收：

- fallback 不重置 deadline
- caller abort 保留原生 `AbortError`
- 默认 client 共享冷却，显式 client 相互隔离
- challenge 后没有自动重试

### R6 — DDGK-006：发布候选

状态：完成（仅本地、未发布）

产物：

- README 与迁移指南
- 完整负向 fixture
- Node 18/20/22 打包矩阵
- npm tarball 和内容清单
- license/provenance review

验收：

- 默认 CI 不访问真实 DDG
- `npm pack --dry-run` 仅包含预期文件
- 从 tarball 的 ESM/CJS 消费测试通过
- 已验证、未验证和已知限制分别列出
- 版本保持 private/未发布，直到获得单独授权

### R7 — 本地下游 canary

状态：完成；前三个本地 canary 已提供发布前接口反馈

记录：

- [`one-search-mcp` 本地 canary](docs/canary/2026-07-28-one-search-mcp.md)
- [`OpenCandle` 本地 canary](docs/canary/2026-07-28-opencandle.md)
- [`beeai-framework` 本地 canary](docs/canary/2026-07-28-beeai-framework.md)

覆盖顺序：

1. `one-search-mcp`
2. `OpenCandle`
3. `beeai-framework`
4. `@ericthered926/duckduckgo-mcp-server`
5. `duckduckgo-mcp-server`

前三个 canary 已提供足够的接口反馈。第四、第五个在首个外部维护者反馈前暂停，
避免扩散未经外部审查的迁移判断。

每个迁移只替换依赖、import、mock、必要的 typed error 映射和现行合同文档，
不顺带重构调用方。

### R8 — 公开发布与外部验证

状态：RC1 已拒绝；RC2 代码已接受；0.1.0 正式版差量已验证；外部动作未授权

本地准备：

- README、SECURITY、CHANGELOG、贡献指南和发布清单
- 冻结候选与独立发布审查
- 版本、仓库元数据、tarball 和哈希一致性

审查记录：

- `0.1.0-rc.1` 因 `RC1-001` 被独立审查拒绝：全新检出执行 `npm ci` 后，
  `npm run check` 返回 TS2307。
- `0.1.0-rc.2` 将 installed-tarball 类型 fixture 排除在根 TypeScript
  project 之外，并增加配置边界回归测试。
- 新审查者完成 RC2 全部强制检查，结论为 `accept with documented
  conditions`；未发现候选级阻断或条件性 finding。

外部门：

1. 创建公开仓库并推送固定候选
2. 创建并推送 `v0.1.0` annotated tag
3. 创建 GitHub Release，由 workflow 发布 npm `0.1.0`
4. 核对 registry tarball、哈希和 provenance
5. 提交一个小型下游 draft PR
6. 根据维护者反馈决定是否继续其他 PR

远程建仓、push、npm 发布、fork、PR、issue 和外部联系分别授权。

## 质量规则

- interface 是主要测试表面；测试断言可观察结果，不依赖内部函数布局。
- 第三方 DDG 是 true external dependency；生产与 fixture adapter 共享内部 seam。
- 所有公开参数必须实现或明确拒绝，禁止静默忽略。
- challenge、限流、HTTP 错误、超时和解析变化禁止伪装为空结果。
- 默认测试离线；live canary 必须显式、单查询、无自动重试。
- 下载量只用于迁移优先级，不代表独立用户或可归因流量。

## 当前下一步

README、贡献边界、仓库元数据、发布 workflow 和 `0.1.0` 正式版制品已在
本地完成并通过差量验证。下一步等待创建公开仓库、推送、GitHub Release 和
npm 发布的单独授权。第四、第五个 canary 暂停。不执行 PR 或外部联系。
