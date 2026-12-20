# Codex Matrix

A standalone Linux launcher for Codex CLI with green VGA text, a black background, and scrolling streams driven by real agent activity. Run `codex-matrix` from a project directory. Your regular `codex` command and config stay unchanged.

## Install

Use a graphical Linux desktop with a recent VTE, GTK 3, and system Python 3.11 or newer. Developed on Ubuntu 26.04 with Python 3.14, VTE 0.84, and Codex CLI 0.179.0. Other versions may differ. This launcher uses Linux terminal APIs and the experimental Codex app-server interface.

1. Install [Codex CLI](https://developers.openai.com/codex/cli/) and check that `codex` works in your terminal.
2. On Ubuntu 26.04, install the desktop dependencies.

```sh
sudo apt update
sudo apt install python3-gi python3-pip gir1.2-gtk-3.0 gir1.2-vte-2.91 libfontconfig1 gir1.2-gstreamer-1.0 gstreamer1.0-plugins-good
```

3. Download the repository ZIP and extract it. Open a terminal in the extracted directory, review the files, and run the installer as your normal user.

```sh
bash install.sh
```

4. Open a terminal in your project and launch it.

```sh
~/.local/bin/codex-matrix
```

If `~/.local/bin` is on your PATH, simply type `codex-matrix`. The installer downloads the Python websockets package into a private directory. It stops if any destination already exists. The sound controls require GStreamer with a PulseAudio-compatible output.

## Controls

| Key | Action |
| --- | --- |
| F11 | Toggle fullscreen |
| Ctrl+Shift+H | Hide or restore the status area. Typing still shows your draft. |
| Ctrl+Shift+M | Switch between vertical and horizontal scrolling |
| Ctrl+Shift+B | Toggle uniform green and random shades. The five newest letters stay bright. |
| Ctrl+Shift+A | Choose automatic selection or up to three subagents |
| Ctrl+Shift+S | Toggle sound |
| Ctrl+Shift+R | Switch between the effects and the underlying terminal |
| Ctrl+Shift+C / V | Copy / paste |

Typing or scrolling skips the answer reveal. For a less cluttered recording, use F11 and Ctrl+Shift+H. Hidden status information is cosmetic. Review permissions and avoid recording sensitive material.

## How it works

The launcher starts a local Codex app server and relays the terminal connection over a private Unix socket. Session traffic passes through the launcher. It uses message deltas and tool lifecycle events to draw the streams. The main agent gets at least one third of the width. Available child agents use the remaining regions. The animation depends on what your CLI emits. Explicit `--remote` and `--no-daemon` launches bypass the local relay.

A completed answer replaces the code in randomly selected cells. Large responses may take time to finish scrolling. The ordinary Codex transcript remains available. Selecting the Matrix syntax theme alone in the regular CLI only changes highlighting.

## Remove

Close the launcher. Remove the installed launcher, data directory and theme listed below. Check the paths first, especially if you have customized them.

- `~/.local/bin/codex-matrix`
- `~/.local/share/codex-matrix/`
- `$CODEX_HOME/themes/Matrix.tmTheme` (defaults to `~/.codex/themes/Matrix.tmTheme`)

## Credits

Independent project. No affiliation with OpenAI or the filmmakers. The bundled VGA font is adapted from the Linux console VGA font. Its copyright and permission notice are in [FONT-LICENSE.txt](FONT-LICENSE.txt).
