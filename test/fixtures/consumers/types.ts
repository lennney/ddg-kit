import ddg, {
  SafeSearchType,
  SearchTimeType,
  createDdgClient,
  search,
  searchNews,
} from "ddg-kit";
import type {
  DdgClient,
  DdgClientOptions,
  DdgErrorCode,
  NewsResult,
  NewsSearchOptions,
  NewsSearchResults,
  RelatedResult,
  RequestOptions,
  SearchOptions,
  SearchResult,
  SearchResultBang,
  SearchResults,
} from "ddg-kit";

const options: SearchOptions = {
  safeSearch: SafeSearchType.MODERATE,
  time: SearchTimeType.WEEK,
};
const request: RequestOptions = {
  proxy: false,
  timeoutMs: 5_000,
};
const clientOptions: DdgClientOptions = {
  challengeCooldownMs: 30_000,
};
const client: DdgClient = createDdgClient(clientOptions);
const code: DdgErrorCode = "BOT_CHALLENGE";

void search("query", options, request);
void searchNews("query");
void client.search("query");
void ddg.search("query");
void code;

export type CompatibilityTypes = {
  bang: SearchResultBang;
  searchResult: SearchResult;
  related: RelatedResult;
  searchResults: SearchResults;
  newsOptions: NewsSearchOptions;
  newsResult: NewsResult;
  newsResults: NewsSearchResults;
};
