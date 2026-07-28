import { fileURLToPath } from "node:url";
import { relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import * as ts from "typescript";

const repositoryRoot = fileURLToPath(new URL("..", import.meta.url));
const configPath = resolve(repositoryRoot, "tsconfig.json");

describe("root TypeScript project boundary", () => {
  it("leaves packed-consumer types to the installed-tarball check", () => {
    const config = ts.readConfigFile(configPath, ts.sys.readFile);

    expect(config.error).toBeUndefined();

    const parsed = ts.parseJsonConfigFileContent(
      config.config,
      ts.sys,
      repositoryRoot,
      undefined,
      configPath,
    );
    const rootFiles = parsed.fileNames.map((file) =>
      relative(repositoryRoot, file).replaceAll("\\", "/"),
    );

    expect(rootFiles).toContain("test/types/public-contract.ts");
    expect(rootFiles).not.toContain("test/fixtures/consumers/types.ts");
  });
});
