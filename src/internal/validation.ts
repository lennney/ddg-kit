import { DdgError } from "../errors.js";
import {
  SafeSearchType,
  SearchTimeType,
} from "../types.js";
import type { SearchOptions } from "../types.js";

export interface NormalizedSearchOptions {
  readonly safeSearch: SafeSearchType;
  readonly time: SearchTimeType | `${string}..${string}`;
  readonly locale: string;
  readonly region: string;
  readonly marketRegion: string;
  readonly offset: number;
  readonly vqd?: string;
  readonly maxResults: number;
}

export function normalizeQuery(query: string): string {
  const normalized = query.trim();

  if (normalized.length === 0 || normalized.length > 499) {
    throw new DdgError(
      "INVALID_INPUT",
      "Query must contain between 1 and 499 characters after trimming.",
      { retryable: false },
    );
  }

  return normalized;
}

function invalidOption(message: string): never {
  throw new DdgError("INVALID_INPUT", message, { retryable: false });
}

function nonEmptyString(
  value: string | undefined,
  fallback: string,
  name: string,
): string {
  const normalized = value ?? fallback;

  if (normalized.trim().length === 0) {
    return invalidOption(`${name} must be a non-empty string.`);
  }

  return normalized;
}

function normalizeSafeSearch(
  value: SearchOptions["safeSearch"],
): SafeSearchType {
  if (value === "moderate") {
    return SafeSearchType.MODERATE;
  }

  if (value === undefined) {
    return SafeSearchType.OFF;
  }

  if (value === "strict") {
    return SafeSearchType.STRICT;
  }

  if (value === "off") {
    return SafeSearchType.OFF;
  }

  if (
    value === SafeSearchType.STRICT ||
    value === SafeSearchType.MODERATE ||
    value === SafeSearchType.OFF
  ) {
    return value;
  }

  return invalidOption("safeSearch is invalid.");
}

function normalizeTime(
  value: SearchOptions["time"],
): NormalizedSearchOptions["time"] {
  if (value === undefined) {
    return SearchTimeType.ALL;
  }

  if (
    Object.values(SearchTimeType).includes(value as SearchTimeType) ||
    /^\d{4}-\d{2}-\d{2}\.\.\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return value;
  }

  return invalidOption("time is invalid.");
}

export function normalizeSearchOptions(
  options: SearchOptions,
): NormalizedSearchOptions {
  const offset = options.offset ?? 0;
  const maxResults = options.maxResults ?? 10;

  if (!Number.isInteger(offset) || offset < 0) {
    return invalidOption("offset must be a non-negative integer.");
  }

  if (!Number.isInteger(maxResults) || maxResults <= 0) {
    return invalidOption("maxResults must be a positive integer.");
  }

  if (
    options.vqd !== undefined &&
    !/^\d+-\d+(?:-\d+)?$/.test(options.vqd)
  ) {
    return invalidOption("vqd is invalid.");
  }

  return {
    locale: nonEmptyString(options.locale, "en-us", "locale"),
    marketRegion: nonEmptyString(
      options.marketRegion,
      "en-US",
      "marketRegion",
    ),
    maxResults,
    offset,
    region: nonEmptyString(options.region, "wt-wt", "region"),
    safeSearch: normalizeSafeSearch(options.safeSearch),
    time: normalizeTime(options.time),
    ...(options.vqd === undefined ? {} : { vqd: options.vqd }),
  };
}
