// Loaded only for a Chinese Zotero preferences pane. Use the built-in
// updater so compatibility and integrity checks match the plugin manager.
async function checkThemeUpdate(manager, id) {
  const addon = await manager.getAddonByID(id);
  if (!addon?.isActive || addon.id !== id) throw new Error("Inactive plugin");
  return new Promise((resolve, reject) => {
    let available;
    addon.findUpdates({
      onUpdateAvailable(target, install) {
        if (target.id === id) available = install;
      },
      onNoUpdateAvailable() {},
      onUpdateFinished(target, code) {
        if (target.id !== id || code !== 0) reject(new Error("Update check failed"));
        else resolve(available);
      },
    }, manager.UPDATE_WHEN_USER_REQUESTED);
  });
}

function mountHelp(host, { id, version, language, AddonManager, live, openURL }) {
  const doc = host.ownerDocument;
  const traditional = language === "zh-TW";
  const t = (cn, tw) => traditional ? tw : cn;
  const titlePrefix = t("Zotero 插件使用答疑", "Zotero 外掛使用答疑");
  const groupLabel = "交流群";
  const title = titlePrefix + groupLabel;
  const events = new doc.defaultView.AbortController();
  const listen = (el, name, fn) => el.addEventListener(name, fn, { signal: events.signal });
  function add(parent, tag, text = "", key = "") {
    const el = parent.ownerDocument.createElementNS("http://www.w3.org/1999/xhtml", tag);
    if (key) el.id = "zt-" + key;
    if (tag === "button") el.type = "button";
    el.textContent = text;
    parent.appendChild(el);
    return el;
  }

  const section = host.querySelector("#zt-help");
  const footer = section.querySelector("footer");
  section.lang = language;
  // Keep the dialog trigger and update controls as independent keyboard targets.
  const row = add(section, "div", "", "help-row");
  const open = add(row, "button", "", "help-open");
  const bar = host.querySelector("#zt-update");
  row.appendChild(bar);
  open.setAttribute("aria-haspopup", "dialog");
  const svgNS = "http://www.w3.org/2000/svg";
  const icon = doc.createElementNS(svgNS, "svg");
  icon.setAttribute("width", "16");
  icon.setAttribute("height", "16");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("aria-hidden", "true");
  const bubble = doc.createElementNS(svgNS, "path");
  bubble.setAttribute("d", "M7 3.5h10a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4h-6l-5 4v-4.1a4 4 0 0 1-3-3.9v-6a4 4 0 0 1 4-4Z M8 9h8 M8 12.5h5");
  bubble.setAttribute("fill", "none");
  bubble.setAttribute("stroke", "currentColor");
  bubble.setAttribute("stroke-width", "1.8");
  bubble.setAttribute("stroke-linecap", "round");
  bubble.setAttribute("stroke-linejoin", "round");
  icon.appendChild(bubble);
  open.append(icon, title);
  section.insertBefore(row, footer);
  const links = add(section, "div", "", "help-links");
  const shop = t("闲鱼", "閒魚"), red = t("小红书", "小紅書");
  // Local decorative marks. The visible site names provide the accessible labels.
  const marks = {
    tv: [
      ["#f36f9d", "M5 3l1.8-1.6L11 6h2l4.2-4.6L19 3l-3 3h3a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4H5a4 4 0 0 1-4-4v-8a4 4 0 0 1 4-4h3Z"],
      ["#fff", "M6 9h12q2 0 2 2v6q0 2-2 2H6q-2 0-2-2v-6q0-2 2-2"],
      ["#d8487b", "M7 12h2.5v4H7zm7.5 0H17v4h-2.5z"],
    ],
    book: [
      ["#ef3c54", "M6 1h12q5 0 5 5v12q0 5-5 5H6q-5 0-5-5V6q0-5 5-5"],
      ["#fff", "M4 6q4-.8 7 1.4V18q-3-2.2-7-1.4zm16 0q-4-.8-7 1.4V18q3-2.2 7-1.4z"],
    ],
  };
  const shopURL = "https://www.goofish.com/personal?userId=3974928764";
  const redURL = "https://www.xiaohongshu.com/user/profile/68c19e9a000000000803abbe";
  const profiles = [
    ["fish", shop, "阿赟远程", shopURL],
    ["tv", "B站", "understandlxy", "https://b23.tv/ADZyB1p"],
    ["book", red, "阿赟远程", redURL],
  ];
  for (const [mark, site, user, url] of profiles) {
    const line = add(links, "span", site + "ID：");
    line.prepend(makeBadge(mark));
    addLink(line, user, url);
  }
  function makeBadge(mark) {
    if (mark === "fish") {
      const fish = doc.createElementNS("http://www.w3.org/1999/xhtml", "img");
      fish.alt = "";
      fish.src = "chrome://zotero-themes/content/help/fish.svg";
      return fish;
    }
    const badge = doc.createElementNS(svgNS, "svg");
    badge.setAttribute("viewBox", "0 0 24 24");
    badge.setAttribute("aria-hidden", "true");
    for (const [fill, d] of marks[mark]) {
      const path = doc.createElementNS(svgNS, "path");
      path.setAttribute("fill", fill);
      path.setAttribute("d", d);
      badge.appendChild(path);
    }
    return badge;
  }
  function addLink(parent, name, url) {
    const link = add(parent, "a", name);
    link.href = url;
    link.addEventListener("click", event => {
      event.preventDefault();
      if (live()) openURL(url);
    });
  }


  const url = "chrome://zotero-themes/content/help/window.xhtml";
  let dialog, disposed = false;
  function show() {
    if (disposed || !live()) return;
    if (dialog && !dialog.closed) {
      dialog.focus();
      return;
    }
    const parent = doc.defaultView;
    const width = Math.min(1024, parent.screen.availWidth - 32);
    const height = Math.min(580, parent.screen.availHeight - 72);
    const win = parent.openDialog(url, "_blank",
      "chrome,centerscreen,resizable=yes,width=" + width + ",height=" + height);
    dialog = win;
    win.addEventListener("DOMContentLoaded", () => {
      if (dialog !== win || disposed || win.closed || !live()) return;
      populate(win);
    }, { once: true });
  }

  function populate(win) {
    const page = win.document;
    const get = key => page.getElementById("zt-" + key);
    win.addEventListener("unload", () => {
      if (dialog === win) dialog = null;
    }, { once: true });
    win.addEventListener("keydown", event => {
      if (event.key === "Escape") win.close();
    });

    page.documentElement.lang = language;
    const heading = get("help-title");
    const storeName = shop + t("店铺", "店鋪");
    heading.append(titlePrefix);
    addLink(heading, groupLabel, "https://qm.qq.com/q/9CU25yUl7G");
    heading.append(" / ");
    addLink(heading, storeName, shopURL);
    heading.append(" / ");
    addLink(heading, red, redURL);
    page.title = heading.textContent;
    for (const [key, name] of [["qq", "QQ 交流群"], ["goofish", storeName], ["xiaohongshu", red]]) {
      const card = add(get("help-grid"), "figure");
      add(card, "figcaption", name);
      const image = add(card, "img");
      image.alt = name + t("二维码", " QR 碼");
      image.src = "chrome://zotero-themes/content/help/" + key + ".jpg";
    }
    get("help-hint").textContent = t("从左到右扫码加入 QQ 交流群、进入闲鱼店铺或关注小红书",
      "由左至右掃碼加入 QQ 交流群、前往閒魚店鋪或追蹤小紅書");
  }

  // A pane can be preloaded on hover or during a preferences search.
  const installed = bar.querySelector("#zt-update-version");
  const action = bar.querySelector("#zt-update-action");
  const check = bar.querySelector("#zt-update-check");
  const valid = () => !disposed && live() && host.isConnected && bar.isConnected;
  installed.textContent = "v" + version;
  check.title = t("检查更新", "檢查更新");
  check.setAttribute("aria-label", check.title);
  let available;
  function render(state, label, hint = label) {
    bar.dataset.state = state;
    action.textContent = label;
    action.title = hint;
    action.disabled = state !== "available" && state !== "error";
    check.disabled = state === "busy";
  }

  // Only an explicit click on the offered version may start installation.
  async function run(install) {
    if (!valid() || bar.dataset.state === "busy") return;
    available = null;
    render("busy", install ? t("正在安装…", "正在安裝…") : t("正在检查…", "正在檢查…"));
    try {
      const result = await (install ? install.install() : checkThemeUpdate(AddonManager, id));
      if (!valid()) return;
      if (install) {
        installed.textContent = "v" + install.version;
        render("current", "✓ 已更新");
      } else if (result) {
        available = result;
        render("available", "立即更新 " + result.version);
      } else {
        render("current", "✓ 已是最新");
      }
    } catch {
      if (!valid()) return;
      const message = install ? t("安装失败", "安裝失敗") : t("检查失败", "檢查失敗");
      render("error", message + t(" · 重试", " · 重試"), t("请检查网络后重试", "請檢查網路後重試"));
    }
  }
  listen(check, "click", () => void run());
  listen(action, "click", () => void run(available));
  listen(host, "showing", () => {
    if (!valid() || !doc.getElementById("prefs-navigation")?.value) return;
    if (bar.hidden) {
      bar.hidden = false;
      void run();
    }
  });
  listen(open, "click", show);
  function dispose() {
    if (disposed) return;
    disposed = true;
    events.abort();
    bar.hidden = true;
    if (dialog && !dialog.closed) dialog.close();
    dialog = null;
    host.insertBefore(bar, section);
    row.remove();
    links.remove();
    section.removeAttribute("lang");
  }
  listen(host, "unload", dispose);
  return { host, dispose };
}
