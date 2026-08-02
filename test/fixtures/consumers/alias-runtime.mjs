import assert from "node:assert/strict";
import { createRequire } from "node:module";
import legacyDefault, {
  SafeSearchType,
  SearchTimeType,
  createDdgClient,
  search,
  searchNews,
} from "duck-duck-scrape";

assert.equal(SafeSearchType.MODERATE, -1);
assert.equal(SearchTimeType.WEEK, "w");
assert.equal(typeof createDdgClient, "function");
assert.equal(typeof search, "function");
assert.equal(typeof searchNews, "function");
assert.equal(typeof legacyDefault.search, "function");

const require = createRequire(import.meta.url);
const legacyCommonJs = require("duck-duck-scrape");
assert.equal(typeof legacyCommonJs.search, "function");
assert.equal(typeof legacyCommonJs.searchNews, "function");
