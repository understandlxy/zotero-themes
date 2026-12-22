const BRANCH = "extensions.zoterothemes.";
const NATIVE_SCHEME = "browser.theme.toolbar-theme";
const PALETTES = ["blue", "mint", "cream", "iris", "rose", "dark"];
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

function createTheme({ id, version }) {
  const attached = new Map();
  let active = false;
  let icons, palette, list;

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
    setAttribute(doc.documentElement, "data-zt-preview", palette || "original-" + native);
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
        forgetScheme();
        prefs.setStringPref(BRANCH + "family", "zotero");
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
      const language = helpLanguage(Zotero.locale || Services.locale.appLocaleAsBCP47);
      if (!language || record.help?.host === event.target) return;
      record.help?.dispose();
      const scope = {};
      Services.scriptloader.loadSubScript("chrome://zotero-themes/content/help/panel.js", scope);
      const { AddonManager } = ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs");
      record.help = scope.mountHelp(event.target, {
        id, version, language, AddonManager, live, openURL: url => Zotero.launchURL(url),
      });
    };
    record.onCard = event => {
      const card = event.target.closest?.("#zt-original button[data-mode]");
      if (card && event.button === 0 && live()) useZotero(card.dataset.mode === "dark");
    };
    record.scheme.addEventListener("change", record.onScheme);
    doc.addEventListener("load", record.onLoad, true);
    doc.addEventListener("click", record.onCard);
    bindGeneral(doc, record, live);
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
    setAttribute(root, "data-zt-palette", palette);
    sheet(record, "palette", Boolean(palette));
    if (style === "main") {
      setAttribute(root, "data-zt-list", list);
      sheet(record, "appearance", Boolean(palette || list));
    } else if (style === "outline" || READING_FRAMES.has(doc.documentURI)) {
      setAttribute(root, "data-zt-window", palette ? style : null);
      sheet(record, "reading", Boolean(palette));
    } else {
      setAttribute(root, "data-zt-window", palette ? style : null);
      sheet(record, "windows", Boolean(palette));
      if (style === "prefs") {
        record.general?.refresh();
        updatePreview(doc, record);
      }
    }
  }

  function remove(doc) {
    const record = attached.get(doc);
    if (!record) return;
    attached.delete(doc);
    const { win, unload, sheets, style } = record;
    if (style === "prefs") {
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
    const target = selected === "dark" ? 0 : 1;
    if (current === target || ![0, 1, 2].includes(current)) return;
    const original = saved ? saved[1] : prefs.prefHasUserValue(NATIVE_SCHEME) ? current : "default";
    prefs.setStringPref(backupKey, original + ":" + target);
    writeScheme(target);
  }

  // Observe Zotero, without intercepting or replacing any add-on button.
  const nativeScheme = {
    observe(subject, topic, key) {
      if (!active || writingScheme || key !== NATIVE_SCHEME || !palette) return;
      forgetScheme();
      prefs.setStringPref(BRANCH + "family", "zotero");
    },
  };

  const settings = {
    observe(subject, topic, key) {
      if (!active || key === backupKey) return;
      const previousPalette = palette;
      icons = Services.prefs.getBoolPref(BRANCH + "enabled", true);
      palette = Services.prefs.getStringPref(BRANCH + "family", "zotero") === "common"
        ? choice("commonPalette", PALETTES, "blue") : null;
      list = Services.prefs.getStringPref(BRANCH + "listFamily", "zotero") === "plugin"
        ? choice("pluginList", LIST_STYLES, "stripe") : null;
      if (previousPalette !== palette) syncScheme(palette);
      for (const [doc, record] of attached) update(doc, record);
    },
  };

  return {
    start() {
      migrate();
      active = true;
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
