import { load } from "cheerio";

import { DdgError } from "../errors.js";
import type {
  DdgClientOptions,
  NewsResult,
  NewsSearchOptions,
  NewsSearchResults,
  RequestOptions,
  SearchOptions,
} from "../types.js";
import { SafeSearchType } from "../types.js";
import type {
  Transport,
  TransportResponse,
} from "./transport.js";
import {
  normalizeQuery,
  normalizeSearchOptions,
} from "./validation.js";

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) " +
  "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const VQD_PATTERN = /\bvqd\s*=\s*["'](\d+-\d+(?:-\d+)?)["']/;
const BOOTSTRAP_MAX_BYTES = 2 * 1_024 * 1_024;
const NEWS_MAX_BYTES = 8 * 1_024 * 1_024;

function decodeHtml(value: string): string {
  return load(`<body>${value}</body>`)("body").text();
}

function assertSuccessfulResponse(response: TransportResponse): void {
  if (response.status === 429) {
    throw new DdgError("RATE_LIMITED", "Provider rate limited the request.", {
      retryable: true,
      status: response.status,
    });
  }

  if (response.status >= 500) {
    throw new DdgError("UPSTREAM_5XX", "Provider returned a server error.", {
      retryable: true,
      status: response.status,
    });
  }

  if (response.status >= 400) {
    throw new DdgError("UPSTREAM_4XX", "Provider rejected the request.", {
      retryable: false,
      status: response.status,
    });
  }
}

function extractVqd(body: string): string {
  const vqd = VQD_PATTERN.exec(body)?.[1];

  if (vqd === undefined) {
    throw new DdgError(
      "PARSE_ERROR",
      "Provider News bootstrap did not contain a valid VQD token.",
      { retryable: true },
    );
  }

  return vqd;
}

function parseNewsResults(body: string, maxResults: number): NewsResult[] {
  let parsed: unknown;

  try {
    parsed = JSON.parse(body);
  } catch {
    throw new DdgError(
      "PARSE_ERROR",
      "Provider News response contained invalid JSON.",
      { retryable: true },
    );
  }

  if (
    typeof parsed !== "object" ||
    parsed === null ||
    !("results" in parsed) ||
    !Array.isArray(parsed.results)
  ) {
    throw new DdgError(
      "PARSE_ERROR",
      "Provider News response did not match the result contract.",
      { retryable: true },
    );
  }

  const results: NewsResult[] = [];

  for (const candidate of parsed.results) {
    if (typeof candidate !== "object" || candidate === null) {
      continue;
    }

    const value = candidate as Record<string, unknown>;

    if (
      typeof value.date !== "number" ||
      typeof value.excerpt !== "string" ||
      typeof value.relative_time !== "string" ||
      typeof value.syndicate !== "string" ||
      typeof value.title !== "string" ||
      typeof value.url !== "string"
    ) {
      continue;
    }

    results.push({
      date: value.date,
      excerpt: decodeHtml(value.excerpt),
      ...(typeof value.image === "string" ? { image: value.image } : {}),
      isOld: Boolean(value.is_old),
      relativeTime: value.relative_time,
      syndicate: value.syndicate,
      title: decodeHtml(value.title),
      url: value.url,
    });

    if (results.length >= maxResults) {
      break;
    }
  }

  return results;
}

function transportOptions(
  clientOptions: DdgClientOptions,
  requestOptions: RequestOptions,
): Pick<
  Parameters<Transport["request"]>[0],
  "proxy" | "signal" | "timeoutMs"
> {
  const proxy = requestOptions.proxy ?? clientOptions.proxy;
  const timeoutMs = requestOptions.timeoutMs ?? clientOptions.timeoutMs;

  return {
    ...(proxy === undefined ? {} : { proxy }),
    ...(requestOptions.signal === undefined
      ? {}
      : { signal: requestOptions.signal }),
    ...(timeoutMs === undefined ? {} : { timeoutMs }),
  };
}

export async function searchNews(
  transport: Transport,
  clientOptions: DdgClientOptions,
  query: string,
  options: NewsSearchOptions = {},
  requestOptions: RequestOptions = {},
): Promise<NewsSearchResults> {
  const normalizedQuery = normalizeQuery(query);
  const normalizedOptions = normalizeSearchOptions(
    options as SearchOptions,
  );
  const requestContext = transportOptions(clientOptions, requestOptions);
  const headers = { "user-agent": USER_AGENT };
  let vqd = normalizedOptions.vqd;

  if (vqd === undefined) {
    const bootstrapUrl = new URL("https://duckduckgo.com/");
    bootstrapUrl.searchParams.set("q", normalizedQuery);
    bootstrapUrl.searchParams.set("ia", "news");
    bootstrapUrl.searchParams.set("iar", "news");
    const bootstrap = await transport.request({
      ...requestContext,
      headers,
      maxResponseBytes: BOOTSTRAP_MAX_BYTES,
      url: bootstrapUrl,
    });
    assertSuccessfulResponse(bootstrap);
    vqd = extractVqd(bootstrap.body);
  }

  const newsUrl = new URL("https://duckduckgo.com/news.js");
  newsUrl.searchParams.set("q", normalizedQuery);
  newsUrl.searchParams.set("l", normalizedOptions.locale);
  newsUrl.searchParams.set("o", "json");
  newsUrl.searchParams.set("noamp", "1");
  newsUrl.searchParams.set("vqd", vqd);
  newsUrl.searchParams.set(
    "p",
    normalizedOptions.safeSearch === SafeSearchType.STRICT
      ? "1"
      : String(normalizedOptions.safeSearch),
  );
  newsUrl.searchParams.set("df", normalizedOptions.time);
  newsUrl.searchParams.set("s", String(normalizedOptions.offset));
  const response = await transport.request({
    ...requestContext,
    headers,
    maxResponseBytes: NEWS_MAX_BYTES,
    url: newsUrl,
  });
  assertSuccessfulResponse(response);
  const results = parseNewsResults(response.body, normalizedOptions.maxResults);

  return {
    noResults: results.length === 0,
    results,
    vqd,
  };
}
