# Codex Matrix

A standalone launcher for Codex CLI with green VGA text, a black background, and scrolling streams driven by real agent activity. Run `codex-matrix` from a project directory. Your regular `codex` command and config stay unchanged.

[Download ZIP](https://github.com/RamRuenchin/codex-matrix-/archive/refs/heads/main.zip) · [Windows](#windows) · [macOS](#macos) · [Linux](#linux) · [Controls](#controls)

## Windows and macOS preview

These source installers use Electron and xterm.js to display Codex CLI. The shared application has been smoke-tested on Linux. Native Windows and macOS runs are still unverified. Use an x64 or ARM64 version of [Node.js](https://nodejs.org/) 22.12 or newer with npm and a recent [Codex CLI](https://developers.openai.com/codex/cli/) with app-server support. Check that `node -v`, `npm -v` and `codex --version` work in a fresh terminal. Sign in with Codex before launching.

Extract the entire ZIP to a permanent folder. Keep the bundled font one level above `desktop`. Run the installer once from the extracted root. It downloads pinned dependencies from npm and the Electron runtime from GitHub into the project. No administrator privileges are needed. Reinstalling replaces `desktop/node_modules`.

### Windows

Use Windows 11 and PowerShell. Install Codex as a native executable on PATH or with `npm install -g @openai/codex` using the standard Windows npm layout.

```powershell
.\desktop\install-windows.cmd
.\desktop\codex-matrix.cmd
```

To start in another project, open PowerShell there and run `& "C:\path to extracted folder\desktop\codex-matrix.cmd"` with your own path.

### macOS

Use a recent macOS release on Apple silicon or Intel. Run in Terminal.

```sh
bash desktop/install-macos.sh
bash desktop/codex-matrix.sh
```

To start in another project, open Terminal there and run `bash "/path to extracted folder/desktop/codex-matrix.sh"` with your own path. Use Fn+F11 if your keyboard assigns F11 to a system function.

### Desktop behavior

The preview starts Codex in the current project. It connects to a local app server through a loopback WebSocket with a random token for each launch. The renderer receives terminal output and selected activity events. Use Ctrl+Shift+R for the underlying terminal. Typing or an approval request uncovers the terminal, including the CLI menus. Enter or Escape returns to the stream. The preview uses the CLI's own syntax highlighting and reveals the visible terminal at the end of a turn. It does not forward extra CLI flags. To remove it, close the app and delete the extracted directory. Your Codex installation and settings stay in place.

## Linux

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

## How the Linux launcher works

The launcher starts a local Codex app server and relays the terminal connection over a private Unix socket. Session traffic passes through the launcher. It uses message deltas and tool lifecycle events to draw the streams. The main agent gets at least one third of the width. Available child agents use the remaining regions. The animation depends on what your CLI emits. Explicit `--remote` and `--no-daemon` launches bypass the local relay.

A completed answer replaces the code in randomly selected cells. Large responses may take time to finish scrolling. The ordinary Codex transcript remains available. Selecting the Matrix syntax theme alone in the regular CLI only changes highlighting.

## Remove on Linux

Close the launcher. Remove the installed launcher, data directory and theme listed below. Check the paths first, especially if you have customized them.

- `~/.local/bin/codex-matrix`
- `~/.local/share/codex-matrix/`
- `$CODEX_HOME/themes/Matrix.tmTheme` (defaults to `~/.codex/themes/Matrix.tmTheme`)

## Credits

Independent project. No affiliation with OpenAI or the filmmakers. The bundled VGA font is adapted from the Linux console VGA font. Its copyright and permission notice are in [FONT-LICENSE.txt](FONT-LICENSE.txt).
