# Build Matrix for your coding assistant

Copy the entire block below into a coding agent that can work on your computer. Change the first line if you know which assistant you want to run. You can leave the computer details on automatic detection.

The **target** is the assistant you want inside Matrix. The agent doing the programming can be different. For example, you can ask Codex to build a Matrix launcher for Claude Code on Windows, or ask Claude Code to adapt it for a local model on Linux.

This is a prompt for building a port. The bundled launchers currently target Codex CLI. Other tools expose different events, so the prompt includes a fallback for each missing capability.

## Copy this prompt

```text
Target coding assistant or harness = auto-detect
Computer, OS, architecture, shell and display = auto-detect
Reference = https://github.com/RamRuenchin/codex-matrix-theme
Preferred command = <target>-matrix
Language for setup instructions = the language I use with you

Build and test a working Matrix-style launcher for my target on this computer.
Implement it in a separate directory. Keep going through installation and a
launch test where permitted. Leave my usual assistant, settings, credentials,
key bindings and projects intact. I want to be able to use both commands.

The experience

I open one black terminal in a project and type normally. While the assistant
works, its public activity becomes a continuous stream of green pixel letters.
The newest letter enters at the bottom right. When the answer is ready, the
code disappears in scattered cells and the readable answer emerges in place.
Keep the screen quiet. No dashboard, splash, decorative panels or fake code.

1. Discover the actual machine and target

- Inspect the current workspace, installed executable, version and help,
  operating system, CPU architecture, shell, display and available runtime.
  Check the target's current documentation before relying on an integration.
  If several assistants are installed and I have not chosen one, ask which
  one to wrap. Use the target I named even if you are a different assistant.
- If the reference is accessible, inspect README.md, desktop/bridge.js,
  desktop/stream.js, desktop/view.js and desktop/delegation.js. Respect
  COPYING.md, FONT-LICENSE.txt and dependency licenses. If the reference is
  unavailable, use this specification. Never require Codex for another target.
- Identify which public events are available for turns, messages, tools,
  approvals, subagents, cancellation and final answers. Check the difference
  between partial text and completed snapshots. Do not invent API names.
  Give me a short implementation summary, then build it.

2. Pick the smallest integration that works

- For a CLI with an official event API, SDK, hooks or structured stream,
  keep one real interactive session. Feed its supported events to the display.
  Prefer a PTY and a supported event channel for that same session. Never
  send my prompt twice to obtain both terminal output and events.
- For a terminal-only CLI, use a real terminal emulator and PTY. Preserve
  input, resize, Ctrl+C, scrollback, Unicode, paste, colors and alternate
  screens. Use reliable public progress markers if present. If you cannot
  distinguish progress from a final reply, keep normal output visible and
  animate only confirmed activity. Do not guess completion from silence.
- For an IDE or GUI, use its supported extension or plugin interface.
  If no suitable interface exists, explain that limit and implement the
  closest supported companion using explicit input or a documented export.
- For an API or local model, consume the official streaming response once,
  retaining the authoritative final text. Use existing authentication.
  Do not add shell execution or agent permissions to a text-only model.
- Use a thin adapter between the target and the renderer. Normalize only
  events the target provides. Track session, turn, agent and message IDs.
  Exclude private reasoning, hidden instructions, secrets and unrelated
  sessions. Treat output as data. Never execute text to render it.
- Preserve approval prompts, login screens, errors and permission boundaries.
  Immediately uncover the real interface when a decision is needed. Keep
  everything local except the target's normal service calls. If a local
  bridge is necessary, use private IPC or authenticated loopback with a
  fresh token per launch. Never log tokens or write transcripts by default.

3. Fit the platform

- Reuse a suitable existing stack. For a graphical desktop, Electron with
  xterm.js, Canvas and node-pty is one option. A native toolkit is fine.
  Keep terminal input responsive independently of animation speed.
- Windows: check ConPTY, executable vs npm shim, spaces in paths, PowerShell
  and cmd. Use argument arrays and avoid inserting prompts into shell commands.
- macOS: match Apple silicon or Intel binaries, support Command+C/V for
  selection and paste, and handle system function-key conflicts.
- Linux or BSD: check the PTY, display server and audio backend. Use a
  supported sandbox. Never disable sandboxing to get the app to start.
- WSL, SSH, containers and other split environments: determine where the
  terminal, project and assistant actually run. Keep paths, authentication
  and child processes on the correct side of that boundary.
- On a headless or low-power system, use a terminal-native renderer with
  an alternate screen and supported color depth. Honor the user's terminal
  font and size. Fall back to a bright cursor instead of glow. Allow silent
  operation. Restore the screen and cursor on exit. On other systems, probe
  equivalent capabilities and document anything unavailable.

4. Draw the stream

- Use pure black #000000 throughout, including the prompt and message rows.
  Use a legible 1990s VGA-style monospace font with Unicode fallback. Keep
  input, status, answers and activity the same size. On desktops start at
  32 logical pixels, switching to 48 at 1450 by 600 or larger. Fit small
  screens without clipping. Keep normal text bright green #65ff9d.
- Keep the prompt and final answer horizontal. Lay intermediate text down
  columns, reading top to bottom, then left to right. Right-align the whole
  sequence so even the very first letter sits at the bottom right. Preserve
  spaces, paragraph breaks and code indentation. Wrap at the column height,
  never at each word. Use column pitch about 0.75 times font size and row
  height about one font size. Offer horizontal row-major scrolling too.
- Example with two columns and three rows, ignoring the gutter:
      A D       B E
      B E  ->   C F
      C F       D G
  G arrives, A leaves, and every other character advances by one position.
  Before the grid fills, pad its beginning with empty cells. Preserve content
  across tool changes, new paragraphs, window resizes and direction switches.
- Queue actual characters. Aim for roughly 60 character steps per second per
  active stream, using elapsed time so a fast monitor does not double speed.
  Bound the visual history and keep the complete transcript separately.
  Do not loop old text, fabricate symbols or add artificial scrolling.
- Assign each character a stable random shade when it arrives. Use #0c7547,
  #129b59, #22bf71, #39e786, #65ff9d and #c5ffdf with respective probabilities
  11%, 22%, 32%, 21%, 11% and 3%. The five newest visible non-space letters
  glow brightest in pale mint #e6fff3. Keep glyph shapes unchanged.
- After 450 ms without text, pulse a small green underscore at the insertion
  point every 1.1 seconds while that agent is working. Stop on new data,
  completion or interruption. No idle sound, fake progress or extra letters.
- Use quiet electronic ticks on actual typing and newly displayed characters.
  Do not tick for redraws, resizing or clipboard contents. Include mute.

5. Preserve interaction and agent behavior

- Keep the native prompt, history, settings, completions, skills, shortcuts,
  approvals and cancellation usable. On selection, use bright mint #d6ffe6
  and an underline on black. Check both arrow directions. Keep native menus
  visible above the stream, including slash and dollar menus if supported.
- In hidden mode use the entire window during work with an empty draft.
  Typing opens just the composer. Clearing or submitting the draft restores
  the full stream. Keep wrapped status lines hidden. Never hide approvals.
- If I request delegation, prefer the target's native subagents. Use an
  external agent plugin only if I explicitly request it. Keep the choice
  scoped to that request. If unavailable, tell me. Never invent agents.
- Keep the main stream at least one third of the width. Show up to three
  direct child streams without borders. Let me choose which to display.
  Changing visibility must not cancel a job. If only aggregate events exist,
  use one stream. Ignore background title generation and unrelated turns.

6. Reveal the answer

- While generating, show public answer fragments as part of the stream.
  Reconcile deltas with the completed message without duplicating text.
  Use the full completed answer as authoritative, including any missing tail.
- When the main answer is complete, immediately discard only the animation
  backlog. Keep the full answer available for reading and copying. Freeze the
  current stream and lay out the horizontal answer before revealing it.
- Compute duration in milliseconds as min(2000, round(250 + 30 * sqrt(N))),
  where N counts characters in the full final answer, excluding activity.
  Give each visible cell one random start time between 0 and duration minus
  130 ms. At that time clear the old cell, wait 130 ms, then uncover the
  answer at that same position. Reveal across all visible paragraphs at once.
  Keep empty areas black. Avoid a final burst of leftover text.
- Typing, clicking or scrolling immediately completes the transition and
  preserves the original input action. Long replies remain scrollable.
  Interrupted turns and errors return to the ordinary terminal immediately.

7. Controls

Use these defaults where available. Remap conflicts and document equivalents.
F11             Toggle fullscreen
Ctrl+Shift+H    Hide or restore status and other interface details
Ctrl+Shift+M    Toggle vertical and horizontal streams
Ctrl+Shift+B    Toggle uniform green while retaining the five bright letters
Ctrl+Shift+A    Choose visible agents when supported
Ctrl+Shift+S    Toggle sound
Ctrl+Shift+R    Switch between effects and the ordinary interface
Ctrl+Shift+C/V  Copy selection or paste

8. Install, verify and hand off

- Provide a per-user installer, a launcher that preserves the current project
  directory, dependency versions, and removal instructions. Keep credentials,
  machine-specific paths and recordings out of distributable files. Do not
  overwrite an existing launcher. On exit stop only processes you started.
- Test the grid example, a delayed event, a partial answer with a missing
  tail, duplicate events, an unrelated title turn, a cancelled turn, a
  permission request, a long answer, and a resize during the reveal.
  Simulated fixtures belong in tests only.
- Verify a clean launch, actual keystrokes, menus, copy/paste, a path with
  spaces, hidden mode with an empty and a multiline draft, and return to the
  original interface. Test a harmless live request if authorized. Ask first
  before an extra paid run or launching delegated jobs for testing.
- Give me the exact install, launch, update and uninstall commands for my
  machine. List what was verified live, what used fixtures, and any remaining
  gaps. Never claim an OS or harness was tested solely because it compiled.
```

## Try the result

For a quick visual check, send this to the adapted launcher.

> Write a short story about a terminal that receives tomorrow's weather. Use three paragraphs and finish with the word END. Do not run commands or edit files.

During generation, toggle the status area, type a draft, then erase it. The stream should reclaim the whole screen. Scroll during the reveal and check that the complete story, including **END**, is available.
