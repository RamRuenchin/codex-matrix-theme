# Agent Matrix

[English](README.md)

面向 **Codex CLI**、**Claude Code**、**Antigravity CLI (`agy`)** 与 **OpenCode** 的统一黑客帝国风格桌面界面。

纯黑背景配绿色 VGA 点阵字体。Agent Matrix 自行绘制整个界面——对话记录、输入框、状态栏、命令菜单、选择器与权限确认弹窗——因此所有编码助手的外观与操作方式完全一致。助手工作时，主回复与最多三条并行子代理流会以黑客帝国数字雨形式滚动，完成后随机格点清屏并原地揭示最终回答。

> **从 Codex Matrix (`v1.0.0`) 升级？**
> `v2.0.0` 用基于 [Agent Client Protocol (ACP)](https://agentclientprotocol.com/) 的独立桌面应用取代了旧版仅包装 Codex 终端的启动器。你原有的 CLI、登录态、套餐与配置完全不受影响。旧版终端启动器保留在 `v1.0.0` 标签中。

![Agent Matrix 演示](demo/codex-matrix.png)

## 支持的编码助手

| 助手 | 启动命令 | 连接方式 |
|---|---|---|
| **Codex CLI** | `matrix-codex` / `matrix codex` | `@agentclientprotocol/codex-acp` → 本机已安装的 `codex` |
| **Claude Code** | `matrix-claude` / `matrix claude` | `@agentclientprotocol/claude-agent-acp` → 本机已安装的 `claude` |
| **Antigravity CLI** | `matrix-agy` / `matrix agy` | 内置 `agy acp`（含子代理日志实时读取） |
| **OpenCode** | `matrix-opencode` / `matrix opencode` | 内置 `opencode acp` |

其他支持 ACP 的命令行助手也可以在 [`desktop/agents.js`](desktop/agents.js) 中用一行配置接入。

## 安装

需要 **Node.js 22.12+** 与 `npm`，以及你希望使用的 CLI（需先在普通终端里完成一次登录）。

| 系统 | 安装 | 启动（在项目目录下运行） | 状态 |
|---|---|---|---|
| **Linux** | `bash install.sh` | `matrix-codex`、`matrix-claude`、`matrix-agy`、`matrix-opencode`（或 `matrix <助手>`） | 已实测 |
| **macOS** | `bash install.sh` | `matrix-codex`、`matrix-claude`、`matrix-agy`、`matrix-opencode`（或 `matrix <助手>`） | 预览（未实测） |
| **Windows** | `install-windows.cmd` | `matrix.cmd <codex\|claude\|agy\|opencode>` | 预览（未实测） |

```sh
git clone https://github.com/RamRuenchin/agent-matrix.git
cd agent-matrix
bash install.sh
```

安装脚本会将锁定版本的依赖与 Electron 运行时下载到 `desktop/`（跳过可选的重复内置 CLI，直接复用你本机已安装的 CLI，约 380 MB），运行 `node desktop/test.js`，并在 `~/.local/bin` 创建启动命令（不覆盖已有文件）。在限制非特权用户命名空间的 Linux 桌面上，`desktop/setup.js` 会复用系统中已有的 `/opt/google/chrome/chrome-sandbox`，不会关闭 Electron 沙箱。

## 使用方式

- **输入框：** `Enter` 发送，`Shift+Enter` 换行，`↑`/`↓` 翻阅历史输入，`Esc` 中断当前回合。
- **斜杠命令（`/` 或 `$`）：** 同时显示助手自身的命令/技能以及 Agent Matrix 内置命令：
  - `/model`、`/effort`、`/mode`、`/fast`、`/options` — 切换模型、推理强度、权限模式等选项
  - `/sessions` / `/resume` — 恢复当前目录下的历史会话
  - `/new` / `/clear` / `/reset` — 清空并开始新会话
  - `/exit` / `/quit` — 关闭窗口
- **状态栏：** 显示助手名称、模型、推理强度、权限模式、上下文占用、套餐额度（若上报）与费用；点击模型、强度或模式即可切换。
- **对话记录：** 完整显示思考过程；工具调用默认展开显示命令/脚本、文件差异与输出（点击可折叠/展开）；点击子代理（`»`）可展开其内部消息与工具调用。
- **权限确认：** 需要批准时弹出确认框，展示命令或差异以及助手提供的选项（`Esc` 拒绝）。

## 快捷键

| 快捷键 | 功能 |
|---|---|
| `PgUp` / `PgDn` | 按屏上下滚动对话记录 |
| `F1` | 隐藏或恢复状态栏，并将字符流铺满窗口 |
| `F2` | 切换全屏 |
| `F3` | 切换纯绿与随机深浅绿（最新 5 个字符保持高亮） |
| `F4` | 开关复古方波音效 |
| `F5` | 选择自动或最多 3 条子代理流 |
| `F6` | 切换纵向 / 横向滚动 |
| `F7` | 开关黑客帝国字符流效果 |
| `F8` | 退出 Matrix 界面并在原终端 CLI 中继续当前会话 |

输入、点击或向上滚动对话记录会立即跳过揭示动画。

## 卸载

关闭窗口，删除仓库目录及 `~/.local/bin/matrix*` 即可。不会影响原有 CLI 及任何配置。

## 致谢与许可

独立项目，与 OpenAI、Anthropic、Google、OpenCode 及电影制片方无关。内置 VGA 字体许可见 [FONT-LICENSE.txt](FONT-LICENSE.txt)，其余见 [COPYING.md](COPYING.md)。
