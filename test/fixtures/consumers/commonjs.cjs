const assert = require("node:assert/strict");
const DDG = require("ddg-kit");

assert.equal(typeof DDG.search, "function");
assert.equal(typeof DDG.searchNews, "function");
assert.equal(DDG.SafeSearchType.STRICT, 0);
assert.equal(DDG.SearchTimeType.MONTH, "m");
assert.equal(typeof DDG.default, "object");
