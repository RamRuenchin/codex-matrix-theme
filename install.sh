#!/usr/bin/env bash
set -eu
root="$(cd "$(dirname "$0")" && pwd)"
cd "$root/desktop"
node -e 'const [major,minor]=process.versions.node.split(".").map(Number); if(major<22||major===22&&minor<12) throw Error("Use Node.js 22.12 or newer")'
npm ci --ignore-scripts --omit=optional --no-audit --no-fund
NODE_USE_ENV_PROXY=1 node setup.js
node test.js
bin="$HOME/.local/bin"
mkdir -p "$bin"
if [[ -e "$bin/matrix" || -L "$bin/matrix" ]]; then
  echo "Existing $bin/matrix left untouched. Launch this copy with bash \"$root/matrix\" <agy|claude|codex|opencode>."
else
  (set -C; printf '#!/usr/bin/env bash\nexec bash %q "$@"\n' "$root/matrix" > "$bin/matrix")
  chmod 755 "$bin/matrix"
fi
for h in codex claude agy opencode; do
  if [[ ! -e "$bin/matrix-$h" && ! -L "$bin/matrix-$h" ]]; then
    (set -C; printf '#!/usr/bin/env bash\nexec bash %q %s "$@"\n' "$root/matrix" "$h" > "$bin/matrix-$h")
    chmod 755 "$bin/matrix-$h"
  fi
done
echo "Run matrix-codex, matrix-claude, matrix-agy or matrix-opencode (or matrix <harness>) from your project folder."
