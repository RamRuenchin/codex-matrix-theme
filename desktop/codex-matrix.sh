#!/bin/bash
set -eu
dir="$(cd "$(dirname "$0")" && pwd)"
exec node "$dir/node_modules/electron/cli.js" "$dir/main.js"
