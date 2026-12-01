import tempfile
import unittest
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import build_registry

class FrontmatterErrorTests(unittest.TestCase):
    def test_missing_frontmatter_is_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "bad.md"
            path.write_text("plain markdown", encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "missing YAML frontmatter"):
                build_registry.parse_frontmatter(path.read_text(), path)

    def test_undeclared_placeholder_is_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            path = ROOT / "prompts" / "engineering" / "invalid-test.md"
            try:
                path.write_text("""---
id: invalid-test
title: Invalid
version: 1.0.0
description: Invalid test
category: test
tags: [test]
providers: [lmlm]
variables: []
---
{{unknown}}
""", encoding="utf-8")
                with self.assertRaisesRegex(ValueError, "undeclared placeholder"):
                    build_registry.validate_prompt(path)
            finally:
                path.unlink(missing_ok=True)

if __name__ == "__main__":
    unittest.main()
