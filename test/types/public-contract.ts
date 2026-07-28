import { SafeSearchType, SearchTimeType } from "../../src/index.js";
import type {
  DdgClient,
  DdgClientOptions,
  NewsResult,
  NewsSearchOptions,
  NewsSearchResults,
  RelatedResult,
  RequestOptions,
  SearchOptions,
  SearchResult,
  SearchResultBang,
  SearchResults,
} from "../../src/index.js";

const bang: SearchResultBang = {
  domain: "example.com",
  prefix: "!example",
  title: "Example",
};

const searchResult: SearchResult = {
  bang,
  description: "Description",
  hostname: "example.com",
  icon: "",
  rawDescription: "Description",
  title: "Example",
  url: "https://example.com/",
};

const related: RelatedResult = {
  raw: "Related",
  text: "Related",
};

const newsResult: NewsResult = {
  date: 0,
  excerpt: "Excerpt",
  isOld: false,
  relativeTime: "now",
  syndicate: "Example News",
  title: "Headline",
  url: "https://example.com/news",
};

const searchOptions: SearchOptions = {
  locale: "en-US",
  marketRegion: "us-en",
  maxResults: 10,
  offset: 0,
  region: "us-en",
  safeSearch: SafeSearchType.MODERATE,
  time: SearchTimeType.WEEK,
  vqd: "token",
};

const dateRangeOptions: SearchOptions = {
  safeSearch: "strict",
  time: "2026-01-01..2026-01-31",
};

const newsOptions: NewsSearchOptions = {
  locale: "en-US",
  maxResults: 5,
  offset: 0,
  safeSearch: "off",
  time: SearchTimeType.DAY,
  vqd: "token",
};

const requestOptions: RequestOptions = {
  proxy: false,
  signal: new AbortController().signal,
  timeoutMs: 5_000,
};

const clientOptions: DdgClientOptions = {
  challengeCooldownMs: 30_000,
  proxy: new URL("http://localhost:8080"),
  timeoutMs: 10_000,
};

const searchResults: SearchResults = {
  news: [newsResult],
  noResults: false,
  related: [related],
  results: [searchResult],
  vqd: "token",
};

const newsResults: NewsSearchResults = {
  noResults: false,
  results: [newsResult],
  vqd: "token",
};

declare const client: DdgClient;

void client.search("query", searchOptions, requestOptions);
void client.search("query", dateRangeOptions);
void client.searchNews("query", newsOptions, requestOptions);
void clientOptions;
void searchResults;
void newsResults;
