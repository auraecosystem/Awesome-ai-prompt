# Awesome AI Prompt — Aura Prompt Engineering Platform

A local-first, provider-neutral prompt library and registry for WebLMLM and compatible runtimes.

**Core boundary:** this repository stores, validates, versions, discovers, and renders prompts. It does not implement model inference. WebLMLM remains the web gateway and execution interface; LMLM remains the inbuilt model and runtime.

## Capabilities

- APS-1.0 prompt metadata and JSON Schema
- Markdown prompt files with YAML frontmatter
- Deterministic JSON registry generation
- Prompt lookup, metadata filtering, and variable rendering
- Python validation CLI and unit tests
- A versioned registry export for WebLMLM
- No mandatory external provider or network dependency

## Repository layout

```text
.
├── APS-1.0.md
├── README.md
├── schemas/aps-1.0.schema.json
├── prompts/
│   ├── lmlm/
│   ├── web4/
│   └── engineering/
├── registry/index.json
├── scripts/build_registry.py
├── tests/test_registry.py
└── .github/workflows/validate.yml
```

## Prompt format

Each prompt is a Markdown file with YAML frontmatter:

```yaml
---
id: lmlm-system-architect
title: LMLM System Architect
version: 1.0.0
description: Analyze and design components for the inbuilt LMLM system.
category: architecture
tags: [lmlm, architecture, systems]
providers: [lmlm]
variables:
  - name: objective
    required: true
---
You are an LMLM systems architect. Analyze this objective: {{objective}}
```

IDs must be lowercase kebab-case and unique. Variables use the explicit `{{name}}` syntax. Prompt bodies are treated as untrusted content at execution time; a prompt cannot grant tool permissions.

## Validate and build

Requires Python 3.10+ and the development dependency in `requirements-dev.txt`.

```bash
python -m pip install -r requirements-dev.txt
python scripts/build_registry.py --check
python scripts/build_registry.py
python -m unittest discover -s tests -v
```

The build writes `registry/index.json`. Use `--check` in CI to fail when the committed registry is stale.

## WebLMLM integration

WebLMLM consumes a reviewed, versioned registry snapshot. The integration exposes prompt discovery and rendering through its own API. Prompt rendering is not model execution; inference is still performed only by a configured LMLM-compatible runtime.

See [APS-1.0](APS-1.0.md) and [WebLMLM integration notes](docs/weblmlm-integration.md).

## Security

- Never store API keys, credentials, or private user data in prompts.
- Treat prompt bodies and variables as untrusted input.
- Escape/render output as text; do not inject prompt content into HTML.
- Prompt instructions do not override runtime authorization, tool policies, or user consent.
- Do not allow a prompt to choose arbitrary provider URLs or tools.

## License

Prompt content retains its stated attribution and license. Repository tooling and schemas are licensed under MIT unless a file states otherwise.
