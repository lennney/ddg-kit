import ddg, {
  SafeSearchType,
  createDdgClient,
  search,
  searchNews,
} from "ddg-kit";
import assert from "node:assert/strict";

assert.equal(Object.isFrozen(ddg), true);
assert.equal(ddg.SafeSearchType, SafeSearchType);
assert.equal(ddg.createDdgClient, createDdgClient);
assert.equal(ddg.search, search);
assert.equal(ddg.searchNews, searchNews);
