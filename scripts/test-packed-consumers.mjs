import { createHash } from "node:crypto";
import { spawn, execFileSync } from "node:child_process";
import { cp, mkdtemp, mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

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

function runNpmAsync(args, cwd) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [npmCli, ...args], {
      cwd,
      stdio: "inherit",
    });
    child.once("error", reject);
    child.once("exit", (code, signal) => {
      if (code === 0) {
        resolve();
        return;
      }
      reject(new Error(`npm exited with code ${code ?? "null"} and signal ${signal ?? "none"}`));
    });
  });
}

async function startPackedRegistry(tarballPath) {
  const packageJson = JSON.parse(await readFile(join(repositoryRoot, "package.json"), "utf8"));
  const tarball = await readFile(tarballPath);
  const shasum = createHash("sha1").update(tarball).digest("hex");
  const integrity = `sha512-${createHash("sha512").update(tarball).digest("base64")}`;
  const server = createServer((request, response) => {
    const pathname = decodeURIComponent(new URL(request.url ?? "/", "http://127.0.0.1").pathname);
    if (request.method === "GET" && pathname === "/ddg-kit") {
      const address = server.address();
      if (address === null || typeof address === "string") {
        response.writeHead(500).end();
        return;
      }
      const tarballUrl = `http://127.0.0.1:${address.port}/ddg-kit/-/ddg-kit-${packageJson.version}.tgz`;
      const metadata = {
        name: packageJson.name,
        "dist-tags": { latest: packageJson.version },
        versions: {
          [packageJson.version]: {
            ...packageJson,
            dist: { integrity, shasum, tarball: tarballUrl },
          },
        },
      };
      response.writeHead(200, { "content-type": "application/json" });
      response.end(JSON.stringify(metadata));
      return;
    }

    if (request.method === "GET" && pathname === `/ddg-kit/-/ddg-kit-${packageJson.version}.tgz`) {
      response.writeHead(200, {
        "content-length": tarball.length,
        "content-type": "application/octet-stream",
      });
      response.end(tarball);
      return;
    }

    response.writeHead(404).end();
  });

  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  if (address === null || typeof address === "string") {
    throw new Error("Packed registry did not bind a TCP port");
  }
  return {
    packageVersion: packageJson.version,
    url: `http://127.0.0.1:${address.port}/`,
    close: () => new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve()))),
  };
}

function runRuntimeFixture(fixture, cwd) {
  if (nodeVersions.length === 0) {
    runNode([fixture], cwd);
    return;
  }

  for (const version of nodeVersions) {
    runNpm(["exec", "--yes", `--package=node@${version}`, "--", "node", fixture], cwd);
  }
}

let registry;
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
  await rename(join(consumerRoot, "alias-types.ts.fixture"), join(consumerRoot, "alias-types.ts"));
  await rename(
    join(consumerRoot, "node16-commonjs", "index.ts.fixture"),
    join(consumerRoot, "node16-commonjs", "index.ts"),
  );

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

  registry = await startPackedRegistry(join(temporaryRoot, filename));
  await runNpmAsync(
    [
      "install",
      "--ignore-scripts",
      "--no-audit",
      "--no-fund",
      `--registry=${registry.url}`,
      `duck-duck-scrape@npm:ddg-kit@${registry.packageVersion}`,
    ],
    consumerRoot,
  );

  runRuntimeFixture("runtime-suite.mjs", consumerRoot);
  runRuntimeFixture("alias-runtime.mjs", consumerRoot);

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
      "alias-types.ts",
    ],
    consumerRoot,
  );

  runNode(
    [
      join(repositoryRoot, "node_modules", "typescript", "bin", "tsc"),
      "--project",
      "tsconfig.json",
    ],
    join(consumerRoot, "node16-commonjs"),
  );
} finally {
  await registry?.close();
  await rm(temporaryRoot, { force: true, recursive: true });
}
