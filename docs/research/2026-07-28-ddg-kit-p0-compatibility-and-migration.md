---
title: "ddg-kit P0 compatibility and migration plan"
status: proposed
date: 2026-07-28
---

# `ddg-kit` P0 兼容规范和首批迁移 PR 清单

## 决策摘要

推荐新包名：**`ddg-kit`**。

P0 做一个独立、低层、无 MCP 绑定的 Node/TypeScript 包，保留
`duck-duck-scrape` 下游最常用的顶层函数和类型，同时把 HTTP transport、
表示降级和错误语义收进一个内部模块。Agent Search MCP 继续负责多引擎路由、
聚合、证据评分、Token 预算和 MCP 接入，不把这些职责塞进 `ddg-kit`。

P0 公共能力：

- Web search：`search`
- News search：`searchNews`
- 兼容 enum/type：`SafeSearchType`、`SearchTimeType`、`SearchOptions`、
  Web/News result types
- ESM、CJS、namespace、default interop 和动态 import
- 显式代理、取消、总 deadline、challenge/rate-limit 分类和有界冷却
- Web preload → HTML → Lite 的同 provider 表示降级

P0 不包含：

- image/video search
- autocomplete、`getVQD` 公共 helper
- stocks、forecast 等 spice APIs
- MCP Server、搜索聚合、quality score、provider-family 计数
- Python 或 `ddgs` subprocess

这套 P0 可覆盖当前确认的 **69/80（86.25%）** 个运行时消费者，以及已取得
下载量的运行时包中 **97.07%** 的下载量代理。完整证据见
[`duck-duck-scrape` dependents 普查](2026-07-28-duck-duck-scrape-dependent-census.md)。

## 名称决策

### 推荐顺序

| 名称 | 决策 | 理由 |
|---|---|---|
| `ddg-kit` | 首选 | 短、可扩展到 web/news/image/video；不在标题中使用完整品牌名 |
| `@agent-mcp-tools/ddg-kit` | 兜底 | unscoped 名称发布时不可用才启用；品牌归属清楚，但 npm 搜索触达较弱 |
| `ddg-ts` | 不选 | 太像“仅类型/仅 TS”，不表达多能力工具包 |
| `duckduckgo-ts` | 不选 | DuckDuckGo 官方推广指南要求第三方应用标题不要使用完整品牌名 |
| `duck-duck-scrape-next` | 不选 | 容易造成官方继任或原作者授权的误解 |

2026-07-28 执行 `npm view ddg-kit version`、`npm view ddg-ts version` 和
`npm view duckduckgo-ts version` 均返回 E404。E404 只证明当前 registry 没有
公开同名包，不保证发布时仍可用，也不等于商标审查。

[DuckDuckGo partnership guidelines](https://duckduckgo.com/duckduckgo-help-pages/company/partnerships)
允许在描述中提及 DuckDuckGo，但要求第三方应用标题不要直接使用完整名称。
`ddg-kit` 仍应在 README 首屏写清：

> Unofficial Node.js/TypeScript search client. Not affiliated with or endorsed
> by DuckDuckGo.

## 模块边界

`ddg-kit` 是单 provider client，不是 Agent Search 的缩小版。

```mermaid
flowchart LR
    A["Legacy top-level API<br/>search / searchNews"] --> C["DdgClient core"]
    B["Modern client API<br/>createDdgClient"] --> C
    C --> P["Representation policy<br/>deadline / fallback / cooldown"]
    P --> W["Web preload"]
    P --> H["HTML"]
    P --> L["Lite"]
    P --> N["News"]
    W --> T["Internal HTTP transport port"]
    H --> T
    L --> T
    N --> T
    T --> U["Undici production adapter"]
    T --> F["Fixture test adapter"]
```

不进入 `ddg-kit` 的职责：

| 职责 | 归属 |
|---|---|
| 多引擎选择、waterfall/parallel | Agent Search |
| relevance、confidence、去重、source family | Agent Search |
| `partialFailures` 和 MCP response | Agent Search |
| Token/正文预算、合成 | Agent Search |
| DDG request/parse/fallback/cooldown | `ddg-kit` |
| DDG 兼容 result shape | `ddg-kit` |

## 接口方案对比

### 方案 A：只做旧 API façade

```ts
search(query, options?)
searchNews(query, options?)
```

优点是迁移 diff 最小。缺点是代理、deadline、冷却和多实例配置只能继续塞进全局
状态或函数参数，模块深度不够，后续 image/video 会扩大偶然复杂度。

### 方案 B：只做现代 client

```ts
const client = new DdgClient(options);
await client.search(query, options);
```

内部设计最干净，但 80 个既有运行时消费者都要重写调用方式，无法利用现成的
依赖图完成低摩擦迁移。

### 方案 C：兼容 façade + 单一 client core

顶层兼容函数委托给默认 client；需要代理、隔离冷却或不同 deadline 的应用显式
创建 client。HTTP transport 是内部 port，测试使用 fixture adapter，用户不需要
理解 transport seam。

| 评价 | A | B | C |
|---|---|---|---|
| 下游迁移 locality | 高 | 低 | 高 |
| 模块深度 | 低 | 高 | 高 |
| 公共接口稳定性 | 中 | 高 | 高 |
| 实现复杂度 | 低 | 中 | 中 |
| 适合 P0 | 部分 | 否 | **是** |

选择方案 C。它只保留一个实现核心，不维护“兼容实现”和“现代实现”两套逻辑。

## P0 公共 API

以下签名是 P0 合同。实现时以 API fixture 和 packed-consumer 编译测试锁定，不能
只靠 README 示例。

```ts
export enum SafeSearchType {
  STRICT = 0,
  MODERATE = -1,
  OFF = -2,
}

export enum SearchTimeType {
  ALL = "a",
  DAY = "d",
  WEEK = "w",
  MONTH = "m",
  YEAR = "y",
}

export interface SearchOptions {
  safeSearch?: SafeSearchType | "strict" | "moderate" | "off";
  time?: SearchTimeType | `${string}..${string}`;
  locale?: string;
  region?: string;
  marketRegion?: string;
  offset?: number;
  vqd?: string;
  maxResults?: number;
}

export interface RequestOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
  proxy?: string | URL | false;
}

export interface SearchResultBang {
  prefix: string;
  title: string;
  domain: string;
}

export interface SearchResult {
  hostname: string;
  url: string;
  title: string;
  description: string;
  rawDescription: string;
  icon: string;
  bang?: SearchResultBang;
}

export interface RelatedResult {
  text: string;
  raw: string;
}

export interface SearchResults {
  noResults: boolean;
  vqd: string;
  results: SearchResult[];
  news?: NewsResult[];
  related?: RelatedResult[];
}

export interface NewsSearchOptions {
  safeSearch?: SafeSearchType | "strict" | "moderate" | "off";
  locale?: string;
  offset?: number;
  vqd?: string;
  time?: SearchTimeType;
  maxResults?: number;
}

export interface NewsResult {
  date: number;
  excerpt: string;
  image?: string;
  relativeTime: string;
  syndicate: string;
  title: string;
  url: string;
  isOld: boolean;
}

export interface NewsSearchResults {
  noResults: boolean;
  vqd: string;
  results: NewsResult[];
}

export interface DdgClientOptions {
  timeoutMs?: number;
  proxy?: string | URL | false;
  challengeCooldownMs?: number;
}

export interface DdgClient {
  search(
    query: string,
    options?: SearchOptions,
    request?: RequestOptions,
  ): Promise<SearchResults>;

  searchNews(
    query: string,
    options?: NewsSearchOptions,
    request?: RequestOptions,
  ): Promise<NewsSearchResults>;
}

export function createDdgClient(options?: DdgClientOptions): DdgClient;

export function search(
  query: string,
  options?: SearchOptions,
  request?: RequestOptions,
): Promise<SearchResults>;

export function searchNews(
  query: string,
  options?: NewsSearchOptions,
  request?: RequestOptions,
): Promise<NewsSearchResults>;
```

为兼容一个已观察到的 default import 以及两个 `mod.default ?? mod` 动态加载器，
P0 同时导出只读 default namespace：

```ts
declare const ddg: {
  search: typeof search;
  searchNews: typeof searchNews;
  SafeSearchType: typeof SafeSearchType;
  SearchTimeType: typeof SearchTimeType;
  createDdgClient: typeof createDdgClient;
};

export default ddg;
```

default export 只是 interop façade。文档示例一律使用 named import 或显式 client，
避免新增依赖继续绑定 namespace。

## 兼容等级

| 等级 | P0 要求 |
|---|---|
| 源码兼容 | 观察到的 Web/News imports 只需替换包名 |
| 类型兼容 | enum 数值、主要 option/result 字段保持 |
| 行为兼容 | 成功返回 `{ noResults, vqd, results }`；失败 reject |
| 运维兼容 | Node >=18.17；ESM/CJS；显式 proxy；AbortSignal |
| 非目标 | Needle 任意 request option、image/video/spice 行为 |

旧函数的第三参数是 `needle` 的 `NeedleOptions`。P0 不引入 `needle`，也不承诺兼容
其全部选项；只接受 `RequestOptions` 中列出的字段。当前 80 个运行时消费者没有
观察到 `NeedleOptions` 的命名导入。若接管旧包，`duck-duck-scrape@3` 可以额外
导出 deprecated 的 `NeedleOptions = RequestOptions` 类型别名，但必须写清它不是
完整 Needle 合同。

## 参数语义

所有公开参数必须“实现或明确拒绝”，不能接收后静默忽略。

| 参数 | P0 语义 |
|---|---|
| `query` | trim 后非空，最多 499 字符；失败在发网前抛 `INVALID_INPUT` |
| `safeSearch` | 三档 enum 和小写字符串都映射到实际请求 |
| `time` | enum 映射到上游时间参数；Web 支持显式日期范围 |
| `locale` / `region` / `marketRegion` | 映射到支持该字段的 representation |
| `offset` | 非负整数；只能选择能保持 offset 的 representation |
| `vqd` | 严格校验；提供后只能走支持该 token 的路径，不退到会忽略 token 的 HTML |
| `maxResults` | 正整数，默认 10，统一在解析后硬截断 |
| `signal` | 贯穿冷却检查、请求、解析前检查和 fallback |
| `timeoutMs` | 整个逻辑查询共享一个 deadline，不为每次 fallback 重置 |
| `proxy` | 仅显式值或受控环境变量，凭证不得进入错误和日志 |

默认 client 可读取 `DUCKDUCKGO_PROXY_URL`，或显式
`USE_PROXY=true` + `PROXY_URL`。不得静默读取 `HTTP_PROXY` /
`HTTPS_PROXY`。

## 表示与失败合同

### Web search

1. 从 DDG 页面取得当前查询签发的 preload URL。
2. 只接受精确的 HTTPS host/path，拒绝带用户名、密码或非预期 origin 的 URL。
3. bootstrap 和 preload 在同一查询中保持同一个 User-Agent。
4. Web 返回 `bot_challenge` 时立即停止，不继续 HTML/Lite。
5. 非 challenge 的 Web 表示失败或成功空结果，才进入 HTML。
6. HTML 只有在 HTTP 202 时机会性尝试 Lite 一次，且仍在原 deadline 内。
7. Lite 是同 provider 的表示 fallback，不是独立来源或限流绕过。

### News search

News 使用专用页面签发/token 路径。失败不能改写为普通 Web 搜索后冒充新闻。
P0 没有可保持过滤语义的后备表示时，返回结构化错误。

### 成功与失败

- 上游成功、解析成功且确实没有结果：`noResults: true`。
- challenge、限流、HTTP 错误、超时、解析合同变化：reject。
- 不允许把上述错误变成 `{ noResults: true, results: [] }`。
- caller abort 保留原生 `AbortError` 语义，不包装成 provider failure。

```ts
export type DdgErrorCode =
  | "INVALID_INPUT"
  | "UNSUPPORTED_OPTION"
  | "TIMEOUT"
  | "RATE_LIMITED"
  | "BOT_CHALLENGE"
  | "UPSTREAM_4XX"
  | "UPSTREAM_5XX"
  | "PARSE_ERROR"
  | "RESPONSE_TOO_LARGE"
  | "UNKNOWN";

export class DdgError extends Error {
  readonly code: DdgErrorCode;
  readonly retryable: boolean;
  readonly cooldownMs?: number;
  readonly status?: number;
}
```

challenge 进入 client 内有界冷却。顶层函数共享默认 client，因此也共享冷却；
显式创建的 client 具有独立冷却状态。P0 不跨进程持久化冷却。

## 包与构建合同

- Node.js `>=18.17`
- TypeScript declarations
- `exports["."].import` 和 `exports["."].require`
- `main` 指向 CJS，`module` 指向 ESM，`types` 指向单一声明入口
- `sideEffects: false`
- 运行时依赖预计为 `cheerio@1.0.0` 和 Node 18 兼容的 `undici@6`
- 默认离线 fixture tests，不在普通 CI 中访问真实 DDG

这个包不是“零依赖”。如果实现使用 Cheerio 和 Undici，README 必须按实际写
两个运行时依赖。

### 发布前 gate

1. Node 18、20、22 的 ESM packed-install。
2. Node 18、20、22 的 CJS packed-install。
3. named、namespace、default、dynamic import 四种 consumer fixture。
4. Web preload、HTML、Lite、News 的冻结 response fixtures。
5. bot challenge、HTML 202、malformed payload、oversize response、abort、
   proxy credential redaction 的负向测试。
6. `npm pack --dry-run` 检查文件列表。
7. Apache-2.0 新代码和任何引用旧 MIT 声明/实现的 provenance review。
8. 可选 live canary 必须显式触发、单查询、无自动重试；遇 challenge 立即停止。

## 实现切片

| ID | 产物 | 完成条件 |
|---|---|---|
| DDGK-001 | 新 repo、package exports、兼容类型、fixture consumers | ESM/CJS 四种导入全部编译 |
| DDGK-002 | 内部 transport port、Undici adapter、proxy/redaction | transport 负向测试通过 |
| DDGK-003 | Web preload + HTML + Lite policy | representation fixture 和错误 gate 通过 |
| DDGK-004 | News search | option/result/error fixture 通过 |
| DDGK-005 | client façade、冷却、总 deadline、AbortSignal | 并发/取消/冷却测试通过 |
| DDGK-006 | README、迁移指南、license/NOTICE、packed smoke | pack 内容和三版本 Node matrix 通过 |

完成 DDGK-001 至 006 只代表可发布候选。npm publish、创建仓库、设置 trusted
publishing 和 release 均需单独授权。

## 首批迁移 PR

首批 5 个包合计有 187,051 次最近月下载，占已知运行时下游包下载量代理的约
87.76%。顺序按“先验证兼容合同，再扩大触达”安排，不按下载量机械排序。

### PR-A1：`one-search-mcp` canary

- 仓库：[`yokingma/one-search-mcp`](https://github.com/yokingma/one-search-mcp)
- 当前活动：2026-07-28 有 push。
- 证据文件：
  `src/search/duckduckgo.ts`、`src/search/process-search.ts`、`package.json`。
- 使用：namespace `search`、named `SafeSearchType`、type-only
  `SearchOptions`。
- 修改：依赖改为 `ddg-kit`；三处 import source 替换；保留现有 retry
  orchestration，但 typed `BOT_CHALLENGE` 不进入立即重试。
- 验证：`npm test && npm run lint && npm run build`。
- 价值：活跃、调用面小、同时覆盖 ESM namespace + named + type-only。
- 状态：未 fork、未开 PR。

### PR-A2：`opencandle` News/error canary

- 仓库：[`Kahtaf/OpenCandle`](https://github.com/Kahtaf/OpenCandle)
- 当前活动：2026-07-27 有 push。
- 证据文件：`src/providers/web-search.ts`、
  `tests/unit/providers/web-search.test.ts`、`package.json`。
- 使用：`search`、`searchNews`、`SafeSearchType`、`SearchTimeType`、
  `SearchResult`、`NewsResult`。
- 修改：依赖和 mocks 改为 `ddg-kit`；用 `DdgError.code` 替换字符串错误判断；
  保持 DDG 在现有 provider cascade 中的位置。
- 验证：`npm run gates && npm run build`。
- 价值：同时验证 News、type import、fixture mock 和结构化失败。
- 状态：未 fork、未开 PR。

### PR-A3：`beeai-framework` typed anchor

- 仓库：
  [`i-am-bee/beeai-framework`](https://github.com/i-am-bee/beeai-framework)
- 当前活动：2026-07-24 有 push；约 3,338 stars。
- 证据文件：
  `typescript/src/tools/search/duckDuckGoSearch.ts`、
  `typescript/src/tools/search/duckDuckGoSearch.test.ts`、
  `typescript/package.json`、`typescript/yarn.lock`。
- 使用：named `search as rawDDGSearch`、`SafeSearchType`、
  `SearchOptions`。
- 修改：依赖/import/mock source 替换；不改变 BeeAI 的 throttle 和 tool
  result mapping。
- 验证：`mise run typescript:check`、
  `mise run typescript:test:unit`、`mise run typescript:build`。
- 价值：大型活跃框架，能暴露类型、序列化和 bundling 兼容问题。
- 状态：未 fork、未开 PR。

### PR-A4：`@ericthered926/duckduckgo-mcp-server` volume anchor

- 仓库：
  [`ericthered926/duckduckgo-mcp-server`](https://github.com/ericthered926/duckduckgo-mcp-server)
- 当前活动：最后 push 2025-12-18；最近月下载 165,594。
- 证据文件：`src/index.ts`、`package.json`、`package-lock.json`。
- 使用：namespace `search`、`searchNews`、`SafeSearchType`、
  `SearchTimeType`。
- 修改：依赖/import source 替换；将 provider typed error 映射到现有 MCP
  error payload；不改变 MCP 工具签名。
- 验证：
  `npm run typecheck && npm test && npm run lint && npm run build`。
- 价值：最大下载触达，同时覆盖 namespace 和 News。
- 风险：仓库活跃度低于前三个，不能把高下载量当作高合并概率。
- 状态：未 fork、未开 PR。

### PR-A5：`duckduckgo-mcp-server` legacy anchor

- 仓库：
  [`zhsama/duckduckgo-mcp-server`](https://github.com/zhsama/duckduckgo-mcp-server)
- 当前活动：最后 push 2025-04-04；最近月下载 7,483。
- 证据文件：`src/index.ts`、`package.json`、`pnpm-lock.yaml`。
- 使用：namespace `search`、`SafeSearchType`、`SearchResult`。
- 修改：依赖/import source 替换；保持当前结果格式和 MCP 工具输入。
- 验证：`pnpm run build`，并在 PR 中补一个离线 mocked search test，弥补当前
  没有 test script 的缺口。
- 价值：原始 MCP 实现和多个 fork 的共同上游。
- 风险：维护较慢；不因 PR 未合并而阻塞其他迁移。
- 状态：未 fork、未开 PR。

### P1 后迁移

以下包不能在 Web+News P0 后完整移除旧依赖：

- `web3-research-mcp`：当前发布物调用非正式的 `news/images/videos` 成员；
  PR 应同时修正为正式 API。
- `n8n-nodes-duckduckgo-search`：依赖 `searchVideos`，等 video P1。
- `@deepagents/toolbox`：依赖 `searchImages` 和 `stocks`，应拆成 core
  migration 与 spice replacement 两个决定。
- FlowForge 和另外两个 n8n 包：等 image/video P1。

## 通用迁移 PR 模板

每个 PR 只做依赖迁移，不顺手重写调用方架构。

```md
## Why

`duck-duck-scrape` has not published since 2025-01. This PR moves the existing
call site to `ddg-kit`, preserving the observed API while adding explicit
challenge/rate-limit errors and AbortSignal support.

## Scope

- replace package dependency and import source
- preserve the caller's public API and result mapping
- update mocks/lockfile
- no live network tests in default CI

## Evidence

- exact imported symbols:
- offline tests:
- packed ESM/CJS compatibility:

## Rollback

Revert this PR and restore the previous lockfile entry.
```

PR 内不写“更快”“更准”“接管社区”等无法由该 PR 验证的宣传语。

## 上游接管路径

当前 npm owner 只有 `snazzah`。强行走 name dispute 不成立：
[npm policy](https://docs.npmjs.com/policies/disputes/)只把“没有真实功能”的包视为
squatting，也不会因为第三方想要名称就转移所有权。

### 建议联络提案

在 `ddg-kit` 有 packed candidate 和至少两个下游 canary 通过后，再向原作者发出
一次具体提案：

1. 不删除仓库历史，不改旧版本 tarball。
2. 接受 GitHub collaborator + npm maintainer，或仅接受共同维护。
3. 先修 issue/CI/文档，再讨论所有权，不要求作者立即退出。
4. `duck-duck-scrape@3` 作为依赖 `ddg-kit` 的 CJS/legacy façade。
5. 2.x 使用 npm deprecation message 引导迁移，不 unpublish。
6. release 使用双人 review、2FA/trusted publishing 和 provenance。

如果作者只愿意发布 deprecation message，也有价值；npm 安装时会直接展示迁移
入口。若 30 天无回复，记录“未回复”，继续独立迁移，不重复施压。

任何 issue、邮件、owner 邀请、deprecate 或 publish 都是外部写操作，本计划没有
执行。

## 社区迁移路径

目标不是把旧 README 的下载量“劫持”过来，而是让现有维护者得到一个更可靠、
更容易验证的替代。

### 阶段 0：可验证的替代

- 公开 API compatibility matrix 和 packed consumer fixtures。
- 每个上游 representation 变化都附冻结 fixture 与错误分类。
- 建立 `provider-breakage` issue template，要求附状态码、representation、
  Node 版本和已脱敏日志。
- 发布 `MIGRATION.md`，保证大多数调用只替换 package name。

### 阶段 1：5 个 anchor PR

- 先合并 one-search/OpenCandle canary。
- canary 暴露的问题回写 `ddg-kit`，发 patch 后再投 BeeAI。
- 接着投高下载的两个 MCP 包。
- 不同时向 69 个仓库批量开机械 PR，避免 spam 和不可维护承诺。

### 阶段 2：形成采用证据

维护 `ADOPTERS.md`：

| 包 | PR | 状态 | API | 版本 | 回滚 |
|---|---|---|---|---|---|
| one-search-mcp | URL | opened/merged | web | ddg-kit x.y.z | commit |

每个 release 公布：

- 本次修复对应的 upstream representation；
- consumer fixture 通过矩阵；
- 已知不兼容项；
- 是否需要调用方修改。

### 阶段 3：分发而不是捆绑

- `ddg-kit` README 底部提供可选链接：
  “Need multi-engine MCP aggregation? See Agent Search MCP.”
- Agent Search 在真实抽取完成后标注 DDG adapter 由 `ddg-kit` 提供。
- MCP Registry/Glama 的入口仍是具体 MCP server，不把低层 library 冒充 MCP
  server。
- 不加遥测、不向搜索结果注入广告、不在错误消息中硬塞推广链接。

### 阶段 4：上游协作

如果原作者接受共同维护：

- 将已验证的 compatibility fixtures 放进旧仓库；
- 合并旧 issues 中可复现的 VQD、anomaly、maxResults 和类型问题；
- 发布 3.0 migration release；
- 2.x deprecation 链到中立迁移指南，不只链 Agent Search 营销页。

## 成功指标

| 指标 | 30 天目标 | 口径 |
|---|---:|---|
| P0 API consumer fixtures | 5/5 | packed tarball 下通过 |
| anchor PR | 5 opened，至少 2 merged | 公开 PR 状态 |
| 运行时包覆盖 | 69/80 可迁移 | 以本次 census API 为分母 |
| 下载量代理覆盖 | >=90% | 只作优先级，不称用户 |
| 默认 CI live DDG 请求 | 0 | 全部 fixture |
| challenge 后自动重试 | 0 | 单逻辑查询合同 |
| 未分类失败变空结果 | 0 | 负向 fixture |
| owner 接管 | 争取，不作为 launch gate | 明确 accepted/declined/no response |

## 启动门

开始写新包前需要用户确认：

1. 使用 `ddg-kit` 作为首选名；
2. 新建独立 repo，而不是先放进 Agent Search monorepo；
3. P0 只做 Web + News，image/video 进入 P1；
4. 新包最低 Node 为 18.17；
5. 完成候选后再单独决定 npm publish、外部 PR 和原作者联络。

在这些决定确认前，本文件是可执行规范，不代表包、仓库或 PR 已创建。

## 参考

- [完整 dependents 普查](2026-07-28-duck-duck-scrape-dependent-census.md)
- [`duck-duck-scrape` source](https://github.com/Snazzah/duck-duck-scrape)
- [旧 Web API/types](https://github.com/Snazzah/duck-duck-scrape/blob/master/src/search/search.ts)
- [旧 News API/types](https://github.com/Snazzah/duck-duck-scrape/blob/master/src/search/news.ts)
- [npm package transfer](https://docs.npmjs.com/transferring-a-package-from-a-user-account-to-another-user-account/)
- [npm deprecation](https://docs.npmjs.com/deprecating-and-undeprecating-packages-or-package-versions/)
- [npm package-name guidelines](https://docs.npmjs.com/package-name-guidelines/)
- [DuckDuckGo partnership guidelines](https://duckduckgo.com/duckduckgo-help-pages/company/partnerships)
