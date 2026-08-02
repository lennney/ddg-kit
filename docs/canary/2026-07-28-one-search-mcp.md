# one-search-mcp 本地 canary

日期：2026-07-28
状态：兼容验证通过；PR 未合入；正向 live 结果受 DuckDuckGo 挑战阻断

## 范围

- 上游仓库：`yokingma/one-search-mcp`
- 上游提交：`247778f40c6ab3caef96966797554b821c502998`
- 上游源码版本：`1.2.3`
- ddg-kit 提交：`865577c`
- ddg-kit 包：本地 `ddg-kit-0.0.0.tgz`
- 操作位置：独立临时 clone
- 本地 canary 当时未创建提交、远程、push、PR 或发布

## 基线

上游原样安装后：

- `npm test`：13 个文件通过，1 个跳过；54 个测试通过，1 个跳过
- `npm run build`：通过
- `npm run lint`：0 个 error，16 个既有 warning
- `npm audit`：6 个既有漏洞，2 个 moderate、4 个 high

## 迁移改动

- 依赖从 `duck-duck-scrape` 换为本地 `ddg-kit` tarball
- 两个源码文件的 import 换为 `ddg-kit`
- 第三个请求参数从 `response_timeout` 映射为 `timeoutMs`
- 保留 `AbortSignal`、`SafeSearchType` 和调用方重试策略

## 离线结果

迁移后的测试、构建和 lint 与基线结果一致。TypeScript 编译验证了公开
`SearchOptions`、`SafeSearchType` 和三参数 `search` 接口。

## Live canary

调用链：

`one-search-mcp duckDuckGoSearch` → 本地打包的 `ddg-kit` → DuckDuckGo

参数：

- query：`OpenAI official website`
- timeout：15 秒
- maxResults：3
- retry：0

首次调用返回 `success: true`，结果数为 0。脱敏诊断随后确认：

- bootstrap：HTTP 200
- Web preload：HTTP 202
- HTML fallback：HTTP 202，包含挑战标记
- Lite fallback：HTTP 202，包含挑战标记

`ddg-kit` 当时没有检查 HTML/Lite 的挑战标记，因此把挑战页误判成空结果。

## 修复与复验

`ddg-kit` 现在对 Web、HTML 和 Lite 使用同一组挑战标记检查。新增 fixture
验证 Lite 挑战会抛出 `DdgError`，错误码为 `BOT_CHALLENGE`。

修复后：

- `ddg-kit`：24 个测试通过，`npm run check` 通过
- `one-search-mcp`：55 个测试通过，1 个跳过；构建通过
- `one-search-mcp` 新增 typed error 映射，`BOT_CHALLENGE` 不进入立即重试
- live canary 返回 `DdgError` / `BOT_CHALLENGE`，不再返回空成功

DuckDuckGo 在复验时持续返回挑战，所以本次运行没有取得正向搜索结果。兼容
接口、构建和挑战错误语义已经通过；正向 live 结果仍待无挑战窗口验证。

## 外部后续

日期：2026-07-29

- 目标仓库提交：`247778f40c6ab3caef96966797554b821c502998`
- 迁移提交：`4ed919fa02fa5b59fb9fb9d3f704796bd37478e1`
- PR：
  [`yokingma/one-search-mcp#14`](https://github.com/yokingma/one-search-mcp/pull/14)
- 依赖：公开发布的 `ddg-kit@^0.1.0`

PR 保留现有 MCP schema 和结果格式，将字符串或数字超时映射为 `timeoutMs`，
并保留 `AbortSignal`。应用层遇到 `BOT_CHALLENGE` 或不可重试的 `DdgError`
时停止立即重试。

最终验证：

- DuckDuckGo 与路由聚焦测试：14/14 通过
- 全量测试：57 个通过，1 个跳过
- Node 20.20.2、22.23.1：全量测试和构建通过
- lint：0 个 error，16 个既有 warning
- `npm pack --dry-run`：通过
- `npm ci`：与基线相同的 2 个 moderate、4 个 high 审计项

PR 验证未执行 live DuckDuckGo 请求。后续状态见下方外部结果。

## 外部结果（2026-07-31）

维护者关闭 [PR #14](https://github.com/yokingma/one-search-mcp/pull/14)，未合入
迁移。维护者确认实现通过测试，但认为新包当前的供应链风险和长期维护证据
不足以采用；待形成成熟维护轨迹和独立的长期采用证据后再考虑。

这次结果说明当前主要缺口是维护信任，而不是 Web API 兼容合同。该 canary
仍保留为兼容验证证据，但不计入已接受的下游采用数量。
