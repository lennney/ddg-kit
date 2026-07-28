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
