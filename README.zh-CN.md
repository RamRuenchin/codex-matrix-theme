# Codex Matrix Theme

[English](README.md) · 简体中文

为 OpenAI Codex CLI 换上《黑客帝国》风格的动态主题。Codex 工作时，绿色字符从右下角涌出，并行运行的子智能体各有一条独立的字符流。你还可以开启复古音效。任务完成后，代码雨逐渐散去，露出完整回答。

主题通过独立的 Electron 启动器运行，支持 **Linux、Windows 和 macOS**，沿用你现有的 Codex 账号和设置。

> [!WARNING]
> **尚未在 macOS 上测试。** 安装程序和应用均未在 Mac 上测试。使用 Intel 处理器和 Apple 芯片的 Mac 在安装、快捷键、音频和全屏显示方面可能有所不同。

[下载 ZIP](https://github.com/RamRuenchin/codex-matrix-theme/archive/refs/heads/main.zip) · [Linux](#linux) · [Windows](#windows) · [macOS](#macos) · [快捷键](#快捷键)

[![Codex Matrix 终端中的绿色字符流](demo/codex-matrix.png)](https://github.com/RamRuenchin/codex-matrix-theme/blob/main/demo/codex-matrix.mp4)

[观看 53 秒演示视频](https://github.com/RamRuenchin/codex-matrix-theme/blob/main/demo/codex-matrix.mp4) · [下载 MP4（8 MB）](https://raw.githubusercontent.com/RamRuenchin/codex-matrix-theme/main/demo/codex-matrix.mp4)

## 使用其他编程助手或操作系统

**[复制完整的编程提示词](VIBE-CODING-PROMPT.md#copy-this-prompt)**，交给编程智能体，并告诉它你想为哪款助手添加这个界面。它可以据此构建适合你自己环境的版本。提示词涵盖桌面应用、纯终端系统、WSL、SSH、IDE 和本地模型。可实现的效果取决于助手提供哪些事件。

如果你的智能体能读取本仓库，可以直接粘贴以下简短提示词。

```text
请阅读 https://github.com/RamRuenchin/codex-matrix-theme/blob/main/VIBE-CODING-PROMPT.md
按照其中的构建提示词，为我在这台电脑上使用的编程助手制作一个独立启动器。
先检测我的系统。如果无法确定我要用哪款助手，请先问我。
然后构建并测试启动器，保留我现有的环境和配置。
```

## 安装前的准备

1. 安装带 npm 的 [Node.js](https://nodejs.org/) 22.12 或更高版本和 [Codex CLI](https://developers.openai.com/codex/cli/)，然后登录 Codex。打开一个新终端，确认 `node -v`、`npm -v` 和 `codex --version` 均可运行。
2. 将整个 ZIP 压缩包解压到打算长期保留的目录，在该目录中打开终端。请将 `MatrixVGA.ttf` 保留在 `desktop` 的上一级目录中。
3. 以普通用户身份执行以下步骤。安装程序会从 npm 和 GitHub 下载依赖。重新安装会替换 `desktop/node_modules`，请先关闭 Matrix。

已在 Linux 上使用 Codex CLI 0.179.0 测试。Windows 和 macOS 版本处于预览阶段，仍待在相应平台上进行原生测试。应用依赖实验性的 Codex app-server 接口。

### Linux

请使用带图形桌面的 Linux 系统。构建终端模块需要 Python 3、Make 和 C++ 编译器。在 Ubuntu 或 Debian 上，如有需要，可用以下命令安装构建工具。

```sh
sudo apt install build-essential python3
```

在解压目录中安装并运行。

```sh
bash install.sh
bash codex-matrix
```

如果系统限制用户命名空间，安装程序可以使用系统中已有的、归 root 所有的 Google Chrome 沙箱辅助程序 `/opt/google/chrome/chrome-sandbox`。安装程序会保留现有系统权限。若 Electron 报告沙箱错误，请检查所用发行版对 Electron 沙箱的支持情况。

### Windows

在 Windows 11 上使用 PowerShell 和 x64 或 ARM64 版 Node.js。请确保 PATH 中有原生的 `codex.exe`，或通过 npm 按标准方式全局安装 `@openai/codex`。

```powershell
.\\desktop\\install-windows.cmd
.\\desktop\\codex-matrix.cmd
```

要在其他项目中使用，请在项目目录打开 PowerShell，运行 `& "C:\path to extracted folder\desktop\codex-matrix.cmd"`。请将示例路径替换为实际路径。

### macOS

**尚未在 macOS 上测试。** 以下步骤供预览测试使用。在搭载 Apple 芯片或 Intel 处理器的 Mac 上打开“终端”，使用与处理器架构匹配的 Node.js。

```sh
bash desktop/install-macos.sh
bash codex-matrix
```

### 在 Linux 或 macOS 的项目目录中启动

如果同名命令尚未被占用，安装程序会创建 `~/.local/bin/codex-matrix`。进入项目目录后，如果 PATH 中包含 `~/.local/bin`，直接运行 `codex-matrix`，否则运行 `~/.local/bin/codex-matrix`。

**从旧版 Linux 启动器升级？** 安装程序会保留已有命令。运行 `bash "/absolute/path/to/extracted/folder/codex-matrix"` 即可试用新版。若要永久切换，请先备份并移走旧命令，再重新运行安装程序。跨平台应用无需 GTK 或旧版 Python 启动器。独立的 `Matrix.tmTheme` 主题文件可选，安装程序会保留你平时使用的 Codex 主题。

## 快捷键

| 按键 | 功能 |
| --- | --- |
| F11 | 切换全屏模式。在 macOS 上可尝试 Fn+F11。 |
| Ctrl+Shift+H | 隐藏或恢复状态信息。输入框为空时，字符流占满整个窗口。开始输入后，输入框会重新出现。 |
| Ctrl+Shift+M | 切换纵向和横向字符流。 |
| Ctrl+Shift+B | 在统一的绿色和随机深浅的绿色之间切换。最新的五个字符始终高亮。 |
| Ctrl+Shift+A | 选择自动模式，或手动选择最多三个直属子智能体。 |
| Ctrl+Shift+S | 开启或关闭打字和活动音效。 |
| Ctrl+Shift+R | 在视觉特效和底层终端之间切换。 |
| Ctrl+Shift+C / V | 复制选中内容或粘贴。 |

输入 `$` 查看技能，输入 `/` 查看命令。当前选中行带有亮薄荷绿色下划线。活动暂停时，绿色小光标会闪烁。终端和字符流默认使用 32 像素字号。窗口宽度达到 1450 像素且高度达到 600 像素时，字号会增至 48 像素。

主智能体完成本轮任务后，回答立即开始显现。显示 25 个字符约需 0.4 秒，长回答最多需要 2 秒。输入文字或滚动即可跳过动画。完整回答会保留在终端历史记录中。

## 子智能体

让 Codex 启动子智能体，即可看到各自独立的字符流。主智能体至少占窗口宽度的三分之一。具体显示哪些活动，取决于你使用的 Codex 版本发出的事件。

Matrix 默认请求使用 Codex 原生子智能体。在支持此功能的会话中，普通请求会禁用 CLI Subagents 插件。若要为某一次请求启用该插件，请以 **Use CLI Subagents** 开头，或选择 CLI Subagents 技能。使用前需安装该插件。下一次普通请求会恢复使用原生子智能体。启动器通过文本匹配来判断你的选择，请明确写出上述短语。外部插件任务可能只会在主字符流中显示工具活动。

## 本地运行与卸载

Matrix 在当前工作目录运行 Codex 终端，通过本机回环地址上的 WebSocket 转发与 app-server 的连接，每次启动都会生成随机令牌。Matrix 会为会话添加任务委派说明。你的提示词、工具活动和回答都会经过这个本地进程。Codex 使用你现有的账号和权限。隐藏状态文字不会改变权限。请仔细核对审批请求，避免录下敏感信息。

要卸载，请关闭 Matrix 并删除解压目录。仅当 `~/.local/bin` 中的启动器指向该目录时，才将它一并删除。原有的 Codex 安装和配置会保留。

本项目独立开发，与 OpenAI 或电影制作方无关联。请参阅[复制条款](COPYING.md)和 [VGA 字体许可证](FONT-LICENSE.txt)。
