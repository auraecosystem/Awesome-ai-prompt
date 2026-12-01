import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { createPromptRegistry } from "../src/index.mjs";

const outputPath = resolve(process.argv[2] ?? "registry/registry.json");
const registry = await createPromptRegistry();
const metadata = await registry.list();
const prompts = [];
for (const item of metadata) {
  const prompt = await registry.get(item.id);
  prompts.push({
    id: prompt.id,
    title: prompt.name,
    version: prompt.version,
    description: prompt.description,
    category: prompt.category,
    tags: prompt.tags,
    providers: prompt.providers,
    variables: prompt.variables,
    path: `prompts/${prompt.source}`,
    sha256: createHash("sha256").update(prompt.content).digest("hex"),
    body: prompt.content
  });
}
const document = { apiVersion: "aps/v1", kind: "PromptRegistry", count: prompts.length, prompts };
await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, `${JSON.stringify(document, null, 2)}\n`);
console.log(`Exported ${prompts.length} APS prompt(s) to ${outputPath}`);
