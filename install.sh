#!/usr/bin/env bash
set -eu
root="$(cd "$(dirname "$0")" && pwd)"
cd "$root/desktop"
command -v codex >/dev/null || { echo "Install Codex CLI first." >&2; exit 1; }
node -e 'const [major,minor]=process.versions.node.split(".").map(Number); if(major<22||major===22&&minor<12) throw Error("Use Node.js 22.12 or newer")'
case "$(uname -s)" in
  Linux) npm ci --no-audit --no-fund ;;
  Darwin) npm ci --ignore-scripts --no-audit --no-fund ;;
  *) echo "On Windows, run desktop/install-windows.cmd." >&2; exit 1 ;;
esac
NODE_USE_ENV_PROXY=1 node setup.js
node test.js
bin="$HOME/.local/bin"
mkdir -p "$bin"
if [[ -e "$bin/codex-matrix" || -L "$bin/codex-matrix" ]]; then
  echo "Existing codex-matrix left untouched. Launch this copy with bash \"$root/codex-matrix\"."
else
  (set -C; printf '#!/usr/bin/env bash\nexec bash %q\n' "$root/codex-matrix" > "$bin/codex-matrix")
  chmod 755 "$bin/codex-matrix"
  echo "Run $bin/codex-matrix from your project directory."
fi
