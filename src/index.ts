import { createDdgClientWithTransport } from "./internal/client.js";
import { resolveClientOptions } from "./internal/config.js";
import { createUndiciTransport } from "./internal/undici-transport.js";
import {
  SafeSearchType,
  SearchTimeType,
} from "./types.js";
import type {
  DdgClient,
  DdgClientOptions,
  NewsSearchOptions,
  NewsSearchResults,
  RequestOptions,
  SearchOptions,
  SearchResults,
} from "./types.js";

export { DdgError } from "./errors.js";
export type { DdgErrorCode } from "./errors.js";
export * from "./types.js";

export function createDdgClient(
  options: DdgClientOptions = {},
): DdgClient {
  return createDdgClientWithTransport(
    createUndiciTransport(),
    resolveClientOptions(options),
  );
}

const defaultClient = createDdgClient();

export function search(
  query: string,
  options?: SearchOptions,
  request?: RequestOptions,
): Promise<SearchResults> {
  return defaultClient.search(query, options, request);
}

export function searchNews(
  query: string,
  options?: NewsSearchOptions,
  request?: RequestOptions,
): Promise<NewsSearchResults> {
  return defaultClient.searchNews(query, options, request);
}

const ddg = Object.freeze({
  search,
  searchNews,
  SafeSearchType,
  SearchTimeType,
  createDdgClient,
});

export default ddg;
