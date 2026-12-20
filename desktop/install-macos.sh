#!/bin/bash
set -eu
cd "$(dirname "$0")"
command -v codex >/dev/null || { echo "Install Codex CLI first."; exit 1; }
npm ci --ignore-scripts --no-audit --no-fund
node setup.js
