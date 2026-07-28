import assert from "node:assert/strict";

const moduleNamespace = await import("ddg-kit");
const ddg = moduleNamespace.default ?? moduleNamespace;

assert.equal(typeof ddg.search, "function");
assert.equal(typeof ddg.searchNews, "function");
assert.equal(ddg.SafeSearchType.OFF, -2);
