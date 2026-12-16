<p align="center"><img src="addon/theme.svg" width="80" alt=""></p>

<h1 align="center">Zotero Themes</h1>
<p align="center">给 18 款 Zotero 插件换上卡通图标<br>Cartoon icons for 18 Zotero add-ons</p>

<p align="center">
  <a href="https://github.com/understandlxy/zotero-themes/releases/latest">下载 XPI · Download</a> ·
  <a href="#english">English</a> ·
  <a href="LICENSE">MIT</a>
</p>

## 界面预览

在文库工具栏和条目右键菜单中，常用插件会显示各自的卡通图标。Zotero Themes 只更换图标，保留原有的三栏布局和菜单操作。

![Zotero 文库全景与条目右键菜单示意图](docs/library-menu.png)

*Windows · Zotero 10.0.10 · 文献为虚构示例。右键菜单按实测内容重绘，具体选项随已安装的插件而变化。* [查看文库原始截图](docs/library.png)

<details>
<summary>查看设置侧栏和全部 18 个图标 · Settings and all 18 icons</summary>

![设置侧栏中的 Zotero Themes 图标、开关和 18 个插件图标](docs/preferences.png)

</details>

## 安装与使用

1. 在 [Releases](https://github.com/understandlxy/zotero-themes/releases/latest) 下载以 `.xpi` 结尾的安装包。GitHub 自动生成的 Source code 压缩包仅供开发使用。
2. 在 Zotero 10 中打开「工具 → 插件」，点击齿轮，选择「从文件安装插件」，选中刚下载的 XPI。
3. 安装后默认启用。打开「设置 → Zotero Themes」，取消勾选「使用卡通插件图标」即可撤回本主题。也可以直接停用或卸载。

图标预览展示所有支持的插件。只安装其中一款也可以使用。插件管理器、设置侧栏、文库工具栏和菜单中，已适配的入口会显示新图标。不同插件提供的入口各不相同，专用操作图标保留原样。

- 1.0 版只更换插件图标。文库配色、文件夹、附件和 PDF 保持原样。
- 图标随安装包提供。主题使用 CSS，无需改写其他插件的安装文件或读取文库内容。
- 如果另一个主题也在更换同一处图标，关闭本主题后仍可能显示那个主题的图标。
- 这是独立维护的社区项目，按需发布更新。遇到图标失效时，欢迎在 [Issues](https://github.com/understandlxy/zotero-themes/issues) 提供操作系统、Zotero 版本、插件名称和版本、图标位置及脱敏截图。

## English

The library screenshot uses fictional entries. The context menu is illustrated from the commands and icons observed in Zotero. [View the original library screenshot](docs/library.png) or [see the settings gallery](docs/preferences.png).

Download the XPI from [Releases](https://github.com/understandlxy/zotero-themes/releases/latest). In Zotero 10, open **Tools → Plugins → gear → Install Plugin From File**. The theme is enabled by default. Toggle it in **Settings → Zotero Themes** or disable the add-on to remove its styles.

The gallery lists all supported add-ons. Only installed add-ons with matching UI elements are affected. Coverage varies by add-on across the plugin manager, settings sidebar, library toolbar and menus. Other themes may still supply their own icons. All artwork ships locally. The theme leaves add-on files, library data and document colors unchanged.

## Build

Python 3.9+ · No external dependencies.

```sh
python build.py
```

The script builds a reproducible XPI in `dist/` and refreshes `updates.json` with its SHA-256 digest.

## License

[MIT](LICENSE) covers the code and original artwork in this repository. Third-party names and marks belong to their respective owners. This independent community project is unaffiliated with Zotero and the add-on authors.
