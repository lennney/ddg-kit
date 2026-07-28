import {
  DdgError,
  SafeSearchType,
  SearchTimeType,
  createDdgClient,
  search,
  searchNews,
} from "ddg-kit";
import assert from "node:assert/strict";

assert.equal(SafeSearchType.STRICT, 0);
assert.equal(SafeSearchType.MODERATE, -1);
assert.equal(SafeSearchType.OFF, -2);
assert.equal(SearchTimeType.WEEK, "w");
assert.equal(typeof DdgError, "function");
assert.equal(typeof createDdgClient, "function");
assert.equal(typeof search, "function");
assert.equal(typeof searchNews, "function");
