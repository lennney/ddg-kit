import { describe, expect, it } from "vitest";

import { SearchTimeType } from "../src/index.js";
import { createDdgClientWithTransport } from "../src/internal/client.js";
import {
  FixtureTransport,
  response,
} from "./helpers/fixture-transport.js";

describe("Web search", () => {
  it("returns parsed results from the bootstrap-signed Web preload", async () => {
    const transport = new FixtureTransport([
      response(`
        <script>
          var vqd="4-123456789012345678901234567890123456";
        </script>
        <script src="https://links.duckduckgo.com/d.js?q=fixture&amp;vqd=4-123456789012345678901234567890123456"></script>
      `),
      response(`
        DDG.pageLayout.load('d',[
          {
            "t":"Fixture result",
            "a":"Description &amp; details",
            "i":"example.com",
            "u":"https://example.com/",
            "b":"!example\\tExample\\texample.com"
          }
        ]);
      `, { url: "https://links.duckduckgo.com/d.js" }),
    ]);
    const client = createDdgClientWithTransport(transport);

    const results = await client.search("fixture");

    expect(results).toEqual({
      noResults: false,
      results: [
        {
          bang: {
            domain: "example.com",
            prefix: "!example",
            title: "Example",
          },
          description: "Description & details",
          hostname: "example.com",
          icon:
            "https://external-content.duckduckgo.com/ip3/example.com.ico",
          rawDescription: "Description &amp; details",
          title: "Fixture result",
          url: "https://example.com/",
        },
      ],
      vqd: "4-123456789012345678901234567890123456",
    });
    expect(transport.requests).toHaveLength(2);
    expect(transport.requests[1]?.url).toEqual(
      new URL(
        "https://links.duckduckgo.com/d.js?q=fixture&vqd=4-123456789012345678901234567890123456",
      ),
    );
    expect(transport.requests[0]?.headers?.["user-agent"]).toBe(
      transport.requests[1]?.headers?.["user-agent"],
    );
  });

  it("rejects an invalid query before sending a request", async () => {
    const transport = new FixtureTransport([]);
    const client = createDdgClientWithTransport(transport);

    await expect(client.search("   ")).rejects.toMatchObject({
      code: "INVALID_INPUT",
      retryable: false,
    });
    expect(transport.requests).toHaveLength(0);
  });

  it("stops immediately when the Web preload reports a bot challenge", async () => {
    const transport = new FixtureTransport([
      response(`
        <script>var vqd="4-123456789012345678901234567890123456";</script>
        <script src="https://links.duckduckgo.com/d.js?q=fixture"></script>
      `),
      response("DDG.deep.anomalyDetectionBlock();"),
    ]);
    const client = createDdgClientWithTransport(transport);

    await expect(client.search("fixture")).rejects.toMatchObject({
      code: "BOT_CHALLENGE",
      retryable: true,
    });
    expect(transport.requests).toHaveLength(2);
  });

  it("falls back to the HTML representation when Web returns no results", async () => {
    const transport = new FixtureTransport([
      response(`
        <script>var vqd="4-123456789012345678901234567890123456";</script>
        <script src="https://links.duckduckgo.com/d.js?q=fixture"></script>
      `),
      response(`DDG.pageLayout.load('d',[{"t":"EOF"}]);`),
      response(`
        <article class="result">
          <h2 class="result__title">
            <a class="result__a" href="https://example.com/from-html">
              HTML fixture
            </a>
          </h2>
          <a class="result__snippet">HTML &amp; description</a>
          <a class="result__url">example.com/from-html</a>
        </article>
      `, { url: "https://html.duckduckgo.com/html/" }),
    ]);
    const client = createDdgClientWithTransport(transport);

    const results = await client.search("fixture");

    expect(results.results).toEqual([
      {
        description: "HTML & description",
        hostname: "example.com",
        icon:
          "https://external-content.duckduckgo.com/ip3/example.com.ico",
        rawDescription: "HTML &amp; description",
        title: "HTML fixture",
        url: "https://example.com/from-html",
      },
    ]);
    expect(results.noResults).toBe(false);
    expect(results.vqd).toBe("4-123456789012345678901234567890123456");
    expect(transport.requests[2]).toMatchObject({
      body: expect.stringContaining("q=fixture"),
      method: "POST",
      url: new URL("https://html.duckduckgo.com/html/"),
    });
  });

  it("tries Lite once only when the HTML representation returns 202", async () => {
    const transport = new FixtureTransport([
      response(`
        <script>var vqd="4-123456789012345678901234567890123456";</script>
        <script src="https://links.duckduckgo.com/d.js?q=fixture"></script>
      `),
      response(`DDG.pageLayout.load('d',[{"t":"EOF"}]);`),
      response("HTML challenge", {
        status: 202,
        url: "https://html.duckduckgo.com/html/",
      }),
      response(`
        <table>
          <tr>
            <td><a class="result-link" href="https://example.org/lite">Lite fixture</a></td>
          </tr>
          <tr>
            <td class="result-snippet">Lite &amp; description</td>
          </tr>
        </table>
      `, { url: "https://lite.duckduckgo.com/lite/" }),
    ]);
    const client = createDdgClientWithTransport(transport);

    const results = await client.search("fixture");

    expect(results.results).toEqual([
      {
        description: "Lite & description",
        hostname: "example.org",
        icon:
          "https://external-content.duckduckgo.com/ip3/example.org.ico",
        rawDescription: "Lite &amp; description",
        title: "Lite fixture",
        url: "https://example.org/lite",
      },
    ]);
    expect(transport.requests).toHaveLength(4);
    expect(transport.requests[3]?.url).toEqual(
      new URL("https://lite.duckduckgo.com/lite/"),
    );
  });

  it("rejects a Lite bot challenge instead of returning empty results", async () => {
    const transport = new FixtureTransport([
      response(`
        <script>var vqd="4-123456789012345678901234567890123456";</script>
        <script src="https://links.duckduckgo.com/d.js?q=fixture"></script>
      `),
      response(`DDG.pageLayout.load('d',[{"t":"EOF"}]);`, {
        status: 202,
      }),
      response("HTML challenge", {
        status: 202,
        url: "https://html.duckduckgo.com/html/",
      }),
      response(`
        <form id="anomaly-modal">
          Unfortunately, bots use DuckDuckGo too.
        </form>
      `, {
        status: 202,
        url: "https://lite.duckduckgo.com/lite/",
      }),
    ]);
    const client = createDdgClientWithTransport(transport);

    await expect(client.search("fixture")).rejects.toMatchObject({
      code: "BOT_CHALLENGE",
    });
    expect(transport.requests).toHaveLength(4);
  });

  it("validates, maps, and enforces Web search options", async () => {
    const transport = new FixtureTransport([
      response(`
        <script>var vqd="4-123456789012345678901234567890123456";</script>
        <script src="https://links.duckduckgo.com/d.js?q=fixture"></script>
      `),
      response(`
        DDG.pageLayout.load('d',[
          {"t":"First","a":"One","i":"one.example","u":"https://one.example/"},
          {"t":"Second","a":"Two","i":"two.example","u":"https://two.example/"}
        ]);
      `),
    ]);
    const client = createDdgClientWithTransport(transport);

    const results = await client.search(" fixture ", {
      locale: "de-DE",
      marketRegion: "de-DE",
      maxResults: 1,
      offset: 2,
      region: "de-de",
      safeSearch: "strict",
      time: SearchTimeType.WEEK,
    });

    expect(results.results.map((result) => result.title)).toEqual(["First"]);
    expect(transport.requests[0]?.url.searchParams.get("q")).toBe("fixture");
    expect(transport.requests[0]?.url.searchParams.get("kl")).toBe("de-de");
    expect(transport.requests[0]?.url.searchParams.get("kp")).toBe("0");
    expect(transport.requests[0]?.url.searchParams.get("df")).toBe("w");
    expect(transport.requests[0]?.url.searchParams.get("s")).toBe("2");
    expect(transport.requests[0]?.url.searchParams.get("l")).toBe("de-DE");
    expect(transport.requests[0]?.url.searchParams.get("bing_market")).toBe(
      "de-DE",
    );
  });

  it("falls back to HTML after a non-challenge Web parse failure", async () => {
    const transport = new FixtureTransport([
      response(`
        <script>var vqd="4-123456789012345678901234567890123456";</script>
        <script src="https://links.duckduckgo.com/d.js?q=fixture"></script>
      `),
      response("malformed Web payload"),
      response(`
        <article class="result">
          <h2><a class="result__a" href="https://example.net/fallback">Fallback result</a></h2>
          <span class="result__snippet">Recovered</span>
        </article>
      `),
    ]);
    const client = createDdgClientWithTransport(transport);

    const results = await client.search("fixture");

    expect(results.results[0]?.url).toBe("https://example.net/fallback");
    expect(transport.requests).toHaveLength(3);
  });

  it("rejects an untrusted preload URL without requesting it", async () => {
    const transport = new FixtureTransport([
      response(`
        <script>var vqd="4-123456789012345678901234567890123456";</script>
        <script src="https://untrusted.example/d.js?q=fixture"></script>
      `),
    ]);
    const client = createDdgClientWithTransport(transport);

    await expect(client.search("fixture")).rejects.toMatchObject({
      code: "PARSE_ERROR",
      retryable: false,
    });
    expect(transport.requests).toHaveLength(1);
  });

  it("does not ignore or representation-fallback a caller-provided Web VQD", async () => {
    const providedVqd = "4-123456789012345678901234567890123456";
    const transport = new FixtureTransport([
      response(`
        <script>var vqd="${providedVqd}";</script>
        <script src="https://links.duckduckgo.com/d.js?q=fixture"></script>
      `),
      response(`DDG.pageLayout.load('d',[{"t":"EOF"}]);`),
    ]);
    const client = createDdgClientWithTransport(transport);

    await expect(
      client.search("fixture", { vqd: providedVqd }),
    ).rejects.toMatchObject({
      code: "UNSUPPORTED_OPTION",
      retryable: false,
    });
    expect(transport.requests).toHaveLength(2);
  });
});
