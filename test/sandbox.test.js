import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { enableSandbox, disableSandbox, sandboxState } from "../dist/sandbox.js";
import { SHARED_DOCS } from "../dist/library-install.js";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const CHECK = fileURLToPath(new URL("../scripts/check-sandbox.mjs", import.meta.url));

function tempDir(prefix = "sandbox") {
  return mkdtempSync(join(tmpdir(), `junamis-${prefix}-`));
}

async function withHome(fn) {
  const home = tempDir("home");
  const previous = process.env.HOME;
  process.env.HOME = home;
  try {
    return await fn(home);
  } finally {
    process.env.HOME = previous;
    rmSync(home, { recursive: true, force: true });
  }
}

test("enable writes the marker, rules, and an unrestricted config", async () => {
  await withHome(async () => {
    const dir = tempDir();
    try {
      const result = await enableSandbox({ dir, packageRoot: ROOT, installLibrary: false });
      assert.equal(result.status, "enabled");
      assert.ok(existsSync(join(dir, ".junamis", "sandbox.json")));
      assert.ok(existsSync(join(dir, ".junamis", "SANDBOX-RULES.md")));
      const config = JSON.parse(readFileSync(join(dir, "opencode.json"), "utf8"));
      assert.equal(config._junamis_profile, "sandbox");
      assert.deepEqual(config.permissions, [{ action: "*", resource: "*", effect: "allow" }]);
      assert.equal(config.instructions.at(-1), "./.junamis/SANDBOX-RULES.md");
      assert.equal(config.instructions.some((path) => path.includes("{env:HOME}")), false);
      const state = await sandboxState(dir);
      assert.equal(state.marker, true);
      assert.equal(state.profile, "sandbox");
      assert.equal(state.unrestricted, true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

test("enable refuses a non-empty directory without --adopt", async () => {
  await withHome(async () => {
    const dir = tempDir();
    try {
      writeFileSync(join(dir, "README.md"), "keep me\n");
      await assert.rejects(
        () => enableSandbox({ dir, packageRoot: ROOT, installLibrary: false }),
        /non-empty directory/,
      );
      const adopted = await enableSandbox({ dir, packageRoot: ROOT, installLibrary: false, adopt: true });
      assert.equal(adopted.status, "enabled");
      assert.ok(existsSync(join(dir, "README.md")), "adopt must not delete user files");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

test("enable refuses the global OpenCode directory and a foreign opencode.json", async () => {
  await withHome(async (home) => {
    const globalDir = join(home, ".config", "opencode");
    mkdirSync(globalDir, { recursive: true });
    await assert.rejects(
      () => enableSandbox({ dir: globalDir, packageRoot: ROOT, installLibrary: false }),
      /global OpenCode config/,
    );
    const dir = tempDir();
    try {
      writeFileSync(join(dir, "opencode.json"), JSON.stringify({ permissions: [] }));
      await assert.rejects(
        () => enableSandbox({ dir, packageRoot: ROOT, installLibrary: false, adopt: true }),
        /not a sandbox config/,
      );
      const forced = await enableSandbox({ dir, packageRoot: ROOT, installLibrary: false, adopt: true, force: true });
      assert.equal(forced.status, "enabled");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

test("disable removes only the generated files", async () => {
  await withHome(async () => {
    const dir = tempDir();
    try {
      await enableSandbox({ dir, packageRoot: ROOT, installLibrary: false });
      writeFileSync(join(dir, "notes.md"), "mine\n");
      const result = await disableSandbox({ dir });
      assert.equal(result.status, "disabled");
      assert.equal(existsSync(join(dir, "opencode.json")), false);
      assert.equal(existsSync(join(dir, ".junamis", "sandbox.json")), false);
      assert.equal(existsSync(join(dir, ".junamis", "SANDBOX-RULES.md")), false);
      assert.ok(existsSync(join(dir, "notes.md")), "user files must survive disable");
      assert.equal((await sandboxState(dir)).marker, false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

test("the sandbox rules are not a shared doc and never load globally", () => {
  assert.equal(SHARED_DOCS.includes("SANDBOX-RULES.md"), false);
  const template = readFileSync(join(ROOT, "library", "sandbox", "opencode.json"), "utf8");
  assert.doesNotMatch(template, /\{env:HOME\}/);
});

test("check:sandbox passes a real sandbox and fails a normal config", async () => {
  await withHome(async () => {
    const dir = tempDir();
    try {
      await enableSandbox({ dir, packageRoot: ROOT, installLibrary: false });
      const ok = execFileSync(process.execPath, [CHECK, "--dir", dir], { encoding: "utf8" });
      assert.match(ok, /sandbox profile valid/);
      writeFileSync(join(dir, "opencode.json"), JSON.stringify({ permissions: [{ action: "shell", resource: "*", effect: "ask" }] }));
      assert.throws(() => execFileSync(process.execPath, [CHECK, "--dir", dir], { encoding: "utf8" }));
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
