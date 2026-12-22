<p align="center"><img src="addon/theme.svg" width="80" alt=""></p>

<h1 align="center">Zotero Themes</h1>

<p align="center">
  <a href="https://github.com/understandlxy/zotero-themes/releases"><img src="https://img.shields.io/github/v/release/understandlxy/zotero-themes" alt="最新正式版"></a>
  <a href="https://github.com/understandlxy/zotero-themes/releases"><img src="https://img.shields.io/github/release-date/understandlxy/zotero-themes" alt="最新正式版发布日期"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/understandlxy/zotero-themes" alt="MIT 许可证"></a>
  <a href="https://github.com/understandlxy/zotero-themes/releases"><img src="https://img.shields.io/github/downloads/understandlxy/zotero-themes/total" alt="GitHub 累计下载量" title="GitHub 累计下载量"></a>
  <a href="https://zotero-chinese.com/plugins/understandlxy/zotero-themes"><img src="https://zotero-chinese.com/badges/listed.svg" alt="Zotero 中文社区 · 已收录"></a>
  <a href="addon/manifest.json"><img src="https://img.shields.io/badge/Zotero-10%E2%80%9311-CC2936" alt="兼容 Zotero 10–11" title="声明兼容 Zotero 10–11，已在 Windows 上测试 Zotero 10.0.11 和 11 Beta 15"></a>
</p>

<p align="center">个性化 Zotero 的界面外观，自由搭配主题配色、文献列表样式和插件图标。<br>Personalize Zotero with your choice of color themes, library list styles and add-on icons.</p>

<p align="center">
  <a href="https://github.com/understandlxy/zotero-themes/releases/latest">下载 XPI · Download</a> ·
  <a href="#安装与使用">安装与使用</a> ·
  <a href="#english">English</a> ·
  <a href="LICENSE">MIT</a>
</p>

![浅海蓝主题和隔行浅色列表在 Zotero 文库中的效果](docs/library-blue.png)

*浅海蓝 · 隔行浅色。以下截图来自 Windows 上的 Zotero 10.0.11，文献、PDF 和笔记均为演示内容。*

## 安装与使用

1. 从 [最新版本](https://github.com/understandlxy/zotero-themes/releases/latest) 下载以 `.xpi` 结尾的文件。
2. 在 Zotero 10 打开「工具 → 插件」，点击齿轮，选择「从文件安装插件」，选中下载的 XPI。已安装的用户也可以在齿轮菜单里选择「检查更新」。
3. 打开「设置 → Zotero Themes」。展开「文库外观」调整主题和列表，展开「插件图标」查看或关闭卡通图标。设置立即生效。

从 1.1.6 起，首次安装或从旧版升级时，如果插件的自动更新为「默认」，会将其设为「开启」。已选「关闭」的用户保留原选择。可在插件管理器中随时更改。

**新安装时只默认开启卡通图标。** 文库沿用 Zotero 当前的明暗模式和原生列表样式。升级会保留已有选择。想只换图标，保持下图的「系统主题」和「系统列表样式」即可。

![系统主题、原生列表和已开启的卡通图标，示例为浅色模式](docs/system-light.png)

### 搭配主题、列表和图标

三项设置可以单独切换。例如，选「薄荷绿」搭配「系统列表样式」可以保留原生列表布局。只想看清相邻文献时，也可以在系统主题下单独开启「隔行浅色」。

| 设置 | 插件提供的选项 | 恢复原样 |
| --- | --- | --- |
| 主题配色 | 浅海蓝、薄荷绿、奶油白、雾霭紫、樱花粉、石墨夜蓝 | 切回「系统主题」 |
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
- 浅色插件主题会暂时将 Zotero 切至浅色，石墨夜蓝会切至深色。设置窗口、支持的菜单、插件市场主窗口和快捷设置的「弹窗管理」也会使用主题配色。系统绘制的菜单和标题栏可能保留原色。
- 直接切回「系统主题」可恢复之前的浅色、深色或自动设置。点击系统主题卡片、使用日月按钮或在 Zotero 设置中手动切换明暗时，插件会尊重新的选择。要重新跟随操作系统，请在 Zotero 常规设置中选择「自动」。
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
2. In Zotero 10, open **Tools → Plugins → gear → Install Plugin From File**. Select the XPI. To upgrade, choose **Check for Updates** in the same menu.
3. Open **Settings → Zotero Themes**. Expand **Library appearance** or **Add-on icons**. Changes take effect immediately.

Starting with 1.1.6, the first installation or upgrade switches this add-on’s automatic updates from Default to On. An explicit Off is preserved. You can change this later in the Plugins Manager.

**Only cartoon icons are enabled on a fresh install.** Zotero keeps its current appearance and native list style. Upgrades preserve your choices.

- **Plugin themes** offers Ocean blue, Mint, Cream, Misty violet, Cherry pink and Graphite blue. The palette also applies to supported menus, settings, the PDF reader controls, note toolbar and Better Notes outline. Zotero controls the colors of PDF pages and note content.
- **System themes** restores the previous light, dark or automatic setting. Graphite blue temporarily switches Zotero to dark mode and the other palettes use light mode. Manually switching modes exits the plugin palette and keeps your new choice. Select Automatic in Zotero’s General settings to follow your operating system again.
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
