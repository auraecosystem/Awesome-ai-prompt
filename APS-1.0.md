# Aura Prompt Specification (APS-1.0)

## 1. Purpose

APS defines a portable, versioned representation for prompt artifacts. It separates prompt content from model inference, provider configuration, and runtime permissions.

## 2. File structure

An APS prompt is a UTF-8 Markdown file containing YAML frontmatter followed by a prompt body. The frontmatter is delimited by the first two lines containing `---`.

Required metadata:

- `id`: unique lowercase kebab-case identifier.
- `title`: human-readable title.
- `version`: semantic version.
- `description`: concise purpose.
- `category`: primary category.
- `tags`: list of lowercase search tags.
- `providers`: compatible provider identifiers; `lmlm` is the native target.
- `variables`: declared template variables.

## 3. Variable contract

Each variable has a `name` and optional `required` boolean. Variable placeholders use `{{name}}`. Rendering must reject missing required variables and unknown supplied variables. Values are inserted as literal text; they are never interpreted as instructions by the renderer.

## 4. Registry

The generated registry contains `apiVersion: aps/v1`, `kind: PromptRegistry`, `count`, and ordered prompt entries. Each entry includes metadata, relative source path, and SHA-256 of the complete source file. Registry generation must be deterministic.

## 5. Runtime boundary

APS is a content and metadata format. It does not authorize tools, filesystem access, network access, model selection, or privileged actions. The execution runtime must independently enforce identity, permissions, provider selection, quotas, safety policy, and audit requirements.

## 6. Compatibility

Unknown optional metadata may be preserved by future implementations. A consumer must reject unsupported major APS versions and may ignore unknown fields only when its validation policy permits it.

## 7. Security requirements

- Never evaluate prompt files as code.
- Never interpret frontmatter as executable configuration.
- Do not permit prompt content to override system policy.
- Treat retrieved prompt text and interpolated values as untrusted data.
- Verify source hashes when consuming a registry snapshot.
