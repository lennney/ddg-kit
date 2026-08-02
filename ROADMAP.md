# ddg-kit 路线图

状态：R0–R7 已完成；`0.1.0` 已公开发布；R8 已完成发布和首批下游
验证。Web/News P0 已冻结；当前只接受维护修复和兼容性证据，不扩大公共能力。
OpenCandle #145 与 intercept-mcp #6 已合入，其他下游 PR 仍在审查。

## 产品目标

提供一个独立、低层、无 MCP 绑定的 Node.js/TypeScript DuckDuckGo 搜索包。
它是 `duck-duck-scrape` 常用 Web/News interface 的全新兼容实现，不继承旧仓库
历史，也不把 Agent Search 的聚合、排序、证据评分或 Token 预算放进来。

P0 完成的含义是“形成可审查的本地发布候选”，不自动代表发布、下游采用或独立
验收。`0.1.0` 后续通过 RC2 独立审查和正式版差量验证，并已公开发布。

## 已确认决定

- 首选包名：`ddg-kit`
- 仓库：[`lennney/ddg-kit`](https://github.com/lennney/ddg-kit)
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

状态：完成（发布前候选阶段）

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

前三个 canary 已提供足够的接口反馈。OpenCandle #145 与 intercept-mcp #6
已经提供首批外部维护者反馈和合入证据。后续下游迁移继续逐个审查，不再以
“尚无首个外部反馈”为暂停理由。

每个迁移只替换依赖、import、mock、必要的 typed error 映射和现行合同文档，
不顺带重构调用方。

### R8 — 公开发布与外部验证

状态：RC1 已拒绝；RC2 代码已接受；`0.1.0` 已发布；下游验证进行中。
OpenCandle #145 与 intercept-mcp #6 已合入，其他迁移 PR 仍待维护者审查。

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

1. 已完成：创建公开仓库并推送固定提交
   `f0881c1942d274289c10ab323a88ce48d7ae166f`
2. 已完成：创建并推送 `v0.1.0` annotated tag
3. 已完成：创建
   [GitHub Release](https://github.com/lennney/ddg-kit/releases/tag/v0.1.0)，
   由 workflow 发布 npm `0.1.0`
4. 已完成：registry tarball 与冻结制品一致；SHA-256 为
   `4572E4851E7B782076E36C6DB63DB22D2B508B00779F420F511F8B108F9F1FEF`；
   provenance attestation 存在
5. 已完成：向 `one-search-mcp` 提交
   [PR #14](https://github.com/yokingma/one-search-mcp/pull/14)
6. 已完成：OpenCandle
   [PR #145](https://github.com/Kahtaf/OpenCandle/pull/145) 与
   `intercept-mcp` [PR #6](https://github.com/bighippoman/intercept-mcp/pull/6)
   已合入
7. 进行中：BeeAI PR #1572 与其他下游 canary；`one-search-mcp` PR #14
   已于 2026-07-31 关闭且未合入

远程建仓、push、npm 发布、fork、PR、issue 和外部联系分别授权。

## 质量规则

- interface 是主要测试表面；测试断言可观察结果，不依赖内部函数布局。
- 第三方 DDG 是 true external dependency；生产与 fixture adapter 共享内部 seam。
- 所有公开参数必须实现或明确拒绝，禁止静默忽略。
- challenge、限流、HTTP 错误、超时和解析变化禁止伪装为空结果。
- 默认测试离线；live canary 必须显式、单查询、无自动重试。
- 下载量只用于迁移优先级，不代表独立用户或可归因流量。

## 当前下一步

`0.1.0` 已在 GitHub 和 npm 公开发布，registry 制品与冻结 tarball 一致。
`one-search-mcp` PR #14 已关闭且未合入；维护者认可其测试结果，但指出新包的
供应链和长期维护证据不足。[OpenCandle PR #145](https://github.com/Kahtaf/OpenCandle/pull/145) 和
[`intercept-mcp` PR #6](https://github.com/bighippoman/intercept-mcp/pull/6) 已合入，
可作为已接受的下游 Web/News 采用证据，但不代表生产 SLA。当前不扩大本次
Web/News 迁移的公共 API 范围。Images/Videos 进入独立的 P1 设计，不与当前
下游 PR 混合。

### P0 — Web/News compatibility freeze

状态：已冻结（2026-08-02）

冻结内容见 [`docs/COMPATIBILITY.md`](docs/COMPATIBILITY.md)。冻结允许：

- Provider parser、失败分类和安全问题修复；
- Web/News 现有 interface 的回归测试和 packed-consumer 验证；
- 发布、文档、支持流程和下游迁移证据。

冻结不允许：

- 新增 Images、Videos、autocomplete、Spice 或公共 bootstrap/VQD helper；
- 扩展聚合、排序、多 Provider 路由或 MCP 行为；
- 为了扩大兼容面而静默改变现有结果、默认值、错误码或 fallback 语义。

解除冻结前必须有一次真实维护修复发布、一次独立维护者验证，以及跨多个
发布周期的重复下游使用。新的公共能力必须先走兼容性请求和独立验收。

2026-07-31 已完成三个额外的本地下游 anchor：高下载 Web/News MCP、Web-only
 MCP，以及带多 provider fallback 的 Node 20 应用。三者均记录为 Canary
 verified，不计入维护者采用；下一步是从这些证据中选择一个项目准备最小的
 维护者审阅 PR。

### R9 — 社区维护回路

状态：本地完成，待真实社区使用验证

本阶段把“社区维护”变成可操作的入口，而不是一句项目定位：

- `docs/SUPPORT.md` 定义 Implemented、Canary verified、Maintainer accepted
  和 Not verified 四种证据等级；
- `docs/ADOPTERS.md` 分开记录本地下游 canary、外部 PR 和维护者合入；
- GitHub issue forms 分开收集 provider breakage 和新的兼容性请求；
- pull request 模板要求贡献者提供可观察行为、打包消费证据、失败语义、
  限制和回滚路径；
- 所有报告继续禁止提交响应体、Cookie、签名 URL、VQD、代理凭证和私有查询。

R9 的验收不是 issue 数量，而是陌生维护者可以用脱敏信息提交可分类的报告，
并能从一个兼容性请求中看出消费者、合同、fixture、packed consumer、canary
和回滚要求。`one-search-mcp` 的关闭反馈增加了 R9 的信任验收：需要多个独立
项目、多个发布周期和非作者维护者参与，才能进行更强的长期维护宣传。R9
验证后，再根据真实请求决定 P1 的 Images/Videos 顺序。

## P1 — Images + Videos

状态：规划中但实施冻结；不属于 `0.1.0` 的兼容承诺。只有在 P0 冻结退出条件
满足后，才根据真实下游需求重新评估。

目标：为仍依赖 `duck-duck-scrape` 的多媒体消费者提供可审查的 typed
compatibility seam，并在下游完成验证后支持完整移除旧依赖。

范围：

- `searchImages`：查询、VQD、locale、offset、安全搜索，以及 color、layout、
  license、size、type 等图像筛选
- `searchVideos`：查询、VQD、locale、offset、安全搜索，以及 definition、
  duration、license 等视频筛选
- 独立的 Image/Video result types；不把多媒体结果伪装成 Web result
- 独立的 provider parser 和结构化错误分类；不复用 Web/News parser 的偶然
  页面假设

完成门槛：

1. 冻结成功、合法空结果、challenge、解析失败、超时、取消和分页/VQD
   fixtures；默认测试保持离线。
2. 验证安全搜索、locale、offset、最大结果数和全部公开筛选项；禁止静默
   忽略调用方传入的参数。
3. 通过 Node 18/20/22 的 packed ESM/CommonJS 矩阵，并更新兼容性状态、
   迁移指南和发布清单。
4. 至少一个实际使用 Images/Videos 的下游 canary（优先 `web3-research-mcp`
   或 `n8n-nodes-duckduckgo`）完成构建和聚焦测试。
5. P1 发布后再提交下游 PR 移除 `duck-duck-scrape`；在此之前，下游可以只
   迁移 Web/News 并诚实保留旧依赖。

## P2 — Other compatibility candidates

状态：候选；没有版本或时间承诺

只有在有明确下游需求、冻结行为证据和独立 fixture 后，才评估以下接口：

- autocomplete
- public VQD/bootstrap helpers
- spice endpoints（例如 stocks、forecast 和 dictionary）
- Web result 的 embedded image/video enrichment fields

这些候选项不属于 `0.1.0` 或当前 P1 目标。它们不能作为现有 Web/News
迁移 PR 的隐含承诺，也不能在没有独立验证时写入已支持列表。
