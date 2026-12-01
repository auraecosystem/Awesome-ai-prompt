import test from "node:test";
import assert from "node:assert/strict";
import { createPromptRegistry } from "../src/index.mjs";

test("discovers APS prompts and exposes metadata", async () => {
  const registry = await createPromptRegistry();
  const prompts = await registry.list();
  assert.equal(prompts.length, 4);
  assert.ok(prompts.some(prompt => prompt.id === "lmlm.system.default"));
  assert.ok(!("content" in prompts[0]));
});

test("filters by provider and category", async () => {
  const registry = await createPromptRegistry();
  const prompts = await registry.list({ provider: "lmlm", category: "security" });
  assert.deepEqual(prompts.map(prompt => prompt.id), ["web4-trust-protocol-review"]);
});

test("renders declared optional variables", async () => {
  const registry = await createPromptRegistry();
  const result = await registry.render("lmlm.system.default", { system_context: "Session: local test" });
  assert.match(result.text, /Session: local test/);
});

test("renders required variables and defaults", async () => {
  const registry = await createPromptRegistry();
  const result = await registry.render("engineering-code-review", { change: "diff --git a/x b/x" });
  assert.match(result.text, /diff --git a\/x b\/x/);
});

test("rejects undeclared variables", async () => {
  const registry = await createPromptRegistry();
  await assert.rejects(() => registry.render("lmlm.system.default", { admin: true }), /unknown prompt variable/);
});

test("rejects non-string variable values", async () => {
  const registry = await createPromptRegistry();
  await assert.rejects(() => registry.render("lmlm.system.default", { system_context: 12 }), /must be a string/);
});
