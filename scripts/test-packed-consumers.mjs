import { cp, mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const repositoryRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const fixtureRoot = join(repositoryRoot, "test", "fixtures", "consumers");
const temporaryRoot = await mkdtemp(join(tmpdir(), "ddg-kit-consumers-"));
const consumerRoot = join(temporaryRoot, "consumer");
const npmCli = process.env.npm_execpath;
const nodeVersions = process.argv.slice(2);

if (npmCli === undefined) {
  throw new Error("npm_execpath is required to run packed-consumer tests");
}

function runNode(args, cwd) {
  execFileSync(process.execPath, args, {
    cwd,
    stdio: "inherit",
  });
}

function runNpm(args, cwd) {
  return execFileSync(process.execPath, [npmCli, ...args], {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  });
}

try {
  const packOutput = runNpm(
    [
      "pack",
      repositoryRoot,
      "--json",
      "--pack-destination",
      temporaryRoot,
    ],
    repositoryRoot,
  );
  const packResult = JSON.parse(packOutput);
  const filename = packResult[0]?.filename;

  if (typeof filename !== "string") {
    throw new Error("npm pack did not return a tarball filename");
  }

  await mkdir(consumerRoot, { recursive: true });
  await writeFile(
    join(consumerRoot, "package.json"),
    `${JSON.stringify(
      {
        name: "ddg-kit-packed-consumer",
        private: true,
        type: "module",
      },
      null,
      2,
    )}\n`,
    "utf8",
  );
  await cp(fixtureRoot, consumerRoot, { recursive: true });

  runNpm(
    [
      "install",
      "--ignore-scripts",
      "--no-audit",
      "--no-fund",
      join(temporaryRoot, filename),
    ],
    consumerRoot,
  );

  for (const fixture of ["runtime-suite.mjs"]) {
    if (nodeVersions.length === 0) {
      runNode([fixture], consumerRoot);
      continue;
    }

    for (const version of nodeVersions) {
      runNpm(
        [
          "exec",
          "--yes",
          `--package=node@${version}`,
          "--",
          "node",
          fixture,
        ],
        consumerRoot,
      );
    }
  }

  runNode(
    [
      join(repositoryRoot, "node_modules", "typescript", "bin", "tsc"),
      "--noEmit",
      "--strict",
      "--target",
      "ES2022",
      "--module",
      "NodeNext",
      "--moduleResolution",
      "NodeNext",
      "types.ts",
    ],
    consumerRoot,
  );
} finally {
  await rm(temporaryRoot, { force: true, recursive: true });
}
