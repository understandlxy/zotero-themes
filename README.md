<p align="center"><img src="addon/theme.svg" width="80" alt=""></p>

<h1 align="center">Zotero Themes</h1>

<p align="center">
  <a href="https://github.com/understandlxy/zotero-themes/releases"><img src="https://img.shields.io/github/v/release/understandlxy/zotero-themes" alt="最新正式版"></a>
  <a href="https://github.com/understandlxy/zotero-themes/releases"><img src="https://img.shields.io/github/release-date/understandlxy/zotero-themes" alt="最新正式版发布日期"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/understandlxy/zotero-themes" alt="MIT 许可证"></a>
  <a href="https://github.com/understandlxy/zotero-themes/releases"><img src="https://img.shields.io/github/downloads/understandlxy/zotero-themes/total" alt="GitHub 累计下载量" title="GitHub 累计下载量"></a>
  <a href="https://zotero-chinese.com/plugins/understandlxy/zotero-themes"><img src="https://zotero-chinese.com/badges/listed.svg" alt="Zotero 中文社区 · 已收录"></a>
  <a href="addon/manifest.json"><img src="https://img.shields.io/badge/Zotero-10%E2%80%9311-CC2936" alt="兼容 Zotero 10–11" title="声明兼容 Zotero 10–11，已在 Windows 上测试 Zotero 10.0.11 和 11.0"></a>
</p>

<p align="center">从六款内置主题中挑选，或用喜欢的颜色创建自己的 Zotero 主题。<br>Choose from six built-in themes or turn a favorite color into your own Zotero theme.</p>

<p align="center">
  <a href="https://github.com/understandlxy/zotero-themes/releases/latest">下载 XPI · Download</a> ·
  <a href="#安装与使用">安装与使用</a> ·
  <a href="#创建自己的主题">自定义主题</a> ·
  <a href="#english">English</a> ·
  <a href="LICENSE">MIT</a>
</p>

![浅海蓝主题和隔行浅色列表在 Zotero 文库中的效果](docs/library-blue.png)

*浅海蓝 · 隔行浅色。文库、阅读器和笔记截图来自 Windows 版 Zotero 10.0.11，使用演示资料。设置截图来自 Zotero 11.0，取色笔示例使用 Zotero Themes 1.1.35，其余设置截图使用 1.1.29。*

## 安装与使用

1. 从 [最新版本](https://github.com/understandlxy/zotero-themes/releases/latest) 下载以 `.xpi` 结尾的文件。
2. 在 Zotero 10 或 11 中打开「工具 → 插件」，点击齿轮，选择「从文件安装插件」，选中下载的 XPI。已安装的用户也可以在齿轮菜单里选择「检查更新」。
3. 打开「设置 → Zotero Themes」。展开「文库外观」调整主题和列表，展开「插件图标」查看或关闭卡通图标。设置立即生效。

从 1.1.37 起，中文设置页优先通过 Gitee 检查更新，失败时自动尝试 GitHub。插件管理器和自动更新使用 Gitee。旧版若无法连接 GitHub，可从 [Gitee 发行版](https://gitee.com/understandlxy/zotero-themes/releases) 下载新版 XPI，直接覆盖安装一次，无需卸载。

从 1.1.6 起，首次安装或从旧版升级时，如果插件的自动更新为「默认」，会将其设为「开启」。已选「关闭」的用户保留原选择。可在插件管理器中随时更改。

**新安装时只默认开启卡通图标。** 文库沿用 Zotero 当前的明暗模式和原生列表样式。升级会保留已有选择。想只换图标，保持「系统主题」和「系统列表样式」即可。

[查看默认设置与图标预览](docs/system-light.png)

### 调节主题浓度

将鼠标移到主题卡片底部的名称上，拖动滑块即可预览效果。向左拖，浅色主题逐渐接近白色，深色主题逐渐接近深灰色。拖到最右端的 **100%** 可恢复原配色。移开鼠标后，滑块会收起。

![将薄荷绿的浓度调到 66%，保留系统列表样式](docs/theme-opacity.png)

六款内置主题和每张自定义卡片都单独记住浓度。可以把白天用的薄荷绿调淡，同时保留石墨夜蓝的原配色。

### 创建自己的主题

在「设置 → Zotero Themes → 文库外观」选择 **自定义主题**，点击 **新建主题**。「新建主题」会变成临时预览卡片，选色面板在下方展开。拖动选色、输入有效色码、切换明暗或用取色笔取色后，卡片和文库同步变色。点击「取消」、按 Esc 或收起「文库外观」会恢复原配色。

1. 拖动彩虹条选择色相，在色块中调整明暗和饱和度。也可以输入色码，如 `#346CB1`。
2. 选择「浅色」或「深色」，新主题默认为浅色。名称可留空，卡片会显示色码。
3. 点击「添加主题」保存并应用。插件会根据主色生成工具栏、侧栏和选中项的配色。

**从屏幕取色（1.1.35 起）** 在 Windows 或 macOS 上，先把想取色的区域放在屏幕可见处，再点「颜色代码」右侧的吸管。移到目标像素并单击，色码、色块和调色板会同步更新。按 Esc 可取消。新建和编辑时均可使用，保存前仍能微调。使用 AI 设计时，先切回「手动选色」。

Windows 取色时短暂定格屏幕，画面只在内存中使用。macOS 使用系统取色器。取色无需上传图片。若系统限制取色，仍可手动选色或输入色码。

![手动选色创建远山蓝，已有的雨后青竹和暮光紫保留在上方](docs/theme-custom.png)

将鼠标移到卡片上，点击铅笔即可从原来的颜色继续编辑。点击「保存修改」会保留卡片顺序和浓度。要删除卡片，点击右上角的 × 并确认。[查看深色主题编辑示例](docs/theme-dark.png)

### 让 AI 帮你选色

1. 在新建或编辑面板中选好浅色或深色，点击 **让AI设计一个**，插件会把提示词复制到剪贴板。
2. 把提示词发给你常用的 AI，再将回复粘贴回左侧文本框。右侧会显示色块、色码和名称，可以继续微调。
3. 满意后点击「添加主题」或「保存修改」。想试其他配色，点击 **换灵感并复制**，把新提示词发给 AI。

![将名称和六位色码分两行粘贴，右侧预览远山蓝](docs/theme-ai.png)

插件只在本地生成提示词和识别回复，无需配置 API 密钥。你决定把提示词发给谁。提示词会轮换 12 个色系和 17 个场景，AI 的实际回答可能相似。

### 搭配主题、列表和图标

三项设置可以单独切换。例如，选「薄荷绿」搭配「系统列表样式」可以保留原生列表布局。只想看清相邻文献时，也可以在系统主题下单独开启「隔行浅色」。

| 设置 | 插件提供的选项 | 恢复原样 |
| --- | --- | --- |
| 主题配色 | 浅海蓝、薄荷绿、奶油白、雾霭紫、樱花粉、石墨夜蓝，也可自定义 | 切回「系统主题」 |
| 文献列表 | 隔行浅色、细分隔线、纯色选中 | 切回「系统列表样式」 |
| 插件图标 | 为 19 款插件提供卡通图标，只需安装自己用到的插件 | 取消勾选「使用卡通插件图标」 |

![六套插件主题、三种列表样式和全部 19 款插件图标](docs/appearance-settings.png)

图标会显示在已适配的插件管理器、设置侧栏、文库工具栏和菜单入口。每款插件提供的入口不同，专用操作图标保留原样。[查看右键菜单示意图](docs/library-menu.png) · [查看原始截图](docs/library.png)

### 阅读与笔记

**PDF 阅读器**　薄荷绿延伸到工具栏、目录、纸张外侧和右侧信息栏。分组标题仅在悬停时显示浅色底纹。

![薄荷绿主题的 PDF 工具栏、目录和信息栏](docs/reader-mint.png)

**笔记编辑器**　工具栏、侧栏和 Better Notes 大纲随主题变化。PDF 页面和笔记正文的颜色继续由 Zotero 的阅读和编辑设置决定。

![薄荷绿主题的笔记工具栏和 Better Notes 大纲](docs/note-mint.png)

### 明暗模式与恢复

- 从 1.1.13 起，在「设置 → 常规 → 配色方案」中选择「插件主题」，可以恢复上次使用的插件配色。首次使用默认选中浅海蓝。选择「自动」「浅色」或「深色」会退出插件配色，保留列表样式和图标设置。
- 浅色主题会暂时将 Zotero 切至浅色，石墨夜蓝和深色自定义主题会切至深色。设置窗口、支持的菜单、插件市场主窗口和快捷设置的「弹窗管理」也会使用主题配色。系统绘制的菜单和标题栏可能保留原色。
- 直接切回「系统主题」可恢复之前的浅色、深色或自动设置。点击系统主题卡片、使用日月按钮或在 Zotero 设置中手动切换明暗时，插件会尊重新的选择。要重新跟随操作系统，请在 Zotero 常规设置中选择「自动」。
- 与 Style 6.1.16 同时使用时，文库配色跟随最近一次选择。在 Style 中点选配色或切换明暗，即可交回给 Style。重新选择 Zotero Themes 的内置或自定义主题，即可切回来。两边的配色选择都会保留。
- 切换主题不会重置列表样式和图标开关。图标随安装包提供，插件不会改写文献、分类、附件、PDF 或笔记。

> [!NOTE]
> **Zotero Themes 仅调整界面外观，尊重原插件作者的权益。** 它通过本地样式调整文库配色、列表和图标，并同步 Zotero 的明暗设置，不改写原插件的代码或安装文件，不改变原有功能、菜单操作、作者署名、授权条款或付费机制。使用各插件仍需遵守原作者的授权要求。
>
> **停用或卸载 Zotero Themes 后，插件添加的配色、列表样式和图标会自动撤销**，无需重装原插件。如果插件正在同步明暗，还会恢复之前的 Zotero 外观设置。手动切换的明暗模式会保留。如果还有其他主题在替换同一图标，则会显示其他主题的图标。
>
> 本项目由社区独立开发，与 Zotero 官方及所列插件的作者无隶属关系。列出插件名称仅为说明适配范围，不代表原作者参与或认可本项目。

### 申请适配新插件图标

想给常用的 Zotero 插件也换上卡通图标？欢迎[提交 Issue](https://github.com/understandlxy/zotero-themes/issues/new?title=%E5%9B%BE%E6%A0%87%E9%80%82%E9%85%8D%EF%BC%9A)，告诉我**插件名称、版本和项目链接**，以及你希望更换哪一处图标（例如工具栏、设置侧栏或右键菜单）。如果方便，也可以附上截图，记得遮住个人信息。

如果已有的卡通图标在更新后失效，也可以在 [Issues](https://github.com/understandlxy/zotero-themes/issues) 反馈。请一并注明操作系统和 Zotero 版本，方便复现问题。

这是独立维护的社区项目，按需发布更新。

## English

> [!NOTE]
> **Zotero Themes changes the appearance of the library and add-on icons.** It applies local styles without modifying the original add-ons’ code, files, features, commands, author credits, licensing terms or payment mechanisms. Each add-on remains subject to its own license.
>
> **Disabling or uninstalling Zotero Themes removes its custom palette, list styles and icons.** This also restores the previous application mode unless you changed it manually. No reinstall is needed. If another active theme also replaces an icon, its version will remain visible.
>
> This independent community project is unaffiliated with Zotero and the listed add-on authors. Names are used to identify supported add-ons and do not imply endorsement.

### Install and customize

1. Download the `.xpi` file from the [latest release](https://github.com/understandlxy/zotero-themes/releases/latest).
2. In Zotero 10 or 11, open **Tools → Plugins → gear → Install Plugin From File**. Select the XPI. To upgrade, choose **Check for Updates** in the same menu.
3. Open **Settings → Zotero Themes**. Expand **Library appearance** or **Add-on icons**. Changes take effect immediately.

As of 1.1.37, the Plugins Manager and automatic updates use Gitee. The update button in the Chinese settings pane tries Gitee first and falls back to GitHub on failure. If an older version cannot reach GitHub, install the latest XPI from [Gitee](https://gitee.com/understandlxy/zotero-themes/releases) over the existing version once.

Starting with 1.1.6, the first installation or upgrade switches this add-on’s automatic updates from Default to On. An explicit Off is preserved. You can change this later in the Plugins Manager.

**Only cartoon icons are enabled on a fresh install.** Zotero keeps its current appearance and native list style. Upgrades preserve your choices.

- **Plugin themes** offers Ocean blue, Mint, Cream, Misty violet, Cherry pink and Graphite blue. The palette also applies to supported menus, settings, the PDF reader controls, note toolbar and Better Notes outline. Zotero controls the colors of PDF pages and note content.
- **[Theme intensity](docs/theme-opacity.png)** is saved separately for each built-in and custom card. Hover over its name and drag left to fade toward white or dark gray. Drag right to 100% for the original colors.
- **[Custom themes](docs/theme-custom.png)** → **New theme** opens the color picker and a temporary preview card. The card and library change together as you adjust the color or use the eyedropper. Cancel restores the original palette. Drag to choose a color or enter a hex code, choose Light or Dark and optionally add a name. Click **Add theme** to apply it. The pencil lets you edit an existing card without losing its intensity. Click × and confirm to delete it.
- **Screen eyedropper (1.1.35+)**. In the manual editor, click the eyedropper beside the hex field, then click a visible pixel anywhere on screen. Press Esc to cancel. You can adjust the sampled color before saving. Windows briefly freezes the screen using an in-memory snapshot. macOS uses the system color sampler. No image is uploaded.
- **[Design with AI](docs/theme-ai.png)** copies a prompt for the selected mode. Send it to an AI of your choice and paste its two-line reply into the left box. Review the name and color on the right before saving. **Copy new idea** changes the color family and scene. The add-on handles prompts and replies locally and requires no API key.
- **System themes** restores the previous light, dark or automatic setting. Graphite blue and [dark custom themes](docs/theme-dark.png) temporarily switch Zotero to dark mode. Manually switching modes exits the plugin palette and keeps your new choice. Select Automatic in Zotero’s General settings to follow your operating system again.
- **Using Style 6.1.16 alongside Zotero Themes**. The last palette you select takes effect. Style’s light/dark toggle also restores its palette. Select a built-in or custom theme in Zotero Themes to switch back.
- **Plugin list styles** offers Striped, Fine dividers and Solid selection. Choose **System list style** to keep the native layout with any theme.
- **Add-on icons** shows [all 19 supported add-ons](docs/appearance-settings.png). Icons appear only at supported entry points for installed add-ons. Turn them off independently of the theme and list style.

[Library](docs/library-blue.png) · [Default settings](docs/system-light.png) · [PDF reader](docs/reader-mint.png) · [Notes](docs/note-mint.png)

### Request a new add-on icon

Want a cartoon icon for another Zotero add-on? [Open an issue](https://github.com/understandlxy/zotero-themes/issues/new?title=Icon%20request%3A%20) with the **add-on name, version and project link**. Tell us where the icon appears, such as the toolbar, settings sidebar or context menu. A screenshot with personal details hidden is helpful. If an existing icon stopped working, please include your operating system and Zotero version too.

## Build

Python 3.9+ · No external dependencies.

```sh
python build.py
```

The script builds a reproducible XPI in `dist/` and refreshes `updates.json` with its SHA-256 digest. Use `python build.py --local` for a test build that leaves the release feed untouched.

## License

[MIT](LICENSE) covers the code and original artwork in this repository. Third-party names and marks belong to their respective owners. This independent community project is unaffiliated with Zotero and the add-on authors.
