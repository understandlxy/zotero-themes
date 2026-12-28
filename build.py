"""Build a reproducible XPI with Python 3.9+ and no external packages."""
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile, ZipInfo
import argparse
import json
import re
import xml.etree.ElementTree as ET

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--local", action="store_true", help="Build a test package without updating the release feed")
args = parser.parse_args()

root = Path(__file__).resolve().parent
addon = root / "addon"
manifest = json.loads((addon / "manifest.json").read_text("utf-8"))
version = manifest["version"]
target = manifest["applications"]["zotero"]
assert re.fullmatch(r"\d+\.\d+\.\d+", version)

files = {name: addon / name for name in (
    "bootstrap.js", "custom.js", "picker/windows.ps1", "picker/macos.js", "manifest.json", "prefs.js", "preferences.xhtml", "theme.svg", "previews.svg",
    "_locales/en/messages.json", "_locales/zh_CN/messages.json", "_locales/zh_TW/messages.json",
    "locale/en-US/zotero-themes.ftl", "locale/zh-CN/zotero-themes.ftl",
    "locale/zh-TW/zotero-themes.ftl",
    "help/panel.js", "help/window.xhtml", "help/qq.jpg", "help/goofish.jpg", "help/xiaohongshu.jpg",
    "styles/reading.css", "styles/palette.css", "styles/windows.css",
    "styles/appearance.css", "styles/main.css", "styles/manager.css", "styles/prefs.css",
)}
ET.parse(addon / "previews.svg")
ET.parse(addon / "help/window.xhtml")
for name in ("help/star.svg", "help/fish.svg", "help/palette.svg"):
    files[name] = addon / name
    ET.parse(files[name])
files["LICENSE"] = root / "LICENSE"
for icon in (addon / "icons").glob("*.svg"):
    files["icons/" + icon.name] = icon
    ET.parse(icon)
icons = {name for name in files if name.startswith("icons/")}
for name in ("styles/manager.css", "styles/prefs.css", "preferences.xhtml"):
    refs = re.findall(r"zotero-themes/content/(icons/[\w.-]+\.svg)", files[name].read_text("utf-8"))
    assert set(refs) == icons and len(icons) == 19, name
assert set(re.findall(r"zotero-themes/content/(icons/[\w.-]+\.svg)", files["styles/main.css"].read_text("utf-8"))) <= icons

out = root / "dist" / f"zotero-themes-{version}.xpi"
out.parent.mkdir(exist_ok=True)
with ZipFile(out, "w") as archive:
    for name, path in sorted(files.items()):
        if path.is_symlink() or root not in path.resolve().parents:
            raise ValueError(name)
        entry = ZipInfo(name)
        entry.create_system = 3
        entry.external_attr = 0o100644 << 16
        archive.writestr(entry, path.read_bytes() if path.suffix == ".jpg" else path.read_text("utf-8").encode("utf-8"))

digest = sha256(out.read_bytes()).hexdigest()
update = {
    "version": version,
    "update_link": f"{manifest['homepage_url']}/releases/download/v{version}/{out.name}",
    "update_hash": "sha256:" + digest,
    "applications": {"zotero": {k: v for k, v in target.items() if k.startswith("strict_")}},
}
feed = {"addons": {target["id"]: {"updates": [update]}}}
if not args.local:
    (root / "updates.json").write_bytes((json.dumps(feed, indent=2) + "\n").encode())
print(out.name, digest)
