#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "$0")"
command -v codex >/dev/null || { echo 'Install Codex CLI and put codex on PATH first.' >&2; exit 1; }
py=/usr/bin/python3
"$py" - <<'PY'
import sys
if sys.version_info < (3,11):
    sys.exit("Requires Python 3.11 or newer.")
import gi, pty, termios
gi.require_version('Gtk','3.0')
gi.require_version('Vte','2.91')
from gi.repository import Gtk, Vte
if not hasattr(Vte.Terminal, "get_text_format") or not hasattr(pty, "_copy"):
    sys.exit("Unsupported VTE or Python version. See README.md.")
PY
bin="$HOME/.local/bin"
data="$HOME/.local/share/codex-matrix"
themes="${CODEX_HOME:-$HOME/.codex}/themes"
for target in "$bin/codex-matrix" "$data" "$themes/Matrix.tmTheme"; do
    if [[ -e "$target" || -L "$target" ]]; then
        echo "Already exists: $target. Back up and move it before installing." >&2
        exit 1
    fi
done
mkdir -p "$bin" "$HOME/.local/share" "$themes"
stage=$(mktemp -d "$HOME/.local/share/.codex-matrix.XXXXXXXX")
trap 'rm -r -- "$stage"' EXIT
"$py" -m pip install --disable-pip-version-check --no-deps --only-binary=:all: --target "$stage/lib" 'websockets==17.4'
PYTHONPATH="$stage/lib" "$py" -c 'from websockets.sync.server import unix_serve'
install -m644 MatrixVGA.ttf FONT-LICENSE.txt "$stage/"
mv -T -- "$stage" "$data"
trap - EXIT
install -m644 Matrix.tmTheme "$themes/Matrix.tmTheme"
install -m755 codex-matrix "$bin/codex-matrix"
echo "Installed. Run $bin/codex-matrix from your project directory."
