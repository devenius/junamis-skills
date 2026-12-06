import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { adoptPlan, readPlan, resolvePlanIndexPath, resolvePlansRoot, scanPlans } from "../dist/orchestrator/plan-inbox.js";

function makeProject() {
  const base = mkdtempSync(join(tmpdir(), "plan-inbox-"));
  const project = join(base, "project");
  const plans = join(project, ".opencode", "plans");
  mkdirSync(plans, { recursive: true });
  return { base, project, plans };
}

test("a new plan is new, stays new until adopted, and a one-byte edit is changed", async () => {
  const { project, plans } = makeProject();
  const file = join(plans, "checkout.md");
  writeFileSync(file, "# Checkout\n\nOne step.\n");

  const first = await scanPlans({ projectDir: project });
  assert.equal(first.counts.new, 1);
  assert.equal(first.counts.changed, 0);
  assert.equal(first.indexChanged, true);
  assert.match(first.aggregateSha256, /^sha256:[0-9a-f]{64}$/);
  assert.equal(existsSync(resolvePlanIndexPath(project)), true);

  const second = await scanPlans({ projectDir: project });
  assert.equal(second.counts.new, 1, "an unadopted plan is not silently consumed");
  assert.equal(second.indexChanged, false, "an idle scan does not rewrite the index");

  writeFileSync(file, "# Checkout\n\nOne step!\n");
  const third = await scanPlans({ projectDir: project });
  assert.equal(third.counts.changed, 1);
  assert.equal(third.indexChanged, true);
  assert.notEqual(third.aggregateSha256, first.aggregateSha256);
});

test("adoption is idempotent and promotes the plan into docs/plans", async () => {
  const { project, plans } = makeProject();
  writeFileSync(join(plans, "checkout.md"), "# Checkout\n");
  const adopted = await adoptPlan({ projectDir: project, path: "checkout.md" });
  assert.equal(adopted.promotedPath, join(project, "docs", "plans", "checkout.md"));
  assert.equal(readFileSync(adopted.promotedPath, "utf8"), "# Checkout\n");

  const repeated = await adoptPlan({ projectDir: project, path: "checkout.md" });
  assert.equal(repeated.deduplicated, true);

  const snapshot = await scanPlans({ projectDir: project });
  assert.equal(snapshot.counts.adopted, 1);

  writeFileSync(join(plans, "checkout.md"), "# Checkout v2\n");
  const changed = await scanPlans({ projectDir: project });
  assert.equal(changed.counts.changed, 1, "an edit after adoption re-surfaces");
});

test("a deleted plan is reported and stays deleted", async () => {
  const { project, plans } = makeProject();
  const file = join(plans, "gone.md");
  writeFileSync(file, "# Gone\n");
  await scanPlans({ projectDir: project });
  unlinkSync(file);
  const first = await scanPlans({ projectDir: project });
  assert.equal(first.counts.deleted, 1);
  const second = await scanPlans({ projectDir: project });
  assert.equal(second.counts.deleted, 1);
  assert.equal(second.indexChanged, false);
});

test("reading a plan cannot escape the plan root and rejects symlinks", async () => {
  const { base, project, plans } = makeProject();
  writeFileSync(join(base, "outside.md"), "# Outside\n");
  await assert.rejects(readPlan({ projectDir: project, path: "../outside.md" }));
  await assert.rejects(readPlan({ projectDir: project, path: "../../etc/passwd" }));

  symlinkSync(join(base, "outside.md"), join(plans, "link.md"));
  const snapshot = await scanPlans({ projectDir: project });
  assert.equal(snapshot.skipped.some((entry) => entry.path === "link.md" && entry.reason === "symlink"), true);
  await assert.rejects(readPlan({ projectDir: project, path: "link.md" }));
});

test("a corrupt index is rebuilt without losing the directory scan", async () => {
  const { project, plans } = makeProject();
  writeFileSync(join(plans, "a.md"), "# A\n");
  const index = resolvePlanIndexPath(project);
  mkdirSync(join(project, ".junamis"), { recursive: true });
  writeFileSync(index, "{not json");
  const snapshot = await scanPlans({ projectDir: project });
  assert.equal(snapshot.indexRebuilt, true);
  assert.equal(snapshot.counts.new, 1);
  assert.doesNotThrow(() => JSON.parse(readFileSync(index, "utf8")));
});

test("the plan root resolves to the main checkout from a linked worktree", () => {
  const base = mkdtempSync(join(tmpdir(), "plan-worktree-"));
  const main = join(base, "main");
  const worktree = join(base, "wt");
  mkdirSync(main, { recursive: true });
  const git = (args, cwd = main) =>
    spawnSync("git", ["-c", "user.email=t@example.com", "-c", "user.name=t", ...args], { cwd, encoding: "utf8" });
  assert.equal(git(["init", "-q"]).status, 0);
  writeFileSync(join(main, "README.md"), "# main\n");
  assert.equal(git(["add", "."]).status, 0);
  assert.equal(git(["commit", "-q", "-m", "init"]).status, 0);
  assert.equal(git(["worktree", "add", "-q", "-b", "task/x", worktree]).status, 0);

  assert.equal(resolvePlansRoot(main), join(main, ".opencode", "plans"));
  assert.equal(resolvePlansRoot(worktree), join(main, ".opencode", "plans"), "worktree shares the main plan inbox");
  assert.equal(resolvePlanIndexPath(worktree), join(main, ".junamis", "plans.index.json"));
});
