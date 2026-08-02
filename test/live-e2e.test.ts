import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const repositoryRoot = fileURLToPath(new URL("..", import.meta.url));
const runner = fileURLToPath(new URL("../scripts/live-e2e.mjs", import.meta.url));

function offlineEnvironment() {
  const environment = { ...process.env };
  delete environment.DDG_LIVE_CONFIRM;
  delete environment.DDG_LIVE_QUERY;
  delete environment.DDG_LIVE_NEWS_QUERY;
  return environment;
}

describe("live E2E safety boundary", () => {
  it("shows help without importing the built client", () => {
    const output = execFileSync(process.execPath, [runner, "--help"], {
      cwd: repositoryRoot,
      encoding: "utf8",
      env: offlineEnvironment(),
    });

    expect(output).toContain("DDG_LIVE_CONFIRM=1");
  });

  it("does not run without explicit confirmation", () => {
    let error: unknown;
    try {
      execFileSync(process.execPath, [runner, "--query", "offline"], {
        cwd: repositoryRoot,
        encoding: "utf8",
        env: offlineEnvironment(),
      });
    } catch (caught) {
      error = caught;
    }

    expect(error).toMatchObject({ status: 2 });
    expect(JSON.parse(String((error as { stdout: string }).stdout))).toMatchObject({
      status: "LIVE_NOT_RUN",
      reason: "EXPLICIT_CONFIRMATION_REQUIRED",
    });
  });
});
