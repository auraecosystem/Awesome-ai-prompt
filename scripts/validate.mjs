import { createPromptRegistry } from "../src/index.mjs";
const registry = await createPromptRegistry();
const prompts = await registry.list();
if (prompts.length === 0) {
  console.error("No valid prompts discovered.");
  process.exitCode = 1;
} else {
  console.log(`Validated ${prompts.length} prompt(s).`);
  for (const prompt of prompts) console.log(`- ${prompt.id} (${prompt.version})`);
}
