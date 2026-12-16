"""Build a reproducible XPI with Python 3.9+ and no external packages."""
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile, ZipInfo
import json
import re
import xml.etree.ElementTree as ET

root = Path(__file__).resolve().parent
addon = root / "addon"
manifest = json.loads((addon / "manifest.json").read_text("utf-8"))
version = manifest["version"]
target = manifest["applications"]["zotero"]
assert re.fullmatch(r"\d+\.\d+\.\d+", version)

files = {name: addon / name for name in (
    "bootstrap.js", "manifest.json", "prefs.js", "preferences.xhtml", "theme.svg",
    "locale/en-US/zotero-themes.ftl", "locale/zh-CN/zotero-themes.ftl",
    "styles/main.css", "styles/manager.css", "styles/prefs.css",
)}
files["LICENSE"] = root / "LICENSE"
for icon in (addon / "icons").glob("*.svg"):
    files["icons/" + icon.name] = icon
    ET.parse(icon)
icons = {name for name in files if name.startswith("icons/")}
for name in ("styles/manager.css", "styles/prefs.css", "preferences.xhtml"):
    refs = re.findall(r"zotero-themes/content/(icons/[\w.-]+\.svg)", files[name].read_text("utf-8"))
    assert set(refs) == icons and len(icons) == 18, name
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
        archive.writestr(entry, path.read_text("utf-8").encode("utf-8"))

digest = sha256(out.read_bytes()).hexdigest()
update = {
    "version": version,
    "update_link": f"{manifest['homepage_url']}/releases/download/v{version}/{out.name}",
    "update_hash": "sha256:" + digest,
    "applications": {"zotero": {k: v for k, v in target.items() if k.startswith("strict_")}},
}
feed = {"addons": {target["id"]: {"updates": [update]}}}
(root / "updates.json").write_bytes((json.dumps(feed, indent=2) + "\n").encode())
print(out.name, digest)
