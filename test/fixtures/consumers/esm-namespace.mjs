import * as DDG from "ddg-kit";
import assert from "node:assert/strict";

assert.equal(DDG.SafeSearchType.MODERATE, -1);
assert.equal(typeof DDG.search, "function");
assert.equal(typeof DDG.searchNews, "function");
