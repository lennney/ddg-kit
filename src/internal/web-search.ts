import { load } from "cheerio";

import { DdgError } from "../errors.js";
import type {
  DdgClientOptions,
  RequestOptions,
  SearchOptions,
  SearchResult,
  SearchResults,
} from "../types.js";
import type {
  Transport,
  TransportResponse,
} from "./transport.js";
import {
  normalizeQuery,
  normalizeSearchOptions,
} from "./validation.js";
import type { NormalizedSearchOptions } from "./validation.js";

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) " +
  "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const VQD_PATTERN = /\bvqd\s*=\s*["'](\d+-\d+(?:-\d+)?)["']/;
const BOOTSTRAP_MAX_BYTES = 2 * 1_024 * 1_024;
const WEB_MAX_BYTES = 8 * 1_024 * 1_024;

interface RawWebResult {
  readonly t?: unknown;
  readonly a?: unknown;
  readonly i?: unknown;
  readonly u?: unknown;
  readonly b?: unknown;
  readonly n?: unknown;
}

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
      "Provider bootstrap did not contain a valid VQD token.",
      { retryable: true },
    );
  }

  return vqd;
}

function extractPreloadUrl(body: string): URL {
  const $ = load(body);
  const source = $("script[src]")
    .toArray()
    .map((element) => $(element).attr("src"))
    .find((value) => value?.includes("/d.js") === true);

  if (source === undefined) {
    throw new DdgError(
      "PARSE_ERROR",
      "Provider bootstrap did not contain a Web preload URL.",
      { retryable: true },
    );
  }

  const url = new URL(source, "https://links.duckduckgo.com/");

  if (
    url.protocol !== "https:" ||
    url.hostname !== "links.duckduckgo.com" ||
    url.pathname !== "/d.js" ||
    url.username !== "" ||
    url.password !== ""
  ) {
    throw new DdgError(
      "PARSE_ERROR",
      "Provider bootstrap contained an invalid Web preload URL.",
      { retryable: false },
    );
  }

  return url;
}

function extractJsonArray(body: string): unknown[] {
  const marker = /DDG\.pageLayout\.load\(\s*["']d["']\s*,/g.exec(body);

  if (marker === null) {
    throw new DdgError(
      "PARSE_ERROR",
      "Provider Web response did not contain the result payload.",
      { retryable: true },
    );
  }

  const start = body.indexOf("[", marker.index + marker[0].length);

  if (start < 0) {
    throw new DdgError(
      "PARSE_ERROR",
      "Provider Web response contained a malformed result payload.",
      { retryable: true },
    );
  }

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let index = start; index < body.length; index += 1) {
    const character = body[index];

    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (character === "\\") {
        escaped = true;
      } else if (character === '"') {
        inString = false;
      }

      continue;
    }

    if (character === '"') {
      inString = true;
    } else if (character === "[") {
      depth += 1;
    } else if (character === "]") {
      depth -= 1;

      if (depth === 0) {
        try {
          const parsed: unknown = JSON.parse(body.slice(start, index + 1));

          if (!Array.isArray(parsed)) {
            throw new Error("Payload is not an array");
          }

          return parsed;
        } catch {
          throw new DdgError(
            "PARSE_ERROR",
            "Provider Web response contained invalid JSON.",
            { retryable: true },
          );
        }
      }
    }
  }

  throw new DdgError(
    "PARSE_ERROR",
    "Provider Web response contained an incomplete result payload.",
    { retryable: true },
  );
}

function parseBang(value: unknown): SearchResult["bang"] {
  if (typeof value !== "string") {
    return undefined;
  }

  const [prefix, title, domain] = value.split("\t");

  if (prefix === undefined || title === undefined || domain === undefined) {
    return undefined;
  }

  return { domain, prefix, title };
}

function assertNoBotChallenge(body: string): void {
  if (
    body.includes("bot_challenge") ||
    body.includes("anomalyDetectionBlock") ||
    /id=["']anomaly-modal["']/i.test(body) ||
    /Unfortunately,\s+bots\s+use\s+DuckDuckGo\s+too/i.test(body)
  ) {
    throw new DdgError(
      "BOT_CHALLENGE",
      "Provider returned a bot challenge.",
      { retryable: true },
    );
  }
}

function parseWebResults(body: string): SearchResult[] {
  assertNoBotChallenge(body);

  const payload = extractJsonArray(body);
  const results: SearchResult[] = [];

  for (const candidate of payload) {
    if (
      typeof candidate !== "object" ||
      candidate === null ||
      "n" in candidate
    ) {
      continue;
    }

    const raw = candidate as RawWebResult;

    if (
      typeof raw.t !== "string" ||
      typeof raw.a !== "string" ||
      typeof raw.i !== "string" ||
      typeof raw.u !== "string"
    ) {
      continue;
    }

    const bang = parseBang(raw.b);
    results.push({
      ...(bang === undefined ? {} : { bang }),
      description: decodeHtml(raw.a),
      hostname: raw.i,
      icon: `https://external-content.duckduckgo.com/ip3/${raw.i}.ico`,
      rawDescription: raw.a,
      title: decodeHtml(raw.t),
      url: raw.u,
    });
  }

  return results;
}

function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function resolveResultUrl(href: string): URL | undefined {
  try {
    const url = new URL(href, "https://html.duckduckgo.com/");

    if (
      url.hostname.endsWith("duckduckgo.com") &&
      url.pathname === "/l/"
    ) {
      const destination = url.searchParams.get("uddg");

      if (destination !== null) {
        return new URL(destination);
      }
    }

    return url.protocol === "http:" || url.protocol === "https:"
      ? url
      : undefined;
  } catch {
    return undefined;
  }
}

function parseHtmlResults(body: string): SearchResult[] {
  assertNoBotChallenge(body);
  const $ = load(body);
  const results: SearchResult[] = [];

  $(".result").each((_index, element) => {
    const result = $(element);
    const titleLink = result.find(".result__a").first();
    const snippet = result.find(".result__snippet").first();
    const href = titleLink.attr("href");

    if (href === undefined) {
      return;
    }

    const url = resolveResultUrl(href);

    if (url === undefined) {
      return;
    }

    const rawDescription = normalizeWhitespace(snippet.html() ?? "");
    results.push({
      description: normalizeWhitespace(snippet.text()),
      hostname: url.hostname,
      icon:
        `https://external-content.duckduckgo.com/ip3/${url.hostname}.ico`,
      rawDescription,
      title: normalizeWhitespace(titleLink.text()),
      url: url.toString(),
    });
  });

  return results;
}

function parseLiteResults(body: string): SearchResult[] {
  assertNoBotChallenge(body);
  const $ = load(body);
  const snippets = $(".result-snippet").toArray();
  const results: SearchResult[] = [];

  $(".result-link").each((index, element) => {
    const link = $(element);
    const href = link.attr("href");

    if (href === undefined) {
      return;
    }

    const url = resolveResultUrl(href);

    if (url === undefined) {
      return;
    }

    const snippet =
      snippets[index] === undefined ? undefined : $(snippets[index]);
    const rawDescription = normalizeWhitespace(snippet?.html() ?? "");

    results.push({
      description: normalizeWhitespace(snippet?.text() ?? ""),
      hostname: url.hostname,
      icon:
        `https://external-content.duckduckgo.com/ip3/${url.hostname}.ico`,
      rawDescription,
      title: normalizeWhitespace(link.text()),
      url: url.toString(),
    });
  });

  return results;
}

async function searchFallbackRepresentation(
  transport: Transport,
  requestContext: Pick<
    Parameters<Transport["request"]>[0],
    "proxy" | "signal" | "timeoutMs"
  >,
  headers: Readonly<Record<string, string>>,
  query: string,
  options: NormalizedSearchOptions,
  representation: "html" | "lite",
): Promise<TransportResponse> {
  const form = new URLSearchParams({
    df: options.time,
    kl: options.region,
    kp: String(options.safeSearch),
    q: query,
    s: String(options.offset),
  });
  const url =
    representation === "html"
      ? new URL("https://html.duckduckgo.com/html/")
      : new URL("https://lite.duckduckgo.com/lite/");

  return transport.request({
    ...requestContext,
    body: form.toString(),
    headers: {
      ...headers,
      "content-type": "application/x-www-form-urlencoded",
    },
    maxResponseBytes: WEB_MAX_BYTES,
    method: "POST",
    url,
  });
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

function canFallbackFromWeb(error: unknown): boolean {
  return (
    error instanceof DdgError &&
    (error.code === "UPSTREAM_5XX" ||
      error.code === "UNKNOWN" ||
      (error.code === "PARSE_ERROR" && error.retryable))
  );
}

export async function searchWeb(
  transport: Transport,
  clientOptions: DdgClientOptions,
  query: string,
  _options: SearchOptions = {},
  requestOptions: RequestOptions = {},
): Promise<SearchResults> {
  const normalizedQuery = normalizeQuery(query);
  const normalizedOptions = normalizeSearchOptions(_options);
  const requestContext = transportOptions(clientOptions, requestOptions);
  const headers = { "user-agent": USER_AGENT };
  const bootstrapUrl = new URL("https://duckduckgo.com/");
  bootstrapUrl.searchParams.set("q", normalizedQuery);
  bootstrapUrl.searchParams.set("ia", "web");
  bootstrapUrl.searchParams.set("kl", normalizedOptions.region);
  bootstrapUrl.searchParams.set("kp", String(normalizedOptions.safeSearch));
  bootstrapUrl.searchParams.set("df", normalizedOptions.time);
  bootstrapUrl.searchParams.set("s", String(normalizedOptions.offset));
  bootstrapUrl.searchParams.set("l", normalizedOptions.locale);
  bootstrapUrl.searchParams.set(
    "bing_market",
    normalizedOptions.marketRegion,
  );

  const bootstrap = await transport.request({
    ...requestContext,
    headers,
    maxResponseBytes: BOOTSTRAP_MAX_BYTES,
    url: bootstrapUrl,
  });
  assertSuccessfulResponse(bootstrap);

  const vqd = extractVqd(bootstrap.body);

  if (
    normalizedOptions.vqd !== undefined &&
    normalizedOptions.vqd !== vqd
  ) {
    throw new DdgError(
      "UNSUPPORTED_OPTION",
      "The caller-provided Web VQD does not match the signed preload token.",
      { retryable: false },
    );
  }

  const preloadUrl = extractPreloadUrl(bootstrap.body);
  let results: SearchResult[] = [];

  try {
    const preload = await transport.request({
      ...requestContext,
      headers,
      maxResponseBytes: WEB_MAX_BYTES,
      url: preloadUrl,
    });
    assertSuccessfulResponse(preload);
    results = parseWebResults(preload.body).slice(
      0,
      normalizedOptions.maxResults,
    );
  } catch (error) {
    if (
      normalizedOptions.vqd !== undefined ||
      !canFallbackFromWeb(error)
    ) {
      throw error;
    }
  }

  if (results.length === 0) {
    if (normalizedOptions.vqd !== undefined) {
      throw new DdgError(
        "UNSUPPORTED_OPTION",
        "Web VQD cannot be preserved by the HTML fallback representation.",
        { retryable: false },
      );
    }

    const html = await searchFallbackRepresentation(
      transport,
      requestContext,
      headers,
      normalizedQuery,
      normalizedOptions,
      "html",
    );
    assertSuccessfulResponse(html);
    let fallbackResults: SearchResult[];

    if (html.status === 202) {
      const lite = await searchFallbackRepresentation(
        transport,
        requestContext,
        headers,
        normalizedQuery,
        normalizedOptions,
        "lite",
      );
      assertSuccessfulResponse(lite);
      fallbackResults = parseLiteResults(lite.body);
    } else {
      fallbackResults = parseHtmlResults(html.body);
    }
    fallbackResults = fallbackResults.slice(0, normalizedOptions.maxResults);

    return {
      noResults: fallbackResults.length === 0,
      results: fallbackResults,
      vqd,
    };
  }

  return {
    noResults: results.length === 0,
    results,
    vqd,
  };
}
