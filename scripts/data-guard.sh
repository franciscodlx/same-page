#!/usr/bin/env bash
# The hackathon data licence forbids redistribution: fail if any data file is tracked or staged.
set -euo pipefail
cd "$(dirname "$0")/.."
if found=$(git ls-files --cached | grep -Ei '\.(zst|jsonl|parquet|sqlite|duckdb)$|\.scenes\.json$|stl-hackathon-2026-grid-starter'); then
  echo "Licensed match data must not be committed:" >&2
  echo "$found" >&2
  exit 1
fi
