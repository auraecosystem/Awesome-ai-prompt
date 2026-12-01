#!/usr/bin/env sh
set -eu

python3 -m pip install -r requirements-dev.txt
python3 scripts/build_registry.py --check
python3 -m unittest discover -s tests -v
