import { readFile } from "node:fs/promises";

const EXIT = Object.freeze({
  PASS: 0,
  NOT_RUN: 2,
  INCONCLUSIVE: 3,
  BLOCKED: 4,
});

const HELP = `Usage:
  DDG_LIVE_CONFIRM=1 npm run live:e2e -- --query <web-query> [options]

Options:
  --query <text>          Web query. Required unless DDG_LIVE_QUERY is set.
  --news-query <text>     News query. Defaults to the Web query.
  --max-results <n>       Maximum results per surface. Default: 3.
  --timeout-ms <n>        Per-surface timeout. Default: 30000.
  --help                  Show this help.

Environment:
  DDG_LIVE_CONFIRM=1      Explicitly allow outbound DuckDuckGo requests.
  DDG_LIVE_CANDIDATE      Candidate label recorded in the JSON report.
  DDG_LIVE_COMMIT         Downstream or package commit recorded in the report.
  DDG_LIVE_PROXY           Optional proxy. Its value is never printed.
`;

function usageError(message) {
  throw new Error(`${message}\n\n${HELP}`);
}

function parseArgs(argv) {
  const values = {
    query: process.env.DDG_LIVE_QUERY,
    newsQuery: process.env.DDG_LIVE_NEWS_QUERY,
    maxResults: 3,
    timeoutMs: 30_000,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === "--help") {
      return { help: true };
    }

    const next = argv[index + 1];
    if (argument === "--query" && next) {
      values.query = next;
      index += 1;
    } else if (argument === "--news-query" && next) {
      values.newsQuery = next;
      index += 1;
    } else if (argument === "--max-results" && next) {
      values.maxResults = Number(next);
      index += 1;
    } else if (argument === "--timeout-ms" && next) {
      values.timeoutMs = Number(next);
      index += 1;
    } else {
      usageError(`Unknown or incomplete argument: ${argument}`);
    }
  }

  if (!values.query?.trim()) {
    usageError("A Web query is required.");
  }
  values.newsQuery ??= values.query;

  if (!Number.isInteger(values.maxResults) || values.maxResults < 1 || values.maxResults > 20) {
    usageError("--max-results must be an integer from 1 to 20.");
  }
  if (!Number.isInteger(values.timeoutMs) || values.timeoutMs < 1_000 || values.timeoutMs > 120_000) {
    usageError("--timeout-ms must be an integer from 1000 to 120000.");
  }

  return values;
}

function safeHost(value) {
  try {
    return new URL(value).hostname;
  } catch {
    return null;
  }
}

function summarizeResults(surface, payload) {
  const results = Array.isArray(payload?.results) ? payload.results : [];
  if (payload?.noResults === true || results.length === 0) {
    return {
      status: "LIVE_INCONCLUSIVE",
      reason: "EMPTY_RESULTS",
      resultCount: results.length,
    };
  }

  const mapped = results.every((result) => {
    const hasCommonFields = typeof result?.title === "string" && safeHost(result?.url) !== null;
    if (surface === "web") {
      return hasCommonFields && typeof result.description === "string";
    }
    return hasCommonFields && typeof result.excerpt === "string";
  });

  if (!mapped) {
    return {
      status: "LIVE_INCONCLUSIVE",
      reason: "RESULT_MAPPING",
      resultCount: results.length,
    };
  }

  return {
    status: "LIVE_PASS",
    resultCount: results.length,
    sample: results.slice(0, 3).map((result) => ({
      host: safeHost(result.url),
      titleLength: result.title.length,
      textLength: (surface === "web" ? result.description : result.excerpt).length,
    })),
  };
}

function classifyError(error) {
  const code = typeof error?.code === "string" ? error.code : "UNKNOWN";
  const blockedCodes = new Set(["BOT_CHALLENGE", "RATE_LIMITED"]);
  return {
    status: blockedCodes.has(code) ? "LIVE_BLOCKED" : "LIVE_INCONCLUSIVE",
    error: {
      name: error?.name ?? "Error",
      code,
      retryable: error?.retryable === true,
      cooldownMs: typeof error?.cooldownMs === "number" ? error.cooldownMs : undefined,
      httpStatus: typeof error?.status === "number" ? error.status : undefined,
    },
  };
}

function exitCodeFor(report) {
  const statuses = report.surfaces.map((surface) => surface.status);
  if (statuses.includes("LIVE_BLOCKED")) return EXIT.BLOCKED;
  if (statuses.includes("LIVE_INCONCLUSIVE")) return EXIT.INCONCLUSIVE;
  return EXIT.PASS;
}

async function readPackageVersion() {
  const packageUrl = new URL("../package.json", import.meta.url);
  const packageJson = JSON.parse(await readFile(packageUrl, "utf8"));
  return packageJson.version;
}

async function runSurface({ clientFactory, surface, query, maxResults }) {
  const startedAt = Date.now();
  try {
    const client = clientFactory();
    const payload =
      surface === "web"
        ? await client.search(query, { maxResults })
        : await client.searchNews(query, { maxResults });
    return {
      surface,
      query,
      durationMs: Date.now() - startedAt,
      ...summarizeResults(surface, payload),
    };
  } catch (error) {
    return {
      surface,
      query,
      durationMs: Date.now() - startedAt,
      ...classifyError(error),
    };
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    process.stdout.write(HELP);
    return EXIT.PASS;
  }

  if (process.env.DDG_LIVE_CONFIRM !== "1") {
    console.log(
      JSON.stringify(
        {
          schemaVersion: "ddg-kit.live-e2e.v1",
          status: "LIVE_NOT_RUN",
          reason: "EXPLICIT_CONFIRMATION_REQUIRED",
          hint: "Set DDG_LIVE_CONFIRM=1 only when an outbound provider request is intended.",
        },
        null,
        2,
      ),
    );
    return EXIT.NOT_RUN;
  }

  const { createDdgClient } = await import("../dist/index.js");
  const version = await readPackageVersion();
  const proxy = process.env.DDG_LIVE_PROXY;
  const clientFactory = () =>
    createDdgClient({
      timeoutMs: args.timeoutMs,
      ...(proxy ? { proxy } : {}),
    });

  const surfaces = [
    await runSurface({
      clientFactory,
      surface: "web",
      query: args.query,
      maxResults: args.maxResults,
    }),
    await runSurface({
      clientFactory,
      surface: "news",
      query: args.newsQuery,
      maxResults: args.maxResults,
    }),
  ];

  const report = {
    schemaVersion: "ddg-kit.live-e2e.v1",
    status: surfaces.some((surface) => surface.status === "LIVE_BLOCKED")
      ? "LIVE_BLOCKED"
      : surfaces.some((surface) => surface.status === "LIVE_INCONCLUSIVE")
        ? "LIVE_INCONCLUSIVE"
        : "LIVE_PASS",
    timestamp: new Date().toISOString(),
    packageVersion: version,
    candidate: process.env.DDG_LIVE_CANDIDATE ?? "local-package",
    commit: process.env.DDG_LIVE_COMMIT ?? "unknown",
    node: process.version,
    platform: `${process.platform}-${process.arch}`,
    proxyConfigured: Boolean(proxy),
    surfaces,
  };

  console.log(JSON.stringify(report, null, 2));
  return exitCodeFor(report);
}

try {
  process.exitCode = await main();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = EXIT.INCONCLUSIVE;
}
