const BRANCH = "extensions.zoterothemes.";
const NATIVE_SCHEME = "browser.theme.toolbar-theme";
const STYLE_PALETTE = "extensions.zotero.zoterostyle.appearance.palette";
const PALETTES = ["blue", "mint", "cream", "iris", "rose", "dark"];
const STRENGTH = BRANCH + "strength.";
const CUSTOM_CARDS = BRANCH + "customCards";
const CUSTOM_SELECTION = BRANCH + "customPalette";
const LIST_STYLES = ["stripe", "lines", "solid"];
const READING_FRAMES = new Map([
  ["resource://zotero/reader/reader.html", "reader"],
  ["resource://zotero/reader/pdf/web/viewer.html", "pdf"],
  ["resource://zotero/note-editor/editor.html", "note"],
]);
const STYLES = new Map([
  ["chrome://betternotes/content/treeView.html", "outline"],
  ["chrome://zotero/content/zoteroPane.xhtml", "main"],
  ["chrome://zotero/content/preferences/preferences.xhtml", "prefs"],
  ["chrome://mozapps/content/extensions/aboutaddons.html", "manager"],
  ["about:addons", "manager"],
  ["chrome://zoteroaddons/content/addons.xhtml", "market"],
  ["chrome://quickpreferences/content/popup-settings.xhtml", "popup"],
  ["chrome://zotero-themes/content/help/window.xhtml", "help"],
]);

let session;

// Use the active Zotero UI language, never the OS locale or network location.
function helpLanguage(tag) {
  const parts = String(tag || "").trim().toLowerCase().replace(/_/g, "-").split("-");
  if (parts[0] !== "zh") return null;
  if (parts[1] === "hans") return "zh-CN";
  if (parts[1] === "hant" || ["tw", "hk", "mo"].includes(parts[1])) return "zh-TW";
  return "zh-CN";
}

// Only bundled, static code is passed to the platform tool. Neither theme
// names nor user input become command-line arguments.
async function sampleScreen(signal) {
  const { Subprocess } = ChromeUtils.importESModule("resource://gre/modules/Subprocess.sys.mjs");
  const mac = Services.appinfo.OS === "Darwin";
  const script = await Zotero.File.getContentsFromURLAsync(
    "chrome://zotero-themes/content/picker/" + (mac ? "macos.js" : "windows.ps1"));
  if (signal.aborted) return null;
  const process = await Subprocess.call(mac ? {
    command: "/usr/bin/osascript", arguments: ["-l", "JavaScript", "-e", script],
  } : {
    command: PathUtils.join(Services.dirsvc.get("SysD", Ci.nsIFile).path, "WindowsPowerShell", "v1.0", "powershell.exe"),
    arguments: ["-NoLogo", "-NoProfile", "-NonInteractive", "-STA", "-Command", script],
  });
  const stop = () => process.kill(0).catch(() => {});
  signal.addEventListener("abort", stop, { once: true });
  if (signal.aborted) stop();
  try {
    const { exitCode } = await process.wait();
    if (signal.aborted) return null;
    if (!mac) {
      // Windows returns 0 on cancel or 0x5ARRGGBB on selection. Never
      // interpret an ordinary PowerShell error or a killed process as RGB.
      if (exitCode === 0) return null;
      if ((exitCode >>> 24) !== 0x5A) throw new Error("Windows color sampler exited with " + exitCode);
      return "#" + (exitCode & 0xFFFFFF).toString(16).padStart(6, "0").toUpperCase();
    }
    const value = (await process.stdout.readString()).trim();
    if (!exitCode && value === "cancel") return null;
    if (exitCode || !/^#[0-9a-f]{6}$/i.test(value)) throw new Error("Color sampling failed");
    return value.toUpperCase();
  } finally {
    signal.removeEventListener("abort", stop);
  }
}

function createTheme({ id, version }) {
  const attached = new Map();
  let active = false;
  let icons, palette, list, customMode;
  const custom = {};
  Services.scriptloader.loadSubScript("chrome://zotero-themes/content/custom.js", custom);
  let cards = new Map();
  let draft, draftOwner;
  function previewDraft(owner, card) {
    if (card ? !active || !customMode : owner !== draftOwner) return;
    draft = card;
    draftOwner = card ? owner : null;
    if (!active) return;
    for (const [doc, record] of attached) {
      if ((record.style === "main" || record.style === "prefs") &&
          !record.win.closed && record.win.document === doc && doc.documentElement) {
        paintPalette(doc, record);
      }
    }
  }
  const darkPalette = name => name === "dark" || cards.get(name)?.dark;
  function selectCard(name) {
    if (customMode && cards.has(name)) prefs.setStringPref(CUSTOM_SELECTION, name);
    else if (!customMode && PALETTES.includes(name)) prefs.setStringPref(BRANCH + "commonPalette", name);
  }
  function storeCards(values, next) {
    if (!customMode) return;
    const saved = values.map(({ id, name, hex, dark }) => ({ id, name, hex, dark }));
    const previous = cards;
    prefs.setStringPref(CUSTOM_CARDS, JSON.stringify(saved));
    if (next) selectCard(next);
    else prefs.clearUserPref(CUSTOM_SELECTION);
    for (const id of previous.keys()) {
      if (!cards.has(id)) prefs.clearUserPref(STRENGTH + id);
    }
  }
  function loadCards() {
    const next = custom.readCards(prefs.getStringPref(CUSTOM_CARDS, "[]"));
    for (const record of attached.values()) record.sliders?.invalidate(palette);
    for (const id of cards.keys()) if (!next.has(id)) strengths.delete(id);
    for (const id of next.keys()) if (!strengths.has(id)) strengths.set(id, readStrength(id));
    cards = next;
  }
  function applyCustom(root, record, card) {
    if (record.customCard === card || !root) return;
    if (card) {
      for (const [name, color] of Object.entries(card.colors)) root.style.setProperty("--zt-src-" + name, color);
    } else if (record.customCard) {
      for (const name of Object.keys(record.customCard.colors)) root.style.removeProperty("--zt-src-" + name);
    }
    record.customCard = card;
  }
  // Store hundredths of a percent. A missing value preserves the original theme.
  const strengths = new Map();
  function readStrength(name) {
    const value = prefs.getIntPref(STRENGTH + name, 10000);
    return value >= 0 && value <= 10000 ? value : 10000;
  }

  function paintStrength(node, value) {
    const css = value === 10000 ? "" : value / 100 + "%";
    if (node.style.getPropertyValue("--zt-strength") !== css) {
      node.style.setProperty("--zt-strength", css);
    }
  }

  function refreshStrength(name) {
    for (const [doc, record] of attached) {
      if (record.win.closed || record.win.document !== doc || !doc.documentElement) continue;
      if (name === palette && record.style !== "manager" && !draftFor(record)) {
        paintStrength(doc.documentElement, strengths.get(name));
      }
      record.sliders?.refresh(name);
    }
  }

  function bindStrengths(host, record, live) {
    if (record.sliders?.host === host) return;
    record.sliders?.dispose();
    const group = host.querySelector("#zt-palette");
    if (!group) return;
    const win = record.win;
    const create = tag => host.ownerDocument.createElementNS("http://www.w3.org/1999/xhtml", tag);
    const grid = create("div");
    grid.id = "zt-strengths";
    grid.className = "zt-grid";
    const controls = new Map();
    const language = helpLanguage(Zotero.locale || Services.locale.appLocaleAsBCP47);
    const suffix = language === "zh-CN" ? "主题色浓度" : language === "zh-TW" ? "主題色濃度" : " theme strength";
    function makeStrip(name, card, label) {
      const strip = create("div"), input = create("input"), number = create("span");
      strip.className = "zt-strip";
      input.type = "range";
      input.min = "0";
      input.max = "100";
      input.step = "any";
      input.dataset.palette = name;
      input.setAttribute("aria-label", label + suffix);
      number.className = "zt-number";
      number.setAttribute("aria-hidden", "true");
      controls.set(name, { card, input, number });
      strip.append(input, number);
      refresh(name);
      return strip;
    }
    for (const name of PALETTES) {
      const card = group.querySelector('radio[value="' + name + '"]');
      grid.append(makeStrip(name, card, card.getAttribute("label")));
    }
    function refresh(name) {
      if (!controls.has(name)) return;
      const { card, input, number } = controls.get(name);
      const value = strengths.get(name);
      if (Math.round(input.valueAsNumber * 100) !== value) input.value = String(value / 100);
      const text = Math.round(value / 100) + "%";
      if (number.textContent !== text) {
        number.textContent = text;
        input.setAttribute("aria-valuetext", text);
      }
      paintStrength(card, value);
    }
    let frame = null, pending = null;
    function cancel() {
      if (frame !== null) win.cancelAnimationFrame(frame);
      pending = frame = null;
    }
    function preview() {
      frame = null;
      if (!pending || !live() || !host.isConnected || palette !== pending) return;
      refreshStrength(pending);
    }
    function adjust(event) {
      const input = event.target;
      const name = input.dataset?.palette;
      if (!live() || !host.isConnected || !palette || controls.get(name)?.input !== input) return;
      if (event.type === "input") {
        // Selecting another card invalidates any uncommitted drag via settings.
        if (palette !== name) selectCard(name);
        if (palette !== name) return;
        pending = name;
        strengths.set(name, Math.round(input.valueAsNumber * 100));
        if (frame === null) frame = win.requestAnimationFrame(preview);
      } else if (pending === name && palette === name) {
        cancel();
        refreshStrength(name);
        if (readStrength(name) !== strengths.get(name)) {
          prefs.setIntPref(STRENGTH + name, strengths.get(name));
        }
      }
    }
    host.addEventListener("input", adjust);
    host.addEventListener("change", adjust);
    group.after(grid);
    const editor = custom.mountCustom(host, {
      previewDraft: card => previewDraft(host, card),
      sample: ["WINNT", "Darwin"].includes(Services.appinfo.OS) ? sampleScreen : null,
      live, create, makeStrip, forgetStrip: name => controls.delete(name), select: selectCard, store: storeCards,
      getSprite: () => Zotero.File.getContentsFromURLAsync("chrome://zotero-themes/content/previews.svg"),
      copyText: text => Zotero.Utilities.Internal.copyTextToClipboard(text),
    });
    editor.update(cards, palette, customMode);
    record.sliders = {
      host, refresh,
      update() { editor.update(cards, palette, customMode); },
      invalidate(name) {
        if (!pending || pending !== name) return;
        cancel();
        strengths.set(name, readStrength(name));
        refreshStrength(name);
      },
      dispose() {
        host.removeEventListener("input", adjust);
        host.removeEventListener("change", adjust);
        if (pending) this.invalidate(pending);
        editor.dispose();
        grid.remove();
        for (const { card } of controls.values()) paintStrength(card, 10000);
      },
    };
  }

  function choice(key, options, fallback = "native") {
    const value = Services.prefs.getStringPref(BRANCH + key, fallback);
    return options.includes(value) ? value : null;
  }

  // Keep the currently visible palette on upgrade, without changing Zotero's
  // own scheme or overwriting the two legacy light/dark preferences.
  function migrate() {
    const prefs = Services.prefs;
    // Split the old list setting independently of the theme migration.
    if (!prefs.getBoolPref(BRANCH + "migratedList", false) && prefs.prefHasUserValue(BRANCH + "listStyle")) {
      const previousList = choice("listStyle", LIST_STYLES);
      if (previousList) {
        prefs.setStringPref(BRANCH + "pluginList", previousList);
        prefs.setStringPref(BRANCH + "listFamily", "plugin");
      }
      prefs.setBoolPref(BRANCH + "migratedList", true);
    }
    if (prefs.getBoolPref(BRANCH + "migratedFamily", false)) return;
    if (!prefs.prefHasUserValue(BRANCH + "palette") && !prefs.prefHasUserValue(BRANCH + "mode")) return;
    let previous = choice("palette", PALETTES);
    if (prefs.getStringPref(BRANCH + "mode", "fixed") === "follow") {
      const win = Zotero.getMainWindow();
      const dark = win ? win.matchMedia("(prefers-color-scheme: dark)").matches
        : prefs.getIntPref(NATIVE_SCHEME, 2) === 0;
      previous = dark ? choice("darkPalette", PALETTES, "dark") : choice("lightPalette", PALETTES, "blue");
    }
    if (previous) prefs.setStringPref(BRANCH + "commonPalette", previous);
    prefs.setStringPref(BRANCH + "family", previous ? "common" : "zotero");
    prefs.setBoolPref(BRANCH + "migratedFamily", true);
  }

  function useZotero(dark) {
    if (!active) return;
    // A native card takes precedence over any temporary scheme.
    const value = dark ? 0 : 1;
    if (Services.prefs.getIntPref(NATIVE_SCHEME, 2) !== value) {
      Services.prefs.setIntPref(NATIVE_SCHEME, value);
    }
    if (palette) Services.prefs.setStringPref(BRANCH + "family", "zotero");
  }

  function updatePreview(doc, record) {
    const native = record.scheme.matches ? "dark" : "light";
    setAttribute(doc.documentElement, "data-zt-preview", cards.has(palette) ? "custom" : palette || "original-" + native);
    for (const side of ["light", "dark"]) {
      const card = doc.getElementById("zt-" + side);
      if (card) setAttribute(card, "aria-pressed", String(side === native));
    }
  }

  // General is lazy-loaded. Keep Zotero's three radios and their original
  // preference binding. The extra radio is UI-only, never a fourth pref value.
  function bindGeneral(doc, record, live) {
    const group = doc.getElementById("color-scheme");
    if (!group || group.getAttribute("preference") !== NATIVE_SCHEME ||
        record.general?.group === group || prefs.prefIsLocked(NATIVE_SCHEME)) return;
    record.general?.dispose();
    if (Array.from(group.children, node => node.getAttribute("value")).join() !== "2,1,0") return;
    const radio = doc.createXULElement("radio");
    radio.id = "zt-plugin-scheme";
    radio.setAttribute("value", "plugin");
    const language = helpLanguage(Zotero.locale || Services.locale.appLocaleAsBCP47);
    radio.setAttribute("label", language === "zh-CN" ? "插件主题" :
      language === "zh-TW" ? "外掛主題" : "Plugin theme");

    function refresh() {
      const value = palette ? "plugin" : String(hostScheme());
      if (group.value !== value) group.value = value;
    }
    function onChoice(event) {
      if (group.value === "plugin") {
        // Intercept before Zotero's command/input/change listeners read the
        // group. Native selections still use Zotero's own preference writer.
        event.stopImmediatePropagation();
        if (live() && !palette) {
          if (!choice("commonPalette", PALETTES, "blue")) {
            prefs.setStringPref(BRANCH + "commonPalette", "blue");
          }
          prefs.setStringPref(BRANCH + "family", "common");
        }
      } else if (live() && palette && group.value === String(hostScheme())) {
        // Mint -> Light and Graphite -> Dark won't notify a pref observer.
        // This explicit selection supersedes the backed-up native scheme.
        releasePalette(true);
      }
    }
    const events = ["command", "input", "change"];
    for (const type of events) group.addEventListener(type, onChoice, true);
    group.addEventListener("syncfrompreference", refresh);
    group.appendChild(radio);
    record.general = {
      group, refresh,
      dispose() {
        group.removeEventListener("syncfrompreference", refresh);
        for (const type of events) group.removeEventListener(type, onChoice, true);
        if (group.selectedItem === radio) group.value = String(hostScheme());
        radio.remove();
      },
    };
    refresh();
  }

  function bindPreferences(doc, record) {
    const live = () => active && attached.get(doc) === record &&
      !record.win.closed && record.win.document === doc;
    record.scheme = record.win.matchMedia("(prefers-color-scheme: dark)");
    record.onScheme = () => { if (live()) updatePreview(doc, record); };
    record.onLoad = event => {
      if (event.target.id === "zotero-prefpane-general" && live()) {
        bindGeneral(doc, record, live);
        return;
      }
      if (event.target.id !== "zt-theme" || !live()) return;
      record.onScheme();
      bindStrengths(event.target, record, live);
      const language = helpLanguage(Zotero.locale || Services.locale.appLocaleAsBCP47);
      if (!language || record.help?.host === event.target) return;
      record.help?.dispose();
      const scope = {};
      Services.scriptloader.loadSubScript("chrome://zotero-themes/content/help/panel.js", scope);
      const { AddonManager } = ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs");
      const { AddonUpdateChecker } = ChromeUtils.importESModule("resource://gre/modules/addons/AddonUpdateChecker.sys.mjs");
      record.help = scope.mountHelp(event.target, {
        id, version, language, AddonManager, AddonUpdateChecker, live, openURL: url => Zotero.launchURL(url),
      });
    };
    record.onCard = event => {
      if (event.button !== 0 || !live()) return;
      const target = event.target;
      const card = target.closest?.("#zt-original button[data-mode]");
      if (card) useZotero(card.dataset.mode === "dark");
      // Re-selecting a checked Style radio produces no preference change.
      // Observe its normal activation without taking over the control.
      if ((!palette && !draft) || target.localName !== "input" || target.type !== "radio" ||
          !target.checked || target.disabled || event.defaultPrevented) return;
      if (target.matches('#tab-appearance .appearance-palettes input[name="zoterostyle-palette"]') &&
          target.value === stylePalette()) {
        releasePalette();
      } else if (target.matches('#tab-appearance .appearance-schemes input[name="zoterostyle-scheme"]') &&
          target.value === ["dark", "light", "auto"][hostScheme()]) {
        releasePalette(true);
      }
    };
    record.scheme.addEventListener("change", record.onScheme);
    doc.addEventListener("load", record.onLoad, true);
    doc.addEventListener("click", record.onCard);
    bindGeneral(doc, record, live);
    const host = doc.getElementById("zt-theme");
    if (host) bindStrengths(host, record, live);
  }

  function setAttribute(root, name, value) {
    if (root.getAttribute(name) === value) return;
    if (value) root.setAttribute(name, value);
    else root.removeAttribute(name);
  }

  function sheet(record, name, wanted) {
    const { win, sheets } = record;
    if (sheets.has(name) === wanted) return;
    const url = "chrome://zotero-themes/content/styles/" + name + ".css";
    const utils = win.windowUtils;
    try {
      if (wanted) {
        utils.loadSheetUsingURIString(url, utils.USER_SHEET);
        sheets.add(name);
      } else {
        utils.removeSheetUsingURIString(url, utils.USER_SHEET);
        sheets.delete(name);
      }
    } catch (error) {
      Zotero.logError(error);
    }
  }

  function draftFor(record) {
    return customMode && (record.style === "main" || record.style === "prefs") && draft;
  }

  // Dragging changes only the library and preferences windows, without
  // touching saved cards, the native scheme or the contents of reader tabs.
  function paintPalette(doc, record) {
    const root = doc.documentElement, temporary = draftFor(record);
    const card = temporary || cards.get(palette);
    const enabled = Boolean(temporary || palette);
    applyCustom(root, record, card);
    setAttribute(root, "data-zt-palette", card ? (card.dark ? "dark" : "custom") : palette);
    paintStrength(root, temporary || !palette ? 10000 : strengths.get(palette));
    sheet(record, "palette", enabled);
    if (record.style === "main") {
      sheet(record, "appearance", enabled || Boolean(list));
    } else if (record.style === "prefs") {
      setAttribute(root, "data-zt-window", enabled ? "prefs" : null);
      sheet(record, "windows", enabled);
    }
  }

  function update(doc, record) {
    const { win, style } = record;
    if (win.closed || win.document !== doc || !doc.documentElement) {
      remove(doc);
      return;
    }
    if (style === "main" || style === "prefs" || style === "manager") {
      sheet(record, style, icons);
    }
    if (style === "manager") return;
    const root = doc.documentElement;
    paintPalette(doc, record);
    if (style === "main") {
      setAttribute(root, "data-zt-list", list);
    } else if (style === "prefs") {
      record.general?.refresh();
      record.sliders?.update();
      updatePreview(doc, record);
    } else if (style === "outline" || READING_FRAMES.has(doc.documentURI)) {
      setAttribute(root, "data-zt-window", palette ? style : null);
      sheet(record, "reading", Boolean(palette));
    } else {
      setAttribute(root, "data-zt-window", palette ? style : null);
      sheet(record, "windows", Boolean(palette));
    }
  }

  function remove(doc) {
    const record = attached.get(doc);
    if (!record) return;
    attached.delete(doc);
    const { win, unload, sheets, style } = record;
    if (style === "prefs") {
      record.sliders?.dispose();
      record.general?.dispose();
      record.help?.dispose();
      record.scheme.removeEventListener("change", record.onScheme);
      doc.removeEventListener("load", record.onLoad, true);
      doc.removeEventListener("click", record.onCard);
    }
    win.removeEventListener("unload", unload);
    if (win.closed || win.document !== doc) return;
    if (style === "prefs") doc.documentElement?.removeAttribute("data-zt-preview");
    if (style !== "manager") {
      applyCustom(doc.documentElement, record, undefined);
      doc.documentElement?.style.removeProperty("--zt-strength");
      doc.documentElement?.removeAttribute("data-zt-palette");
      doc.documentElement?.removeAttribute(style === "main" ? "data-zt-list" : "data-zt-window");
    }
    for (const name of sheets) sheet(record, name, false);
  }

  function apply(doc) {
    if (!active || !doc || attached.has(doc)) return;
    // Zotero uses a restricted resource principal for its own editor/reader.
    // Match only exact packaged documents. Never style arbitrary reader content.
    const frame = READING_FRAMES.get(doc.documentURI);
    const style = frame || STYLES.get(doc.documentURI);
    if (!style) return;
    if (frame) {
      if (doc.nodePrincipal.originNoSuffix !== "resource://zotero") return;
    } else if (!doc.nodePrincipal.isSystemPrincipal) return;
    const win = doc.defaultView;
    if (!win || win.closed || win.document !== doc) return;
    const unload = () => remove(doc);
    const record = { win, style, unload, sheets: new Set() };
    attached.set(doc, record);
    win.addEventListener("unload", unload, { once: true });
    if (style === "prefs") bindPreferences(doc, record);
    update(doc, record);
  }

  // Also cover existing tabs on enable/upgrade, including the nested PDF viewer.
  function applyExisting(doc) {
    if (!doc) return;
    apply(doc);
    if (!doc.nodePrincipal.isSystemPrincipal && !READING_FRAMES.has(doc.documentURI)) return;
    for (const frame of doc.querySelectorAll("browser, iframe")) {
      const child = frame.contentDocument;
      if (child && (READING_FRAMES.has(child.documentURI) || STYLES.has(child.documentURI))) {
        applyExisting(child);
      }
    }
  }

  const documents = { observe: apply };
  // A temporary override belongs to Themes only until the next native
  // command. Keep the original value across palette changes and restarts.
  const backupKey = BRANCH + "schemeOverride";
  const prefs = Services.prefs;
  let writingScheme = false;
  function hostScheme() {
    return prefs.getIntPref(NATIVE_SCHEME, 2);
  }

  function forgetScheme() {
    if (prefs.prefHasUserValue(backupKey)) prefs.clearUserPref(backupKey);
  }

  // Only change our own family. Keep both saved color cards, list and icons.
  // A color-only choice restores the user's native light/dark/auto preference.
  function releasePalette(explicitScheme = false) {
    if (!active || (!palette && !draft)) return;
    if (explicitScheme) forgetScheme();
    prefs.setStringPref(BRANCH + "family", "zotero");
  }

  function stylePalette() {
    return prefs.getStringPref(STYLE_PALETTE, "original");
  }

  let lastStylePalette;
  const styleChoice = {
    observe(subject, topic, key) {
      if (!active || key !== STYLE_PALETTE) return;
      const next = stylePalette();
      if (next === lastStylePalette) return;
      lastStylePalette = next;
      releasePalette();
    },
  };

  function writeScheme(value) {
    writingScheme = true;
    try {
      if (value === "default") prefs.clearUserPref(NATIVE_SCHEME);
      else prefs.setIntPref(NATIVE_SCHEME, Number(value));
    } finally {
      writingScheme = false;
    }
  }

  function syncScheme(selected) {
    const saved = /^(default|[012]):([01])$/.exec(prefs.getStringPref(backupKey, ""));
    const current = hostScheme();
    if (saved && Number(saved[2]) !== current) {
      // A different setting won while Themes was not running.
      forgetScheme();
      if (selected) prefs.setStringPref(BRANCH + "family", "zotero");
      return;
    }
    if (prefs.prefIsLocked(NATIVE_SCHEME)) return;
    if (!selected) {
      if (saved) {
        writeScheme(saved[1]);
        forgetScheme();
      }
      return;
    }
    const target = darkPalette(selected) ? 0 : 1;
    if (current === target || ![0, 1, 2].includes(current)) return;
    const original = saved ? saved[1] : prefs.prefHasUserValue(NATIVE_SCHEME) ? current : "default";
    prefs.setStringPref(backupKey, original + ":" + target);
    writeScheme(target);
  }

  // Observe Zotero, without intercepting or replacing any add-on button.
  const nativeScheme = {
    observe(subject, topic, key) {
      if (!writingScheme && key === NATIVE_SCHEME) releasePalette(true);
    },
  };

  const settings = {
    observe(subject, topic, key) {
      if (!active || key === backupKey) return;
      if (key?.startsWith(STRENGTH)) {
        const name = key.slice(STRENGTH.length);
        if (!strengths.has(name)) return;
        for (const record of attached.values()) record.sliders?.invalidate(name);
        const value = readStrength(name);
        if (strengths.get(name) !== value) {
          strengths.set(name, value);
          refreshStrength(name);
        }
        return;
      }
      const previousPalette = palette;
      if (!key || key === CUSTOM_CARDS) loadCards();
      icons = Services.prefs.getBoolPref(BRANCH + "enabled", true);
      const family = prefs.getStringPref(BRANCH + "family", "zotero");
      customMode = family === "custom";
      palette = family === "common"
        ? choice("commonPalette", PALETTES, "blue") : null;
      if (customMode) {
        const selected = prefs.getStringPref(CUSTOM_SELECTION, "");
        palette = cards.has(selected) ? selected : cards.keys().next().value || null;
      }
      list = Services.prefs.getStringPref(BRANCH + "listFamily", "zotero") === "plugin"
        ? choice("pluginList", LIST_STYLES, "stripe") : null;
      if (previousPalette !== palette || (customMode && key === CUSTOM_CARDS)) {
        if (previousPalette && previousPalette !== palette) {
          for (const record of attached.values()) record.sliders?.invalidate(previousPalette);
        }
        syncScheme(palette);
      }
      for (const [doc, record] of attached) update(doc, record);
    },
  };

  return {
    start() {
      migrate();
      for (const name of PALETTES) strengths.set(name, readStrength(name));
      active = true;
      lastStylePalette = stylePalette();
      prefs.addObserver(STYLE_PALETTE, styleChoice);
      prefs.addObserver(NATIVE_SCHEME, nativeScheme);
      prefs.addObserver(BRANCH, settings);
      settings.observe();
      Services.obs.addObserver(documents, "document-element-inserted");
      for (const win of Services.wm.getEnumerator(null)) {
        applyExisting(win.document);
      }
    },
    stop() {
      active = false;
      prefs.removeObserver(STYLE_PALETTE, styleChoice);
      prefs.removeObserver(NATIVE_SCHEME, nativeScheme);
      prefs.removeObserver(BRANCH, settings);
      Services.obs.removeObserver(documents, "document-element-inserted");
      for (const doc of attached.keys()) remove(doc);
      syncScheme(null);
    },
  };
}

// Initialize the add-on's own default once per installation. Explicit Off
// and any later changes in the plugin manager belong to the user.
async function initializeUpdates(id, current) {
  try {
    const { AddonManager } = ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs");
    const addon = await AddonManager.getAddonByID(id);
    if (session !== current || !addon || addon.id !== id) return;
    const key = BRANCH + "updatesInitializedFor";
    const installed = String(addon.installDate?.getTime() || "installed");
    if (Services.prefs.getStringPref(key, "") === installed) return;
    if (addon.applyBackgroundUpdates === AddonManager.AUTOUPDATE_DEFAULT) {
      addon.applyBackgroundUpdates = AddonManager.AUTOUPDATE_ENABLE;
      if (addon.applyBackgroundUpdates !== AddonManager.AUTOUPDATE_ENABLE) return;
    }
    Services.prefs.setStringPref(key, installed);
  } catch (error) {
    Zotero.debug("[Zotero Themes] Could not initialize automatic updates. " + error);
  }
}

async function startup({ id, version, rootURI, resourceURI }) {
  const current = session = {};
  await Zotero.initializationPromise;
  if (session !== current) return;

  const base = (rootURI || resourceURI.spec).replace(/\/?$/, "/");
  const manager = Components.classes["@mozilla.org/addons/addon-manager-startup;1"]
    .getService(Components.interfaces.amIAddonManagerStartup);
  current.chrome = manager.registerChrome(Services.io.newURI(base + "manifest.json"), [
    ["content", "zotero-themes", base],
  ]);
  current.theme = createTheme({ id, version });
  current.theme.start();
  void initializeUpdates(id, current);

  // Zotero owns the preference pane and unregisters it on plugin shutdown.
  const pane = await Zotero.PreferencePanes.register({
    pluginID: id,
    label: "Zotero Themes",
    image: "chrome://zotero-themes/content/theme.svg",
    src: base + "preferences.xhtml",
  });
  if (session !== current) Zotero.PreferencePanes.unregister(pane);
}

function shutdown() {
  const current = session;
  session = undefined;
  try {
    current?.theme?.stop();
  } finally {
    current?.chrome?.destruct();
  }
}

function install() {}
function uninstall() {}
