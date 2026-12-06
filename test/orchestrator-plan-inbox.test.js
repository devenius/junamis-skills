import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ageLease, countEvents, makeRun, readReport, run } from "./helpers/orchestrator.js";

function bootJson(context, options = {}) {
  const result = run(context, ["boot", "--json"], options);
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
}

function commandJson(context, args, options = {}) {
  const result = run(context, [...args, "--json"], options);
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
}

test("boot surfaces a new plan, journals one scan, and never consumes it", () => {
  const context = makeRun({ session: "s-plans" });
  const plans = join(context.project, ".opencode", "plans");
  mkdirSync(plans, { recursive: true });
  writeFileSync(join(plans, "checkout.md"), "# Checkout plan\n\nDo the thing.\n");

  const first = bootJson(context);
  assert.equal(first.plans.counts.new, 1);
  assert.equal(first.plans.counts.changed, 0);
  assert.match(first.plans.root, /\.opencode\/plans$/);
  assert.equal(countEvents(context, "plans_scanned"), 1);
  assert.match(readReport(context), /## Plan inbox/);
  assert.match(readReport(context), /checkout\.md/);
  assert.match(readReport(context), /plans: advisory/);

  ageLease(context, "s-plans");
  const second = bootJson(context, { session: "s-plans-2" });
  assert.equal(second.plans.counts.new, 1, "an unadopted plan is not silently consumed");
  assert.equal(second.plans.indexChanged, false, "an idle scan does not rewrite the index");
  assert.equal(countEvents(context, "plans_scanned"), 1, "an idle scan does not journal");
});

test("plan inbox, inspect, and adopt are explicit CLI operations", () => {
  const context = makeRun({ session: "s-plans-cli" });
  const plans = join(context.project, ".opencode", "plans");
  mkdirSync(plans, { recursive: true });
  writeFileSync(join(plans, "checkout.md"), "# Checkout plan\n");

  const inbox = commandJson(context, ["plan", "inbox"]);
  assert.equal(inbox.plans.counts.new, 1);

  const inspect = commandJson(context, ["plan", "inspect", "--file", "checkout.md"]);
  assert.equal(inspect.planFile, "checkout.md");
  assert.match(inspect.planHash, /^sha256:/);
  assert.equal(inspect.planContent, "# Checkout plan\n");

  const adopted = commandJson(context, ["plan", "adopt", "--file", "checkout.md"]);
  assert.equal(adopted.status, "adopted");
  const promoted = join(context.project, "docs", "plans", "checkout.md");
  assert.equal(adopted.promotedPath, promoted);
  assert.equal(readFileSync(promoted, "utf8"), "# Checkout plan\n");
  assert.equal(existsSync(promoted), true);

  const again = commandJson(context, ["plan", "adopt", "--file", "checkout.md"]);
  assert.equal(again.deduplicated, true);

  const after = commandJson(context, ["plan", "inbox"]);
  assert.equal(after.plans.counts.adopted, 1);
  assert.equal(after.plans.counts.new, 0);
});

test("plan inspect rejects a path outside the plan root", () => {
  const context = makeRun({ session: "s-plans-escape" });
  const result = run(context, ["plan", "inspect", "--file", "../../etc/passwd", "--json"]);
  assert.notEqual(result.status, 0);
  const parsed = JSON.parse(result.stdout);
  assert.equal(parsed.ok, false);
  assert.equal(parsed.error.reason, "io_error");
});
