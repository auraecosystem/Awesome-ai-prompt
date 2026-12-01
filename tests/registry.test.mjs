import test from "node:test";
import assert from "node:assert/strict";
import { createPromptRegistry } from "../src/index.mjs";

test("discovers APS prompts and exposes metadata", async () => {
  const registry = await createPromptRegistry();
  const prompts = await registry.list();
  assert.ok(prompts.some(prompt => prompt.id === "lmlm.system.default"));
  assert.ok(!("content" in prompts[0]));
});

test("renders declared optional variables", async () => {
  const registry = await createPromptRegistry();
  const result = await registry.render("lmlm.system.default", { system_context: "Session: local test" });
  assert.match(result.text, /Session: local test/);
});

test("rejects undeclared variables", async () => {
  const registry = await createPromptRegistry();
  await assert.rejects(() => registry.render("lmlm.system.default", { admin: true }), /unknown prompt variable/);
});
