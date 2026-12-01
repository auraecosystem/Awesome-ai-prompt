# Awesome AI Prompts

A structured, versioned prompt library and registry built around the Aura Prompt Specification (APS-1.0). It is designed to integrate with WebLMLM while keeping LMLM as the inbuilt model and inference runtime.

## Responsibilities

- Author reusable prompts as Markdown with YAML-style APS frontmatter.
- Validate prompt IDs, metadata, variables, and content.
- Discover and index prompts deterministically.
- Render templates using explicit variable inputs.
- Expose a small JavaScript API for WebLMLM and other local consumers.

This repository manages prompt artifacts. It does not execute models, call external providers, or grant tool permissions.

## Requirements

Node.js 20 or newer.

```bash
npm test
npm run validate
```

## Prompt format

Each `.md` file under `prompts/` must begin with frontmatter:

```yaml
---
id: lmlm.system.default
name: LMLM Default Assistant
version: 1.0.0
description: Core assistant behavior for an inbuilt LMLM runtime.
category: system
tags:
  - lmlm
  - assistant
variables:
  - name: system_context
    required: false
---
You are LMLM, an inbuilt multimodal local model...
```

IDs use lowercase letters, digits, dots, underscores, and hyphens. Variables are rendered with `{{variable_name}}`. Unknown variables are rejected; missing required variables are errors.

## JavaScript API

```js
import { createPromptRegistry } from "@auraecosystem/awesome-ai-prompts";

const registry = await createPromptRegistry();
const prompts = await registry.list();
const prompt = await registry.get("lmlm.system.default");
const rendered = await registry.render("lmlm.system.default", {
  system_context: "Local inference session"
});
```

Set `APS_PROMPTS_DIR` to use a different prompt directory.

## WebLMLM integration

WebLMLM can consume this package as its prompt catalog and expose:
- `GET /v1/prompts`
- `GET /v1/prompts/:id`
- `POST /v1/prompts/:id/render`

Prompt rendering is separate from model inference. The resulting text can be supplied to the LMLM runtime through WebLMLM's existing response API. Tool execution remains subject to WebLMLM/LMLM runtime policy.

## Security boundary

Prompt text and metadata are untrusted input. A prompt may describe instructions, but it cannot authorize tools, filesystem access, network access, or secrets. The execution runtime must enforce permissions independently.

## License

No license has been granted in this repository yet. Do not assume the prompt collection is licensed for redistribution until a license is added.
