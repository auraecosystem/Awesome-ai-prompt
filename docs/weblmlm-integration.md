# WebLMLM integration

WebLMLM is the application and gateway layer; this repository is the prompt content and registry layer.

## Contract

- Publish a reviewed `registry/index.json` snapshot from this repository.
- WebLMLM vendors the snapshot into its own repository under `prompts/registry.json`.
- WebLMLM exposes prompt metadata and rendering through its API and SDK.
- A caller may explicitly execute a rendered prompt through the existing LMLM provider route.
- Prompt execution must use the server-configured provider. A prompt must never select an arbitrary URL, API key, or tool.

The registry is vendored deliberately: WebLMLM has no runtime dependency on GitHub availability. Updating the catalog requires reviewing and refreshing the snapshot, including source hashes.

## Execution semantics

Rendering substitutes declared variables as literal strings. It does not execute templates, scripts, or tools. The LMLM runtime remains responsible for model inference, policy enforcement, and any tool authorization.
