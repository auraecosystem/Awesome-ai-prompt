#!/usr/bin/env python3
"""Build and validate the deterministic APS-1.0 prompt registry."""
from __future__ import annotations
import argparse
import hashlib
import json
import re
from pathlib import Path

from jsonschema import Draft202012Validator

ROOT = Path(__file__).resolve().parents[1]
PROMPT_ROOT = ROOT / "prompts"
REGISTRY = ROOT / "registry" / "index.json"
SCHEMA_PATH = ROOT / "schemas" / "aps-1.0.schema.json"
SCHEMA = json.loads(SCHEMA_PATH.read_text(encoding="utf-8"))
Draft202012Validator.check_schema(SCHEMA)
VALIDATOR = Draft202012Validator(SCHEMA)
ID_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
VAR_RE = re.compile(r"^[a-z][a-z0-9_]*$")

def parse_frontmatter(text: str, path: Path):
    lines = text.splitlines()
    if not lines or lines[0].strip() != "---":
        raise ValueError(f"{path}: missing YAML frontmatter")
    try:
        end = lines.index("---", 1)
    except ValueError:
        raise ValueError(f"{path}: unterminated YAML frontmatter")
    # APS deliberately supports a restricted YAML subset to keep the bootstrap validator dependency-free.
    data = {}
    current_list = None
    current_variable = None
    for line in lines[1:end]:
        if not line.strip() or line.lstrip().startswith("#"):
            continue
        if line.startswith("  - ") and current_list == "variables":
            item = line[4:].strip()
            if ":" not in item:
                raise ValueError(f"{path}: invalid variable declaration")
            key, value = item.split(":", 1)
            current_variable = {key.strip(): scalar(value.strip())}
            data["variables"].append(current_variable)
        elif line.startswith("    ") and current_list == "variables" and current_variable is not None:
            key, value = line.strip().split(":", 1)
            current_variable[key.strip()] = scalar(value.strip())
        elif ":" in line and not line.startswith(" "):
            key, value = line.split(":", 1)
            key, value = key.strip(), value.strip()
            current_list = key if key in ("variables",) else None
            if key == "variables":
                data[key] = []
            elif key in ("tags", "providers"):
                data[key] = [v.strip() for v in value.strip("[]").split(",") if v.strip()]
            else:
                data[key] = scalar(value)
        else:
            raise ValueError(f"{path}: unsupported frontmatter syntax: {line}")
    return data, "\n".join(lines[end + 1:]).strip()

def scalar(value: str):
    if value in ("true", "false"):
        return value == "true"
    return value.strip().strip('"').strip("'")

def validate_prompt(path: Path):
    raw = path.read_text(encoding="utf-8")
    meta, body = parse_frontmatter(raw, path.relative_to(ROOT))
    required = ("id", "title", "version", "description", "category", "tags", "providers", "variables")
    missing = [key for key in required if key not in meta]
    if missing:
        raise ValueError(f"{path}: missing fields: {', '.join(missing)}")
    errors = sorted(VALIDATOR.iter_errors(meta), key=lambda error: list(map(str, error.absolute_path)))
    if errors:
        details = "; ".join("{}: {}".format(".".join(map(str, error.absolute_path)) or "metadata", error.message) for error in errors)
        raise ValueError("{}: APS schema validation failed: {}".format(path, details))
    if not ID_RE.fullmatch(meta["id"]):
        raise ValueError(f"{path}: invalid id {meta['id']!r}")
    if not re.fullmatch(r"(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)", meta["version"]):
        raise ValueError(f"{path}: invalid semantic version")
    if not body:
        raise ValueError(f"{path}: empty prompt body")
    names = set()
    for variable in meta["variables"]:
        name = variable.get("name")
        if not name or not VAR_RE.fullmatch(name) or name in names:
            raise ValueError(f"{path}: invalid or duplicate variable {name!r}")
        names.add(name)
    for placeholder in re.findall(r"{{\s*([a-z][a-z0-9_]*)\s*}}", body):
        if placeholder not in names:
            raise ValueError(f"{path}: undeclared placeholder {placeholder!r}")
    return meta, raw, body

def build():
    entries, seen = [], set()
    for path in sorted(PROMPT_ROOT.rglob("*.md")):
        meta, raw, body = validate_prompt(path)
        if meta["id"] in seen:
            raise ValueError(f"duplicate prompt id: {meta['id']}")
        seen.add(meta["id"])
        entries.append({**meta, "path": path.relative_to(ROOT).as_posix(),
                        "sha256": hashlib.sha256(raw.encode("utf-8")).hexdigest(),
                        "body": body})
    return {"apiVersion": "aps/v1", "kind": "PromptRegistry", "count": len(entries), "prompts": entries}

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true", help="fail if registry is missing or stale")
    args = parser.parse_args()
    generated = json.dumps(build(), indent=2, ensure_ascii=False) + "\n"
    REGISTRY.parent.mkdir(parents=True, exist_ok=True)
    if args.check:
        if not REGISTRY.exists() or REGISTRY.read_text(encoding="utf-8") != generated:
            raise SystemExit("registry is stale; run python scripts/build_registry.py")
        print(f"registry is current ({build()['count']} prompts)")
    else:
        REGISTRY.write_text(generated, encoding="utf-8")
        print(f"built registry with {build()['count']} prompts")

if __name__ == "__main__":
    main()
