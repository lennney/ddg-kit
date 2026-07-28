# `duck-duck-scrape` dependents import/API 普查

日期：2026-07-28

## 结论

这个生态仍有使用者，但主要形态是分散的下游依赖，不是围绕上游仓库持续协作的
贡献者社区。

- npm 包页在采集时显示 **158 dependents**，公开分页实际列出 **157 个包**。
  先前搜索快照中的 159 已发生漂移。本文完整列出当前能公开枚举的 157 个包，
  同时保留 1 个无法命名的计数差，不补造第 158 个名称。
- 157 个包的最新 tarball 中，**80 个确认存在运行时导入**，68 个只在
  `package.json` 中保留依赖，2 个只存在源码提及，7 个因超过安全展开上限而未
  深扫。
- 80 个运行时消费者中，`search` 出现在 77 个，`SafeSearchType` 出现在 58 个，
  `searchNews` 出现在 11 个。Web + News 的首期兼容面可以覆盖 **69/80
  （86.25%）**。
- 73 个运行时消费者取得了同一下载窗口的数据。P0 覆盖其中
  **206,901 / 213,143（97.07%）** 的下游包下载量。这个比例只用于安排迁移
  优先级，不代表独立用户数，也不能归因为 `duck-duck-scrape` 带来的流量。
- `duck-duck-scrape` 本身在 2026-06-25 至 2026-07-24 有 **366,613**
  次 npm 下载。包下载会包含 CI、缓存未命中、镜像和重复安装，不能写成 36 万
  用户。

原始逐包证据见
[`2026-07-28-duck-duck-scrape-dependents.json`](2026-07-28-duck-duck-scrape-dependents.json)。
对应的 P0 接口、接管路径和迁移清单见
[`ddg-kit` P0 兼容规范](2026-07-28-ddg-kit-p0-compatibility-and-migration.md)。

## 证据口径

### 数量差异

| 观察 | 数量 | 处理 |
|---|---:|---|
| 先前搜索快照 | 159 | 视为已漂移的历史快照 |
| 2026-07-28 npm 包页计数 | 158 | 保留为当前页面报告值 |
| 公开分页可枚举名称 | 157 | 本次逐包扫描母集 |
| 无法命名的差额 | 1 | 明示未知，不推断为私有包或删除包 |

来源：

- [npm package](https://www.npmjs.com/package/duck-duck-scrape)
- [npm dependents browser](https://www.npmjs.com/browse/depended/duck-duck-scrape)

### 扫描方法

1. 从 npm dependents 页按 36 个一页读取，直到空页，名称去重后得到 157 个。
2. 对每个名称读取 registry 的最新版本元数据和 tarball。
3. 只在内存中解压并读取文本，不安装、不运行任何下游代码。压缩包上限
   20 MiB，展开上限 50 MiB，单文件文本上限 2 MiB。
4. 识别 ESM named/namespace/default/type-only、CJS `require`、动态
   `import()` 和 re-export，再提取实际访问的导出符号。
5. 对正则无法解析的 3 个动态/default interop 包读取其公开发布文件并人工复核：
   `@10iii/air-core`、`saasgadget`、`@aryee337/aery`。
6. 下载量来自 npm `last-month` point endpoint，统一窗口为
   2026-06-25 至 2026-07-24。157 个包中 136 个返回计数，21 个没有可用值。

### 分类定义

| 分类 | 数量 | 判定 |
|---|---:|---|
| `runtime_import` | 80 | 发布源码或构建产物存在运行时 import/require |
| `manifest_only` | 68 | 最新包仍声明依赖，但发布源码没有找到运行时引用 |
| `source_reference` | 2 | 源码存在名称，但不是可识别的运行时导入 |
| `unverified_tarball` | 7 | tarball 超过本次安全上限，未深扫 |

`manifest_only` 不等于“没有用户”。它只说明最新发布物不能证明运行时还会加载
旧包，常见原因包括遗留依赖、打包裁剪或实现已切换。

## 导入形态

一个包可同时出现多种导入形态，因此下表不能相加后当作包数。

| 导入形态 | 包次 |
|---|---:|
| ESM named import | 44 |
| CJS `require` | 31 |
| ESM namespace import | 14 |
| 动态 `import()` | 9 |
| re-export | 4 |
| ESM type-only import | 3 |
| ESM default import | 1 |

这决定了 `ddg-kit` 首发必须同时验证 ESM、CJS、namespace import 和动态
import。只发布 ESM 会直接丢掉至少 31 个已经确认存在 CJS 引用的包次。

## API 使用频次

下表按“出现该符号的运行时消费者数量”计数。同一个包可以使用多个符号。

| 导出符号 | 包数 | P0 |
|---|---:|---|
| `search` | 77 | 是 |
| `SafeSearchType` | 58 | 是 |
| `searchNews` | 11 | 是 |
| `SearchOptions` | 11 | 是 |
| `searchImages` | 7 | 否，P1 |
| `SearchTimeType` | 7 | 是 |
| `searchVideos` | 3 | 否，P1 |
| `SearchResult` | 2 | 是 |
| `SearchResults` | 2 | 是 |
| `forecast` | 1 | 否 |
| `stocks` | 1 | 否 |

另外两个发布包访问了并非旧包正式导出的 `DDG.news`、`DDG.images`、
`DDG.videos` 成员。这些访问不能拿来扩大 P0 公共接口；迁移时应改成正式函数，
其中 image/video 迁移等待 P1。

拟定 P0 覆盖 69 个运行时包。未覆盖的 11 个包及阻塞符号如下：

| 包 | 最近月下载 | P0 外符号 |
|---|---:|---|
| `web3-research-mcp` | 2,931 | `images`, `news`, `videos` 非正式成员 |
| `@deepagents/toolbox` | 1,597 | `searchImages`, `stocks` |
| `n8n-nodes-duckduckgo-search` | 1,193 | `searchVideos` |
| `catai` | 287 | `forecast` |
| `n8n-nodes-duckduckgo` | 119 | `searchImages`, `searchVideos` |
| `flowforgejs` | 29 | `searchImages` |
| `@iflow-mcp/web3-research-mcp` | 24 | `images`, `news`, `videos` 非正式成员 |
| `@eyueldk/aisdk-toolkit-search` | 22 | `searchImages` |
| `n8n-nodes-ddg` | 22 | `searchImages`, `searchVideos` |
| `@flowforgejs/nodes` | 18 | `searchImages` |
| `knowledgefeed` | 无可用值 | `searchImages` |

## 高权重运行时消费者

| 包 | 最近月下载 | 观察到的 API | 仓库可迁移性 |
|---|---:|---|---|
| `@ericthered926/duckduckgo-mcp-server` | 165,594 | web, news, safe search, time | 仓库公开；简单 namespace 替换 |
| `beeai-framework` | 10,642 | web, safe search, `SearchOptions` | 活跃大型仓库；有完整检查任务 |
| `duckduckgo-mcp-server` | 7,483 | web, safe search | 仓库公开；无自动测试脚本 |
| `nyxora` | 4,463 | web, safe search | npm 元数据未给出仓库 |
| `tsunamicli` | 3,749 | web, safe search | npm 指向的仓库当前不可用于对应 JS 包 |
| `@dantea/railgun` | 3,670 | web, safe search | npm 指向的仓库已变成不同的 Rust 项目 |
| `web3-research-mcp` | 2,931 | web 和非正式垂直成员 | 需等 image/video P1 |
| `one-search-mcp` | 1,723 | web, safe search,类型 | 活跃仓库；有 test/lint/build |
| `opencandle` | 1,609 | web, news, safe search, time | 活跃仓库；有完整 gates |
| `@deepagents/toolbox` | 1,597 | web/news/image/stocks | 等 P1 |
| `@devs30/local-deep-researcher` | 1,324 | web, safe search | 活跃仓库；有 test/typecheck/build |
| `n8n-nodes-duckduckgo-search` | 1,193 | web/news/video | 等 video P1 后整体移除旧依赖 |

最高下载包并不一定是最好的第一个 PR。首批应同时选择一个易合并的活跃项目、
一个大型框架、一个高下载 MCP 包和一个有完整质量门禁的项目，以验证不同导入与
发布形态。

## 是否还能“接手”

可以争取协作接管，不能把停止更新直接等同于无主包。

- npm 当前只有一个 owner：`snazzah`。
- npm 最新版为 `2.2.7`，包元数据最后修改于 2025-01-09。
- [GitHub 仓库](https://github.com/Snazzah/duck-duck-scrape)仍公开且未归档，
  当前约 230 stars、30 forks；最后一次 push 是 2025-03-20。
- GitHub 页面仍有 6 个 open issues 和 1 个 open PR。近期问题包括
  [VQD 获取失败](https://github.com/Snazzah/duck-duck-scrape/issues/131)、
  [重复查询触发 anomaly detection](https://github.com/Snazzah/duck-duck-scrape/issues/140)、
  [`maxResults` 请求](https://github.com/Snazzah/duck-duck-scrape/issues/145)和
  [`NeedleOptions` 未导出](https://github.com/Snazzah/duck-duck-scrape/issues/147)。

npm 的
[package transfer 文档](https://docs.npmjs.com/transferring-a-package-from-a-user-account-to-another-user-account/)
要求现 owner 邀请新 maintainer；其
[name dispute policy](https://docs.npmjs.com/policies/disputes/)也明确不会因为
第三方想要一个名称就转移所有权。这个包有真实功能和大量 dependents，不符合
“空壳占名”的接管逻辑。

可执行路线是双轨：

1. 先独立发布 `ddg-kit`，用兼容面和下游 PR 建立维护事实。
2. 同时向 owner 提出协作维护，不要求删除历史或转移全部控制权。
3. 如果获得 npm/GitHub maintainer 权限，发布 `duck-duck-scrape@3` 兼容层并
   引导到 `ddg-kit`；2.x 只做 deprecation 提示，不塞入破坏 Node 版本边界的
   实现。
4. 如果没有回复，继续通过下游迁移，不走名称争议或仿冒包路线。

npm 官方建议对仍有 dependents 的包使用
[deprecation](https://docs.npmjs.com/deprecating-and-undeprecating-packages-or-package-versions/)
而不是 unpublish。任何 owner 邀请、deprecate、publish 或外部联络都需要另行
授权，本次没有执行。

## 限制

- 普查只检查每个包的最新公开 tarball，不能证明旧版本、私有仓库或本地应用的
  使用方式。
- 7 个超大 tarball 没有深扫，保留为未知，不归入运行时或清单残留。
- 静态扫描不能证明某条分支在生产中一定执行，只能证明发布物中存在导入。
- 下载量按包统计，会受到 CI、机器人、镜像和重复安装影响；多个同仓库 fork 的
  下载也不能简单相加成用户。
- `agent`、`mcp`、`n8n` 等分段来自名称与描述启发式，只用于排迁移队列。

## 完整 157 包明细

“API”列合并机器提取和 3 个已注明的人工复核。`—` 表示最新发布物没有确认的
运行时 API；详细文件级证据、下载状态和扫描上限均在原始 JSON 中。

| # | 包 | 最新版 | 最近月下载 | 分类 | 导入 | API | 依赖声明 |
|---:|---|---:|---:|---|---|---|---|
| 1 | [@ikbal_fadilah_vanexa01/vanexa-agent](https://www.npmjs.com/package/@ikbal_fadilah_vanexa01/vanexa-agent) | 1.3.22 | 5,158 | 源码提及 | — | — | dependency ^2.2.7 |
| 2 | [@dantea/railgun](https://www.npmjs.com/package/@dantea/railgun) | 0.3.3 | 3,670 | 运行时 | named | SafeSearchType, search | dependency ^2.2.7 |
| 3 | [@devs30/local-deep-researcher](https://www.npmjs.com/package/@devs30/local-deep-researcher) | 0.7.1 | 1,324 | 运行时 | named | SafeSearchType, search | dependency ^2.2.7 |
| 4 | [vanexa-agent](https://www.npmjs.com/package/vanexa-agent) | 1.1.48 | 7,702 | 仅清单 | — | — | dependency ^2.2.7 |
| 5 | [@unstoppable-stack/cli](https://www.npmjs.com/package/@unstoppable-stack/cli) | 0.3.0 | 205 | 仅清单 | — | — | dependency ^2.2.5 |
| 6 | [@ingeniator_/openclaude](https://www.npmjs.com/package/@ingeniator_/openclaude) | 0.23.0 | 193 | 仅清单 | — | — | dependency ^2.2.7 |
| 7 | [@raevon/smart-search-mcp](https://www.npmjs.com/package/@raevon/smart-search-mcp) | 1.1.1 | 864 | 运行时 | named | SafeSearchType, search | dependency ^2.2.7 |
| 8 | [arbyte](https://www.npmjs.com/package/arbyte) | 1.0.4 | 860 | 仅清单 | — | — | dependency ^2.2.7 |
| 9 | [elora-voss](https://www.npmjs.com/package/elora-voss) | 0.3.2 | 253 | 运行时 | named | search | dependency ^2.2.5 |
| 10 | [luminine-cli](https://www.npmjs.com/package/luminine-cli) | 2.1.0 | 235 | 仅清单 | — | — | dependency ^2.2.7 |
| 11 | [osai-agent](https://www.npmjs.com/package/osai-agent) | 4.2.90 | 13,660 | 仅清单 | — | — | dependency ^2.2.7 |
| 12 | [orbit-code-ai](https://www.npmjs.com/package/orbit-code-ai) | 0.1.41 | 6,156 | 仅清单 | — | — | dependency ^2.2.7 |
| 13 | [hackathon-radar](https://www.npmjs.com/package/hackathon-radar) | 0.4.0 | 71 | 运行时 | named | SafeSearchType, search | dependency ^2.2.5 |
| 14 | [@empathyinc/empathycli](https://www.npmjs.com/package/@empathyinc/empathycli) | 0.19.7 | 227 | 仅清单 | — | — | dependency ^2.2.7 |
| 15 | [tersa-cli](https://www.npmjs.com/package/tersa-cli) | — | 434 | 仅清单 | — | — | dependency ^2.2.7 |
| 16 | [@atuscode/atuscode](https://www.npmjs.com/package/@atuscode/atuscode) | 0.18.13 | 262 | 仅清单 | — | — | dependency ^2.2.7 |
| 17 | [coding_workflow](https://www.npmjs.com/package/coding_workflow) | 1.1.0 | 39 | 运行时 | named | search | dependency ^2.2.7 |
| 18 | [@eyueldk/aisdk-toolkit-search](https://www.npmjs.com/package/@eyueldk/aisdk-toolkit-search) | 1.1.0 | 22 | 运行时 | named | SafeSearchType, search, searchImages, searchNews | dependency ^2.2.7 |
| 19 | [ai-web-search](https://www.npmjs.com/package/ai-web-search) | 1.0.3 | 46 | 运行时 | CJS | SafeSearchType, search | dependency ^2.2.7 |
| 20 | [@sushiyummy/openclaude](https://www.npmjs.com/package/@sushiyummy/openclaude) | 0.1.0 | 20 | 仅清单 | — | — | dependency ^2.2.7 |
| 21 | [@aryee337/aery](https://www.npmjs.com/package/@aryee337/aery) | 0.3.8 | 153 | 运行时 | dynamic | search* | dependency ^2.2.7 |
| 22 | [@iharkharytanovich/found](https://www.npmjs.com/package/@iharkharytanovich/found) | 0.1.10 | 731 | 未深扫 | — | — | dependency 2.2.7 |
| 23 | [nyxora](https://www.npmjs.com/package/nyxora) | 26.7.24 | 4,463 | 运行时 | CJS, named | SafeSearchType, search | dependency ^2.2.7 |
| 24 | [@lsnl/wenhaicode](https://www.npmjs.com/package/@lsnl/wenhaicode) | 0.10.1 | 91 | 仅清单 | — | — | dependency ^2.2.7 |
| 25 | [@yuu-devid/openclaude](https://www.npmjs.com/package/@yuu-devid/openclaude) | 0.15.12 | 250 | 仅清单 | — | — | dependency ^2.2.7 |
| 26 | [@gravity-ai/gravity-code](https://www.npmjs.com/package/@gravity-ai/gravity-code) | 0.13.1 | 45 | 仅清单 | — | — | dependency ^2.2.7 |
| 27 | [haikuclaude](https://www.npmjs.com/package/haikuclaude) | 1.4.0 | 31 | 仅清单 | — | — | dependency ^2.2.7 |
| 28 | [@hostclube/atus](https://www.npmjs.com/package/@hostclube/atus) | 0.14.32 | 480 | 仅清单 | — | — | dependency ^2.2.7 |
| 29 | [@hostclube/servio](https://www.npmjs.com/package/@hostclube/servio) | 0.14.6 | 237 | 仅清单 | — | — | dependency ^2.2.7 |
| 30 | [@venomdrmsupport/venomclaude](https://www.npmjs.com/package/@venomdrmsupport/venomclaude) | 0.14.0 | 48 | 仅清单 | — | — | dependency ^2.2.7 |
| 31 | [uttam-code](https://www.npmjs.com/package/uttam-code) | 0.11.1 | 36 | 仅清单 | — | — | dependency ^2.2.7 |
| 32 | [codeshipp](https://www.npmjs.com/package/codeshipp) | 0.4.0 | 49 | 仅清单 | — | — | dependency ^2.2.7 |
| 33 | [@fujinshi/hiraclaw](https://www.npmjs.com/package/@fujinshi/hiraclaw) | 0.9.4 | — | 仅清单 | — | — | dependency ^2.2.7 |
| 34 | [@kaltdev/kaltcode](https://www.npmjs.com/package/@kaltdev/kaltcode) | 0.16.0 | — | 仅清单 | — | — | dependency ^2.2.7 |
| 35 | [@gokulvenkatareddy/cortex](https://www.npmjs.com/package/@gokulvenkatareddy/cortex) | 0.1.33 | — | 仅清单 | — | — | dependency ^2.2.7 |
| 36 | [kimiclaude](https://www.npmjs.com/package/kimiclaude) | 1.1.7 | — | 仅清单 | — | — | dependency ^2.2.7 |
| 37 | [@scarlett.h040121/darmaforge](https://www.npmjs.com/package/@scarlett.h040121/darmaforge) | 0.8.0 | 25 | 仅清单 | — | — | dependency ^2.2.7 |
| 38 | [@thoxai/thoxycode](https://www.npmjs.com/package/@thoxai/thoxycode) | 0.8.2 | 28 | 仅清单 | — | — | dependency ^2.2.7 |
| 39 | [zavorth](https://www.npmjs.com/package/zavorth) | 1.1.0 | — | 运行时 | CJS | SafeSearchType, search | dependency ^2.2.7 |
| 40 | [asterlyn](https://www.npmjs.com/package/asterlyn) | 1.1.0-alpha.0 | 41 | 运行时 | CJS | SafeSearchType, search | dependency ^2.2.7 |
| 41 | [@pram1t/mustard-tools](https://www.npmjs.com/package/@pram1t/mustard-tools) | 1.0.0-rc.7 | 51 | 运行时 | CJS | SafeSearchType, search | dependency ^2.2.7 |
| 42 | [@xinggaoya/opencode](https://www.npmjs.com/package/@xinggaoya/opencode) | 0.1.4 | — | 仅清单 | — | — | dependency ^2.2.7 |
| 43 | [@verboo/code](https://www.npmjs.com/package/@verboo/code) | 0.14.5 | 4,671 | 仅清单 | — | — | dependency ^2.2.7 |
| 44 | [aiko-code](https://www.npmjs.com/package/aiko-code) | 0.10.5 | — | 未深扫 | — | — | dependency ^2.2.7 |
| 45 | [@marwan_reyad/neuron-agent](https://www.npmjs.com/package/@marwan_reyad/neuron-agent) | 0.6.19 | — | 仅清单 | — | — | dependency ^2.2.7 |
| 46 | [forst-tui](https://www.npmjs.com/package/forst-tui) | 0.3.4 | — | 仅清单 | — | — | dependency ^2.2.7 |
| 47 | [@aethermind-ai/aethermind](https://www.npmjs.com/package/@aethermind-ai/aethermind) | 0.1.1 | 45 | 未深扫 | — | — | dependency ^2.2.7 |
| 48 | [@duheso/zerocli](https://www.npmjs.com/package/@duheso/zerocli) | 1.4.9 | — | 仅清单 | — | — | dependency ^2.2.7 |
| 49 | [magichorse](https://www.npmjs.com/package/magichorse) | 2026.4.24-3 | 33 | 运行时 | named | SafeSearchType, search | dependency ^2.2.7 |
| 50 | [neocode-cli](https://www.npmjs.com/package/neocode-cli) | 0.1.8 | 30 | 仅清单 | — | — | dependency ^2.2.7 |
| 51 | [stratagem-x7](https://www.npmjs.com/package/stratagem-x7) | 0.4.4 | — | 仅清单 | — | — | dependency ^2.2.7 |
| 52 | [@pelete89/openclaude](https://www.npmjs.com/package/@pelete89/openclaude) | 0.4.1 | 23 | 仅清单 | — | — | dependency ^2.2.7 |
| 53 | [factlite](https://www.npmjs.com/package/factlite) | 1.1.0 | — | 运行时 | dynamic | search | dependency ^2.2.7 |
| 54 | [@simpletoolsindia/beastcli](https://www.npmjs.com/package/@simpletoolsindia/beastcli) | 1.1.9 | — | 仅清单 | — | — | dependency ^2.2.7 |
| 55 | [@puku/puku-cli](https://www.npmjs.com/package/@puku/puku-cli) | 1.8.41 | 4,072 | 仅清单 | — | — | dependency ^2.2.7 |
| 56 | [@codemastersuper/codemastersuper](https://www.npmjs.com/package/@codemastersuper/codemastersuper) | 1.0.0 | 26 | 仅清单 | — | — | dependency ^2.2.7 |
| 57 | [openclaudefree](https://www.npmjs.com/package/openclaudefree) | 0.2.0 | — | 仅清单 | — | — | dependency ^2.2.7 |
| 58 | [@vantagesec/socc](https://www.npmjs.com/package/@vantagesec/socc) | 0.1.19 | 148 | 仅清单 | — | — | dependency ^2.2.7 |
| 59 | [@dxa-deimos/cli](https://www.npmjs.com/package/@dxa-deimos/cli) | 0.2.16 | 61 | 仅清单 | — | — | dependency 2.2.7 |
| 60 | [iflow4nova-core](https://www.npmjs.com/package/iflow4nova-core) | 0.4.1 | 38 | 运行时 | named | search | dependency ^2.2.7 |
| 61 | [iflow4nova](https://www.npmjs.com/package/iflow4nova) | 1.0.19 | 171 | 仅清单 | — | — | dependency ^2.2.7 |
| 62 | [cloudcoder](https://www.npmjs.com/package/cloudcoder) | 0.3.11 | 63 | 仅清单 | — | — | dependency ^2.2.7 |
| 63 | [@fabianocarcosta/carvalhocode](https://www.npmjs.com/package/@fabianocarcosta/carvalhocode) | 0.1.11 | 43 | 仅清单 | — | — | dependency ^2.2.7 |
| 64 | [@fluxluffy/openclaude](https://www.npmjs.com/package/@fluxluffy/openclaude) | 0.1.10 | 29 | 仅清单 | — | — | dependency ^2.2.7 |
| 65 | [@quantum-ai/freeclaude](https://www.npmjs.com/package/@quantum-ai/freeclaude) | 0.1.8 | 1,238 | 未深扫 | — | — | dependency ^2.2.7 |
| 66 | [@lucasonline0/leblonde](https://www.npmjs.com/package/@lucasonline0/leblonde) | 0.1.9 | 41 | 仅清单 | — | — | dependency ^2.2.7 |
| 67 | [gouwa](https://www.npmjs.com/package/gouwa) | 0.1.18 | 146 | 仅清单 | — | — | dependency ^2.2.7 |
| 68 | [@flowforgejs/nodes](https://www.npmjs.com/package/@flowforgejs/nodes) | 0.1.4 | 18 | 运行时 | dynamic | SafeSearchType, search, searchImages, searchNews | dependency ^2.2.5 |
| 69 | [flowforgejs](https://www.npmjs.com/package/flowforgejs) | 0.1.2 | 29 | 运行时 | dynamic | SafeSearchType, search, searchImages, searchNews | dependency ^2.2.5 |
| 70 | [tsunamicli](https://www.npmjs.com/package/tsunamicli) | 4.26.61 | 3,749 | 运行时 | dynamic | SafeSearchType, search | dependency ^2.2.7 |
| 71 | [@amirtechai/xclaude](https://www.npmjs.com/package/@amirtechai/xclaude) | 0.2.5 | 123 | 仅清单 | — | — | dependency ^2.2.7 |
| 72 | [ccmakercode](https://www.npmjs.com/package/ccmakercode) | 0.1.11 | 53 | 仅清单 | — | — | dependency ^2.2.7 |
| 73 | [@vortexbaba/aether](https://www.npmjs.com/package/@vortexbaba/aether) | 0.0.1 | 20 | 仅清单 | — | — | dependency ^2.2.7 |
| 74 | [@oevortex/aether](https://www.npmjs.com/package/@oevortex/aether) | 0.0.1 | 28 | 仅清单 | — | — | dependency ^2.2.7 |
| 75 | [@opencow-ai/opencow-agent-sdk](https://www.npmjs.com/package/@opencow-ai/opencow-agent-sdk) | 0.4.20 | 1,895 | 仅清单 | — | — | dependency ^2.2.7 |
| 76 | [@nilngn/nilcode](https://www.npmjs.com/package/@nilngn/nilcode) | 1.0.5 | 44 | 仅清单 | — | — | dependency ^2.2.7 |
| 77 | [@ak9024/openclaude](https://www.npmjs.com/package/@ak9024/openclaude) | 0.1.11 | 71 | 仅清单 | — | — | dependency ^2.2.7 |
| 78 | [@gakr-gakr/gakrcli](https://www.npmjs.com/package/@gakr-gakr/gakrcli) | 0.5.7 | 241 | 仅清单 | — | — | dependency ^2.2.7 |
| 79 | [@hafizabdulahad0/zynops](https://www.npmjs.com/package/@hafizabdulahad0/zynops) | 0.1.8 | 23 | 未深扫 | — | — | dependency ^2.2.7 |
| 80 | [@zyracord/zyracode](https://www.npmjs.com/package/@zyracord/zyracode) | 0.2.1 | 29 | 仅清单 | — | — | dependency ^2.2.7 |
| 81 | [open-brevya](https://www.npmjs.com/package/open-brevya) | 0.1.10 | 39 | 仅清单 | — | — | dependency ^2.2.7 |
| 82 | [parallax-dev](https://www.npmjs.com/package/parallax-dev) | 1.3.14 | 127 | 运行时 | named | search | dependency ^2.2.7 |
| 83 | [nova-terminal-ai](https://www.npmjs.com/package/nova-terminal-ai) | 0.4.0 | 40 | 仅清单 | — | — | dependency ^2.2.7 |
| 84 | [nova-ai-engine](https://www.npmjs.com/package/nova-ai-engine) | 0.3.1 | 17 | 运行时 | named | search | dependency ^2.2.7 |
| 85 | [opencandle](https://www.npmjs.com/package/opencandle) | 0.13.0 | 1,609 | 运行时 | named | SafeSearchType, SearchTimeType, search, searchNews | dependency ^2.2.7 |
| 86 | [opencoder-cli](https://www.npmjs.com/package/opencoder-cli) | 1.0.17 | 55 | 仅清单 | — | — | dependency ^2.2.7 |
| 87 | [@10iii/air-core](https://www.npmjs.com/package/@10iii/air-core) | 0.2.18 | 196 | 运行时 | dynamic | SafeSearchType*, search* | dependency ^2.2.7 |
| 88 | [@iflow-mcp/laozuzhen-chatvideo-yucut](https://www.npmjs.com/package/@iflow-mcp/laozuzhen-chatvideo-yucut) | 1.0.0 | 120 | 未深扫 | — | — | dependency ^2.2.7 |
| 89 | [@coopah/bentley-tool-web-search](https://www.npmjs.com/package/@coopah/bentley-tool-web-search) | 0.3.0 | 32 | 运行时 | named | SafeSearchType, search | dependency ^2.2.7 |
| 90 | [saasgadget](https://www.npmjs.com/package/saasgadget) | 0.1.1 | 19 | 运行时 | dynamic | search* | dependency ^2.2.0 |
| 91 | [@agntk/search](https://www.npmjs.com/package/@agntk/search) | 1.2.7 | 41 | 运行时 | dynamic | SafeSearchType, SearchTimeType, search | dependency ^2.2.7 |
| 92 | [intercept-mcp](https://www.npmjs.com/package/intercept-mcp) | 5.6.1 | 693 | 运行时 | dynamic | SafeSearchType, search | dependency ^2.2.7 |
| 93 | [@iflow-mcp/yokingma-one-search-mcp](https://www.npmjs.com/package/@iflow-mcp/yokingma-one-search-mcp) | 1.1.2 | 19 | 运行时 | CJS, named, namespace, type | SafeSearchType, SearchOptions, search | dependency ^2.2.7 |
| 94 | [@naved-uddin/englishjs](https://www.npmjs.com/package/@naved-uddin/englishjs) | 2.3.2 | 81 | 运行时 | named | search | dependency ^2.2.7 |
| 95 | [@prizma-leon/prizma-companion](https://www.npmjs.com/package/@prizma-leon/prizma-companion) | 1.8.3 | — | 运行时 | named | search | dependency ^2.2.7 |
| 96 | [@tenex-chat/backend](https://www.npmjs.com/package/@tenex-chat/backend) | 0.9.13 | 69 | 运行时 | named | SafeSearchType, SearchTimeType, search | dependency ^2.2.7 |
| 97 | [@tenex-chat/daemon](https://www.npmjs.com/package/@tenex-chat/daemon) | 0.9.1 | 32 | 运行时 | named | SafeSearchType, SearchTimeType, search | dependency ^2.2.7 |
| 98 | [one-search-mcp-gj](https://www.npmjs.com/package/one-search-mcp-gj) | 1.0.1 | 28 | 运行时 | CJS, named, namespace, type | SafeSearchType, SearchOptions, search | dependency ^2.2.7 |
| 99 | [@elizaos/plugin-research](https://www.npmjs.com/package/@elizaos/plugin-research) | 0.1.0 | 81 | 仅清单 | — | — | dependency ^2.2.7 |
| 100 | [look4itjs](https://www.npmjs.com/package/look4itjs) | 0.1.0 | 13 | 运行时 | named | SafeSearchType, search | dependency ^2.2.7 |
| 101 | [@next-open-ai/openclawx](https://www.npmjs.com/package/@next-open-ai/openclawx) | 1.0.1 | 122 | 运行时 | named | search | dependency ^2.2.7 |
| 102 | [@ixo/common](https://www.npmjs.com/package/@ixo/common) | 1.2.0 | 1,109 | 仅清单 | — | — | dependency ^2.2.5 |
| 103 | [@next-open-ai/openbot](https://www.npmjs.com/package/@next-open-ai/openbot) | 0.6.66 | 166 | 运行时 | named | search | dependency ^2.2.7 |
| 104 | [@wingman-ai/gateway](https://www.npmjs.com/package/@wingman-ai/gateway) | 0.6.0 | 209 | 运行时 | CJS, named | search | dependency ^2.2.7 |
| 105 | [devcode-ai](https://www.npmjs.com/package/devcode-ai) | 1.8.1 | 5,822 | 仅清单 | — | — | dependency ^2.2.7 |
| 106 | [@gair/data-factory](https://www.npmjs.com/package/@gair/data-factory) | 0.1.5 | 45 | 仅清单 | — | — | dependency ^2.2.7 |
| 107 | [shipspec-cli](https://www.npmjs.com/package/shipspec-cli) | 0.2.0 | — | 运行时 | named | SafeSearchType, search | dependency ^2.2.7 |
| 108 | [@ericthered926/duckduckgo-mcp-server](https://www.npmjs.com/package/@ericthered926/duckduckgo-mcp-server) | 0.6.0 | 165,594 | 运行时 | namespace | SafeSearchType, SearchTimeType, search, searchNews | dependency ^2.2.7 |
| 109 | [isis-mcp](https://www.npmjs.com/package/isis-mcp) | 2.0.0 | 31 | 仅清单 | — | — | dependency ^2.2.7 |
| 110 | [@indiccoder/mentis-cli](https://www.npmjs.com/package/@indiccoder/mentis-cli) | 1.1.5 | 62 | 运行时 | CJS | search | dependency ^2.2.7 |
| 111 | [n8n-nodes-websearch](https://www.npmjs.com/package/n8n-nodes-websearch) | 1.0.0 | 103 | 运行时 | CJS | SafeSearchType, search | dependency ^2.2.7 |
| 112 | [@iflow-mcp/duckduckgo-mcp-server](https://www.npmjs.com/package/@iflow-mcp/duckduckgo-mcp-server) | 0.1.2 | 16 | 运行时 | namespace | SafeSearchType, search | dependency 2.2.7 |
| 113 | [@iflow-mcp/web3-research-mcp](https://www.npmjs.com/package/@iflow-mcp/web3-research-mcp) | 1.0.1 | 24 | 运行时 | namespace | SafeSearchType, images, news, search, videos | dependency ^2.2.1 |
| 114 | [@iflow-mcp/one-search-mcp](https://www.npmjs.com/package/@iflow-mcp/one-search-mcp) | 1.0.11 | 20 | 运行时 | CJS, named, namespace, type | SafeSearchType, SearchOptions, length, pop, search, splice | dependency ^2.2.7 |
| 115 | [@deepagents/toolbox](https://www.npmjs.com/package/@deepagents/toolbox) | 5.0.0 | 1,597 | 运行时 | named, namespace | SafeSearchType, SearchTimeType, search, searchImages, searchNews, stocks | dependency ^2.2.7 |
| 116 | [@fastmcp-me/duck-duck-mcp](https://www.npmjs.com/package/@fastmcp-me/duck-duck-mcp) | 1.0.5 | 21 | 运行时 | named | SafeSearchType, search | dependency ^2.2.5 |
| 117 | [gpt-research](https://www.npmjs.com/package/gpt-research) | 1.0.1 | 42 | 仅清单 | — | — | dependency ^2.2.5 |
| 118 | [@deepagent/duck-duck-go](https://www.npmjs.com/package/@deepagent/duck-duck-go) | 8.4.2 | 63 | 运行时 | named | SafeSearchType, SearchOptions, search | dependency ^2.2.7 |
| 119 | [@gair/sii-cli](https://www.npmjs.com/package/@gair/sii-cli) | 0.0.74 | 132 | 未深扫 | — | — | dependency ^2.2.7 |
| 120 | [@psachan/pitools](https://www.npmjs.com/package/@psachan/pitools) | 0.4.2 | 35 | 运行时 | CJS | SafeSearchType, search | dependency ^2.2.7 |
| 121 | [health-wellness-advisor-mcp-server](https://www.npmjs.com/package/health-wellness-advisor-mcp-server) | 0.1.6 | 43 | 运行时 | namespace | SafeSearchType, search | dependency 2.2.7 |
| 122 | [llm-search](https://www.npmjs.com/package/llm-search) | 1.0.5 | 49 | 运行时 | CJS | SafeSearchType, search | dependency ^2.2.7 |
| 123 | [cygen](https://www.npmjs.com/package/cygen) | 5.0.2 | 107 | 仅清单 | — | — | dependency ^2.2.7 |
| 124 | [n8n-nodes-duckduckgo-search](https://www.npmjs.com/package/n8n-nodes-duckduckgo-search) | 32.9.2 | 1,193 | 运行时 | CJS | SafeSearchType, SearchTimeType, search, searchNews, searchVideos | dependency ^2.2.7 |
| 125 | [web3-research-mcp](https://www.npmjs.com/package/web3-research-mcp) | 1.0.4 | 2,931 | 运行时 | namespace | SafeSearchType, images, news, search, videos | dependency ^2.2.1 |
| 126 | [@bat-ai/core](https://www.npmjs.com/package/@bat-ai/core) | 0.1.4 | 37 | 仅清单 | — | — | dependency ^2.2.7 |
| 127 | [@vastxie/99ai-plugin](https://www.npmjs.com/package/@vastxie/99ai-plugin) | 0.1.0 | — | 运行时 | named | SafeSearchType, search | dependency ^2.2.5 |
| 128 | [n8n-nodes-ddg](https://www.npmjs.com/package/n8n-nodes-ddg) | 0.1.1 | 22 | 运行时 | CJS | search, searchImages, searchNews, searchVideos | dependency ^2.2.5 |
| 129 | [codebro](https://www.npmjs.com/package/codebro) | 0.0.26 | — | 仅清单 | — | — | dependency ^2.2.7 |
| 130 | [duckduckgo-mcp-server](https://www.npmjs.com/package/duckduckgo-mcp-server) | 0.1.2 | 7,483 | 运行时 | namespace | SafeSearchType, search | dependency 2.2.7 |
| 131 | [@runparse/agent-script](https://www.npmjs.com/package/@runparse/agent-script) | 0.0.2 | 1 | 运行时 | CJS, named | SearchOptions, search | dependency 2.2.7 |
| 132 | [@agent-infra/duckduckgo-search](https://www.npmjs.com/package/@agent-infra/duckduckgo-search) | 0.0.1 | 954 | 运行时 | CJS, named, namespace | SafeSearchType, SearchOptions, SearchResults, search | dependency ^2.2.7 |
| 133 | [semem](https://www.npmjs.com/package/semem) | 1.5.4 | 192 | 运行时 | named | SafeSearchType, search | dependency ^2.2.7 |
| 134 | [@agentic/duck-duck-go](https://www.npmjs.com/package/@agentic/duck-duck-go) | 7.6.9 | — | 运行时 | named | SafeSearchType, SearchOptions, search | dependency ^2.2.7 |
| 135 | [@llamaindex/tools](https://www.npmjs.com/package/@llamaindex/tools) | 0.2.1 | 563 | 运行时 | CJS, named | search | dependency ^2.2.5 |
| 136 | [@pointerhq/project-pointer](https://www.npmjs.com/package/@pointerhq/project-pointer) | 0.1.14 | 3 | 源码提及 | — | — | dependency ^2.2.7 |
| 137 | [one-search-mcp](https://www.npmjs.com/package/one-search-mcp) | 1.2.2 | 1,723 | 运行时 | CJS | SafeSearchType, search | dependency ^2.2.7 |
| 138 | [langcode](https://www.npmjs.com/package/langcode) | 1.0.40 | — | 仅清单 | — | — | dependency ^2.2.7 |
| 139 | [knowledgefeed](https://www.npmjs.com/package/knowledgefeed) | 1.0.6 | — | 运行时 | CJS | SafeSearchType, searchImages, searchNews | dependency ^2.2.7 |
| 140 | [duckduckgo-mpc-server](https://www.npmjs.com/package/duckduckgo-mpc-server) | 0.1.2 | 34 | 运行时 | namespace | SafeSearchType, search | dependency 2.2.7 |
| 141 | [beeai-framework-electron](https://www.npmjs.com/package/beeai-framework-electron) | 0.1.2 | 13 | 运行时 | CJS, named, re-export | SafeSearchType, SearchOptions, search | dependency ^2.2.7 |
| 142 | [beeai-framework](https://www.npmjs.com/package/beeai-framework) | 0.1.30 | 10,642 | 运行时 | CJS, named, re-export | SafeSearchType, SearchOptions, search | dependency ^2.2.7 |
| 143 | [@lewist9x/bee-agent-framework](https://www.npmjs.com/package/@lewist9x/bee-agent-framework) | 0.0.692 | 51 | 运行时 | CJS, named, re-export | SafeSearchType, SearchOptions, search | dependency ^2.2.7 |
| 144 | [node-deepresearch](https://www.npmjs.com/package/node-deepresearch) | 1.4.0 | 55 | 运行时 | CJS | SafeSearchType, search | dependency ^2.2.7 |
| 145 | [@letruxux/web-search](https://www.npmjs.com/package/@letruxux/web-search) | 1.0.2 | 35 | 运行时 | named | search | dependency ^2.2.7 |
| 146 | [duck-duck-mcp](https://www.npmjs.com/package/duck-duck-mcp) | 1.0.5 | 139 | 运行时 | named | SafeSearchType, search | dependency ^2.2.5 |
| 147 | [@travisennis/acai-core](https://www.npmjs.com/package/@travisennis/acai-core) | 0.0.47 | 66 | 运行时 | named | SafeSearchType, SearchResults, search | dependency ^2.2.7 |
| 148 | [bee-agent-framework](https://www.npmjs.com/package/bee-agent-framework) | 0.1.2 | 324 | 运行时 | CJS, named, re-export | SafeSearchType, SearchOptions, search | dependency ^2.2.7 |
| 149 | [nhat-cli](https://www.npmjs.com/package/nhat-cli) | 1.1.3 | 77 | 运行时 | CJS | searchNews | dependency ^2.2.5 |
| 150 | [n8n-nodes-duckduckgo](https://www.npmjs.com/package/n8n-nodes-duckduckgo) | 0.1.1 | 119 | 运行时 | CJS | search, searchImages, searchNews, searchVideos | dependency ^2.2.5 |
| 151 | [@blackmad/md-googlify](https://www.npmjs.com/package/@blackmad/md-googlify) | 1.0.5 | 13 | 运行时 | namespace | SafeSearchType, SearchResult, search | dependency ^2.2.4 |
| 152 | [auto-gpt-ts](https://www.npmjs.com/package/auto-gpt-ts) | 0.0.3 | 178 | 运行时 | CJS, namespace | SearchResult, search | dependency ^2.2.3 |
| 153 | [yuomi](https://www.npmjs.com/package/yuomi) | 1.0.5 | 45 | 运行时 | CJS | SafeSearchType, search | dependency ^2.2.3 |
| 154 | [catai](https://www.npmjs.com/package/catai) | 3.3.0 | 287 | 运行时 | default | forecast | dependency ^2.2.7 |
| 155 | [hufferpuff](https://www.npmjs.com/package/hufferpuff) | 0.0.1 | 11 | 运行时 | named | SafeSearchType, search | dependency ^2.2.1 |
| 156 | [@wondrous/so](https://www.npmjs.com/package/@wondrous/so) | 1.0.1 | 12 | 运行时 | CJS | SafeSearchType, search | dependency ^2.2.4 |
| 157 | [lyrics-searcher-musixmatch](https://www.npmjs.com/package/lyrics-searcher-musixmatch) | 1.0.2 | 16 | 运行时 | CJS, named | SafeSearchType, search | dependency ^2.1.5 |

\* 表示正则扫描后又经公开发布文件人工复核的符号。
