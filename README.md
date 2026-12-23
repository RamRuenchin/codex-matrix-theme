# Agent Matrix

[简体中文](README.zh-CN.md)

One unified Matrix-style desktop interface for **Codex CLI**, **Claude Code**, **Antigravity CLI (`agy`)**, and **OpenCode**.

Green VGA pixel text on pure black. Agent Matrix draws everything itself — transcript, composer, status bar, menus, pickers, and approval dialogs — so every coding harness looks and behaves the same. While an agent works, its reply and up to three parallel subagent lanes scroll as Matrix digital rain, then scattered cells clear to reveal the horizontal answer in place.

> **Upgrading from Codex Matrix (`v1.0.0`)?**
> `v2.0.0` replaces the terminal-wrapped Codex-only launcher with a standalone app built on the [Agent Client Protocol (ACP)](https://agentclientprotocol.com/). Your installed CLIs, logins, plans, and settings stay untouched. The original `v1.0.0` terminal launcher remains archived at tag `v1.0.0`.

![Agent Matrix demo](demo/codex-matrix.png)

## Supported harnesses

| Harness | Command | How Agent Matrix connects |
|---|---|---|
| **Codex CLI** | `matrix-codex` / `matrix codex` | `@agentclientprotocol/codex-acp` → your installed `codex` |
| **Claude Code** | `matrix-claude` / `matrix claude` | `@agentclientprotocol/claude-agent-acp` → your installed `claude` |
| **Antigravity CLI** | `matrix-agy` / `matrix agy` | Built-in `agy acp` (+ subagent transcript follower) |
| **OpenCode** | `matrix-opencode` / `matrix opencode` | Built-in `opencode acp` |

Any other CLI with an ACP server can be added in one line in [`desktop/agents.js`](desktop/agents.js).

## Install

Requires **Node.js 22.12+** with `npm`, plus whichever CLIs you want to use (signed in once in a normal terminal).

| OS | Install | Launch (from your project folder) | Status |
|---|---|---|---|
| **Linux** | `bash install.sh` | `matrix-codex`, `matrix-claude`, `matrix-agy`, `matrix-opencode` (or `matrix <harness>`) | Tested |
| **macOS** | `bash install.sh` | `matrix-codex`, `matrix-claude`, `matrix-agy`, `matrix-opencode` (or `matrix <harness>`) | Untested preview |
| **Windows** | `install-windows.cmd` | `matrix.cmd <codex\|claude\|agy\|opencode>` | Untested preview |

```sh
git clone https://github.com/RamRuenchin/agent-matrix.git
cd agent-matrix
bash install.sh
```

The installer downloads pinned dependencies and the Electron runtime into `desktop/` (skipping optional bundled CLI binaries so it reuses your installed CLIs, ~380 MB total), runs `node desktop/test.js`, and creates launchers in `~/.local/bin` without overwriting existing ones. On Linux desktops that restrict unprivileged user namespaces, `desktop/setup.js` links an existing root-owned `/opt/google/chrome/chrome-sandbox` helper instead of disabling Electron's sandbox.

## Using it

- **Composer:** `Enter` sends, `Shift+Enter` adds a newline, `Up`/`Down` recall earlier prompts, `Esc` cancels the active turn.
- **Slash commands (`/` or `$`):** shows the tool's own commands and skills alongside Agent Matrix's built-in commands:
  - `/model`, `/effort`, `/mode`, `/fast`, `/options` — change session settings
  - `/sessions` / `/resume` — resume an earlier conversation in the current folder
  - `/new` / `/clear` / `/reset` — start a fresh conversation
  - `/exit` / `/quit` — close the window
- **Status bar:** shows harness, model, effort, permission mode, context window usage, plan limits (when reported), and cost. Click model, effort, or mode to switch them.
- **Transcript:** thinking is shown in full; tool calls start expanded showing the command/script, file diff, and output (click to collapse/expand); click a subagent (`»`) to expand its inner messages and tool calls.
- **Approvals:** permission prompts open a modal dialog showing the command or diff and the tool's own choices (`Esc` refuses).

## Controls

| Key | Action |
|---|---|
| `PgUp` / `PgDn` | Scroll transcript up or down by one screen |
| `F1` | Hide or restore the status bar and expand streams to full height |
| `F2` | Toggle fullscreen |
| `F3` | Toggle uniform green vs. random Matrix shades (5 newest letters stay bright) |
| `F4` | Toggle retro square-wave sound effects |
| `F5` | Choose Automatic or up to three subagent lanes |
| `F6` | Switch between vertical and horizontal scrolling |
| `F7` | Toggle Matrix streams on/off |
| `F8` | Exit Matrix and continue the current session in the original CLI |

Typing, clicking, or scrolling back in the transcript skips the reveal immediately.

## Architecture

- [`desktop/main.js`](desktop/main.js) — spawns the selected harness over stdio JSON-RPC ([`rpc.js`](desktop/rpc.js), [`agents.js`](desktop/agents.js)) and bridges only scoped session calls in the launch folder.
- [`desktop/session.js`](desktop/session.js) — normalizes ACP updates (messages, thinking, tool calls, diffs, subagent child sessions, usage, quota, commands) into one model.
- [`desktop/view.js`](desktop/view.js) & [`desktop/stream.js`](desktop/stream.js) — renders the transcript, pickers, approvals, and Matrix rain/reveal canvas.
- [`desktop/agy-subagents.js`](desktop/agy-subagents.js) — follows Antigravity's subagent transcripts and emits them as standard ACP child sessions.

Run `node desktop/test.js` to execute the offline test suite (which replays scrubbed ACP logs from Codex, Claude Code, and Antigravity).

## Remove

Close the window and delete the cloned folder plus `~/.local/bin/matrix*`. Your CLIs and their settings remain untouched.

## Credits and licenses

Independent project with no affiliation with OpenAI, Anthropic, Google, OpenCode, or the filmmakers. The bundled VGA font is covered by [FONT-LICENSE.txt](FONT-LICENSE.txt); see [COPYING.md](COPYING.md).
