import { describe, expect, it } from "vitest";

import { createDdgClientWithTransport } from "../src/internal/client.js";
import {
  FixtureTransport,
  response,
} from "./helpers/fixture-transport.js";

describe("client policy", () => {
  it("shares one total deadline across representation requests", async () => {
    let now = 1_000;
    const observedTimeouts: number[] = [];
    const transport = new FixtureTransport([
      (request) => {
        observedTimeouts.push(request.timeoutMs ?? -1);
        now += 25;
        return response(`
          <script>var vqd="4-123456789012345678901234567890123456";</script>
          <script src="https://links.duckduckgo.com/d.js?q=fixture"></script>
        `);
      },
      (request) => {
        observedTimeouts.push(request.timeoutMs ?? -1);
        return response(`
          DDG.pageLayout.load('d',[
            {"t":"Fixture","a":"Description","i":"example.com","u":"https://example.com/"}
          ]);
        `);
      },
    ]);
    const client = createDdgClientWithTransport(
      transport,
      { timeoutMs: 100 },
      { now: () => now },
    );

    await client.search("fixture");

    expect(observedTimeouts).toEqual([100, 75]);
  });

  it("enters bounded client-local cooldown after a bot challenge", async () => {
    let now = 5_000;
    const transport = new FixtureTransport([
      response(`
        <script>var vqd="4-123456789012345678901234567890123456";</script>
        <script src="https://links.duckduckgo.com/d.js?q=fixture"></script>
      `),
      response("DDG.deep.anomalyDetectionBlock();"),
    ]);
    const client = createDdgClientWithTransport(
      transport,
      { challengeCooldownMs: 30_000 },
      { now: () => now },
    );

    await expect(client.search("fixture")).rejects.toMatchObject({
      code: "BOT_CHALLENGE",
      cooldownMs: 30_000,
    });
    await expect(client.search("fixture again")).rejects.toMatchObject({
      code: "BOT_CHALLENGE",
      cooldownMs: 30_000,
    });
    expect(transport.requests).toHaveLength(2);

    now += 30_001;
    await expect(client.search("fixture after cooldown")).rejects.toThrow(
      "No fixture remains",
    );
    expect(transport.requests).toHaveLength(3);
  });
});
