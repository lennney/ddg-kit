import { rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { build } from "esbuild";
import ts from "typescript";

const repositoryRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const entryPoint = join(repositoryRoot, "src", "index.ts");
const outputDirectory = join(repositoryRoot, "dist");

await rm(outputDirectory, { force: true, recursive: true });

const sharedOptions = {
  bundle: true,
  entryPoints: [entryPoint],
  logLevel: "info",
  packages: "external",
  platform: "node",
  sourcemap: true,
  target: "node18.17",
};

await Promise.all([
  build({
    ...sharedOptions,
    format: "esm",
    outfile: join(outputDirectory, "index.js"),
  }),
  build({
    ...sharedOptions,
    format: "cjs",
    outfile: join(outputDirectory, "index.cjs"),
  }),
]);

const configPath = ts.findConfigFile(
  repositoryRoot,
  ts.sys.fileExists,
  "tsconfig.build.json",
);

if (configPath === undefined) {
  throw new Error("tsconfig.build.json was not found");
}

const configFile = ts.readConfigFile(configPath, ts.sys.readFile);

if (configFile.error !== undefined) {
  throw new Error(
    ts.flattenDiagnosticMessageText(configFile.error.messageText, "\n"),
  );
}

const parsedConfig = ts.parseJsonConfigFileContent(
  configFile.config,
  ts.sys,
  repositoryRoot,
);
const program = ts.createProgram(parsedConfig.fileNames, parsedConfig.options);
const emitResult = program.emit();
const diagnostics = ts
  .getPreEmitDiagnostics(program)
  .concat(emitResult.diagnostics);

if (diagnostics.length > 0) {
  const host = {
    getCanonicalFileName: (fileName) => fileName,
    getCurrentDirectory: () => repositoryRoot,
    getNewLine: () => "\n",
  };

  throw new Error(ts.formatDiagnosticsWithColorAndContext(diagnostics, host));
}

// Internal declaration files are useful during local typechecking but are not
// part of the package interface. The bundled runtime and public declarations
// only require the root contract declarations.
await rm(join(outputDirectory, "internal"), {
  force: true,
  recursive: true,
});
