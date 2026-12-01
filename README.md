# Awesome AI Prompts

A structured, versioned prompt library and registry built around the Aura Prompt Specification (APS-1.0). It is designed to serve as the source library for WebLMLM while keeping LMLM as the inbuilt model and inference runtime.

## Responsibilities

- Author reusable prompts as Markdown with APS frontmatter.
- Validate prompt IDs, metadata, variables, and content.
- Discover and index prompts deterministically.
- Render templates using explicit variable inputs.
- Export a registry snapshot compatible with WebLMLM.

This repository manages prompt artifacts. It does not execute models, call external providers, or grant tool permissions.

## Requirements

Node.js 20 or newer.

```bash
npm test
npm run validate
npm run export
```

## Prompt format

Each `.md` file under `prompts/` begins with APS frontmatter. Metadata includes an ID, semantic version, category, tags, optional providers, and declared template variables. Variables use `{{variable_name}}`.

## JavaScript API

```js
import { createPromptRegistry } from "@auraecosystem/awesome-ai-prompts";

const registry = await createPromptRegistry();
const prompts = await registry.list({ provider: "lmlm" });
const prompt = await registry.get("lmlm-system-architect");
const rendered = await registry.render("lmlm-system-architect", {
  objective: "Design a tokenizer runtime"
});
```

Set `APS_PROMPTS_DIR` to use a different prompt directory.

## WebLMLM integration

WebLMLM consumes a reviewed, versioned registry snapshot exported by `npm run export`. This keeps runtime operation independent of GitHub availability while retaining this repository as the source of truth.

The snapshot shape is compatible with WebLMLM's `aps/v1` registry and includes prompt metadata, provider compatibility, declared variables, content, source path, and SHA-256 digest.

## Security boundary

Prompt text and metadata are untrusted input. A prompt may describe instructions, but it cannot authorize tools, filesystem access, network access, or secrets. The execution runtime must enforce permissions independently.

## License

No license has been granted in this repository yet. Do not assume the prompt collection is licensed for redistribution until a license is added.
