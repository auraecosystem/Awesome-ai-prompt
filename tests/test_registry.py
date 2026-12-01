import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import build_registry

class RegistryTests(unittest.TestCase):
    def test_registry_is_deterministic(self):
        first = build_registry.build()
        second = build_registry.build()
        self.assertEqual(first, second)

    def test_prompt_ids_are_unique(self):
        registry = build_registry.build()
        ids = [item["id"] for item in registry["prompts"]]
        self.assertEqual(len(ids), len(set(ids)))

    def test_every_prompt_has_body(self):
        for path in build_registry.PROMPT_ROOT.rglob("*.md"):
            _, _, body = build_registry.validate_prompt(path)
            self.assertTrue(body, path)

if __name__ == "__main__":
    unittest.main()
