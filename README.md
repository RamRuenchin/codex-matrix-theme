# Codex Matrix Theme

English · [简体中文](README.zh-CN.md)

Watch OpenAI Codex CLI work in a live Matrix theme. Green characters flow from the bottom right as Codex works, with separate streams for parallel subagents and optional retro sound effects. When the task finishes, the digital rain clears to reveal the answer.

The theme runs in a separate Electron launcher for **Linux, Windows and macOS**. It uses your existing Codex account and settings.

> [!WARNING]
> **Untested on macOS.** The installer and app have not been tested on a Mac. Installation, keyboard shortcuts, audio and fullscreen behavior may differ on Intel and Apple silicon.

[Download ZIP](https://github.com/RamRuenchin/codex-matrix-theme/archive/refs/heads/main.zip) · [Linux](#linux) · [Windows](#windows) · [macOS](#macos) · [Shortcuts](#shortcuts)

[![Green characters streaming across the Codex Matrix terminal](demo/codex-matrix.png)](https://github.com/RamRuenchin/codex-matrix-theme/blob/main/demo/codex-matrix.mp4)

[Watch the 53-second demo](https://github.com/RamRuenchin/codex-matrix-theme/blob/main/demo/codex-matrix.mp4) · [Download the MP4 (8 MB)](https://raw.githubusercontent.com/RamRuenchin/codex-matrix-theme/main/demo/codex-matrix.mp4)

## Use another coding assistant or operating system

**[Copy the detailed vibe coding prompt](VIBE-CODING-PROMPT.md#copy-this-prompt)** to build a version for your own setup. Give it to a coding agent and name the assistant you want to wrap. It covers desktop apps, terminal-only systems, WSL, SSH, IDEs and local models. Available effects depend on the events your assistant exposes.

If your agent can read this repository, paste this short version to get started.

```text
Read https://github.com/RamRuenchin/codex-matrix-theme/blob/main/VIBE-CODING-PROMPT.md
and follow its build prompt for my coding assistant on this computer.
Detect my system, ask which assistant to wrap if unclear, then build and
test a separate launcher. Keep my existing setup intact.
```

## Before installing

1. Install [Node.js](https://nodejs.org/) 22.12 or newer with npm and [Codex CLI](https://developers.openai.com/codex/cli/). Sign in to Codex. Check that `node -v`, `npm -v` and `codex --version` work in a fresh terminal.
2. Extract the entire ZIP to a permanent folder. Open a terminal in that folder. Keep `MatrixVGA.ttf` one level above `desktop`.
3. Follow the steps below as a normal user. The installers download dependencies from npm and GitHub. Reinstalling replaces `desktop/node_modules`. Close Matrix before reinstalling.

Tested on Linux with Codex CLI 0.179.0. Windows and macOS are preview targets. Native testing on those systems is still pending. The app depends on the experimental Codex app-server interface.

### Linux

Use a graphical Linux desktop with Python 3, Make and a C++ compiler for the terminal module. On Ubuntu or Debian, install the build tools if needed.

```sh
sudo apt install build-essential python3
```

Install and run from the extracted folder.

```sh
bash install.sh
bash codex-matrix
```

On systems that restrict user namespaces, the installer can use the existing root-owned Google Chrome sandbox helper at `/opt/google/chrome/chrome-sandbox`. It leaves system permissions unchanged. If Electron reports a sandbox error, check your distribution's Electron sandbox support.

### Windows

Use PowerShell on Windows 11 with x64 or ARM64 Node.js. Use a native `codex.exe` on PATH or the standard global npm installation of `@openai/codex`.

```powershell
.\\desktop\\install-windows.cmd
.\\desktop\\codex-matrix.cmd
```

To work in another project, open PowerShell there and run `& "C:\\path to extracted folder\\desktop\\codex-matrix.cmd"` with your own path.

### macOS

**Untested on macOS.** These steps are provided for preview testing. Use Terminal on Apple silicon or Intel with a matching Node.js architecture.

```sh
bash desktop/install-macos.sh
bash codex-matrix
```

### Launch from a project on Linux or macOS

The installer adds `~/.local/bin/codex-matrix` if that name is free. From your project directory, run `codex-matrix` if that directory is on PATH, or `~/.local/bin/codex-matrix` otherwise.

**Upgrading from the old Linux launcher?** Existing commands are preserved. Run `bash "/absolute/path/to/extracted/folder/codex-matrix"` to try the new copy. To switch permanently, back up your previous command and move it out of the way before rerunning the installer. The shared app needs neither GTK nor the old Python launcher. The standalone `Matrix.tmTheme` is optional and the installer leaves your regular Codex theme alone.

## Shortcuts

| Key | Action |
| --- | --- |
| F11 | Toggle fullscreen. Try Fn+F11 on macOS. |
| Ctrl+Shift+H | Hide or restore status information. An empty prompt gives the stream the whole window. Typing brings the prompt back. |
| Ctrl+Shift+M | Switch between vertical and horizontal flow. |
| Ctrl+Shift+B | Toggle uniform green and random shades. The newest five letters stay bright. |
| Ctrl+Shift+A | Choose automatic selection or up to three direct subagents. |
| Ctrl+Shift+S | Toggle typing and activity sounds. |
| Ctrl+Shift+R | Switch between the visual effects and the underlying terminal. |
| Ctrl+Shift+C / V | Copy selection or paste. |

Type `$` for skills and `/` for commands. The active row is underlined in bright mint. A small green cursor pulses during pauses. The terminal and stream use 32 px text, rising to 48 px in windows at least 1450 × 600.

The reveal starts as soon as the main turn completes. It takes about 0.4 seconds for 25 characters and up to 2 seconds for long answers. Type or scroll to skip it. The complete answer remains in terminal history.

## Subagents

Ask Codex to spawn subagents to see independent streams. The main agent keeps at least one third of the width. Activity depends on the events your version of Codex emits.

Matrix requests native Codex subagents by default. On supported threads it disables the CLI Subagents plugin for ordinary turns. To opt in for one request, start it with **Use CLI Subagents** or select the CLI Subagents skill. This requires the plugin to be installed. The next ordinary request returns to native delegation. The launcher uses text matching for this choice, so use explicit wording. External plugin jobs may only show tool activity in the main stream.

## Local operation and removal

Matrix runs the Codex terminal in your current working directory and relays its app-server connection through a local loopback WebSocket with a random per-launch token. It adds delegation guidance to Matrix threads. Your prompts, tool activity and answers pass through this local process. Codex uses your existing account and permissions. Hidden status text does not change permissions. Review approvals and avoid recording sensitive material.

To uninstall, close Matrix, remove the extracted directory and remove the launcher in `~/.local/bin` only if it points to that directory. Your regular Codex installation and configuration remain in place.

Independent project. No affiliation with OpenAI or the filmmakers. See [copying terms](COPYING.md) and the [VGA font license](FONT-LICENSE.txt).
