# one-search-mcp 本地 canary

日期：2026-07-28
状态：兼容验证通过；正向 live 结果受 DuckDuckGo 挑战阻断

## 范围

- 上游仓库：`yokingma/one-search-mcp`
- 上游提交：`247778f40c6ab3caef96966797554b821c502998`
- 上游源码版本：`1.2.3`
- ddg-kit 提交：`865577c`
- ddg-kit 包：本地 `ddg-kit-0.0.0.tgz`
- 操作位置：独立临时 clone
- 未创建提交、远程、push、PR 或发布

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
