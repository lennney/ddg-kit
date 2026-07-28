# beeai-framework 本地 canary

日期：2026-07-28
状态：核心兼容通过；正向 live 结果待验证

## 范围

- 上游仓库：`i-am-bee/beeai-framework`
- 上游提交：`21284d7f53d5a50e546350f371c69747bd6a176b`
- TypeScript 包版本：`0.1.30`
- ddg-kit：当前工作区本地 tarball
- 操作位置：独立浅 clone
- 未创建提交、远程、push、PR 或发布

本次只验证 TypeScript `DuckDuckGoSearchTool` 的类型、测试和打包路径。

## 基线与迁移

原始 `duckDuckGoSearch.test.ts` 有 5 个测试，全部通过。测试先把 mock source
切到 `ddg-kit`，生产代码仍引用旧库时，3 个检索用例进入旧库网络路径并失败，
证明测试能捕获未迁移的 import。

迁移改动：

- 依赖、生产 import 和测试 mock source 换为 `ddg-kit`
- 保留 `SafeSearchType` 的公开 re-export
- `SearchOptions` 改为 type-only import
- `httpClientOptions` 从 Needle 的 `NeedleOptions` 收窄为
  `ddg-kit.RequestOptions`
- 保留 `proxy` 和 `AbortSignal`
- 移除 Needle 专属 header、TLS 校验选项和 URL 修改器
- 移除不再使用的 `header-generator` 与 `@types/needle`

BeeAI 原有 throttle、分页和结果映射没有改变。

## 验证结果

- DuckDuckGo 工具与相邻 similarity 测试：8/8 通过
- `tsc --noEmit`：通过
- 相关文件 ESLint：通过
- 相关文件 Prettier：通过
- CJS/ESM bundling：通过
- 全量 DTS worker：因 Node worker heap 上限退出
- live 工具调用：返回 `DdgError`，错误码为 `UNKNOWN`

live 调用没有返回空成功。当前证据没有区分临时网络失败与 DuckDuckGo 响应
变化，因此正向结果仍待验证。

## PR 注意项

BeeAI 对外公开了 `httpClientOptions`。上游 PR 需要在变更说明中写明
`NeedleOptions` 到 `RequestOptions` 的类型变化，并说明
`BEEAI_DDG_TOOL_PROXY_VERIFY` 不再适用。该变化不能作为无影响的依赖替换提交。
