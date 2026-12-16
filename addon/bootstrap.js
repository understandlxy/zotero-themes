const ENABLED = "extensions.zoterothemes.enabled";
const STYLES = new Map([
  ["chrome://zotero/content/zoteroPane.xhtml", "main"],
  ["chrome://zotero/content/preferences/preferences.xhtml", "prefs"],
  ["chrome://mozapps/content/extensions/aboutaddons.html", "manager"],
  ["about:addons", "manager"],
]);

let session;

function createTheme() {
  const attached = new Map();
  let enabled = false;

  function remove(doc) {
    const record = attached.get(doc);
    if (!record) return;
    attached.delete(doc);
    const { win, url, unload } = record;
    win.removeEventListener("unload", unload);
    if (win.closed || win.document !== doc) return;
    try {
      win.windowUtils.removeSheetUsingURIString(url, win.windowUtils.USER_SHEET);
    } catch (error) {
      Zotero.logError(error);
    }
  }

  function apply(doc) {
    if (!enabled || !doc || attached.has(doc)) return;
    const style = STYLES.get(doc.documentURI);
    if (!style || !doc.nodePrincipal.isSystemPrincipal) return;
    const win = doc.defaultView;
    if (!win || win.closed || win.document !== doc) return;
    const url = "chrome://zotero-themes/content/styles/" + style + ".css";
    const unload = () => remove(doc);
    try {
      // A user sheet can override inline icons without touching menu commands.
      win.windowUtils.loadSheetUsingURIString(url, win.windowUtils.USER_SHEET);
      attached.set(doc, { win, url, unload });
      win.addEventListener("unload", unload, { once: true });
    } catch (error) {
      Zotero.logError(error);
    }
  }

  const documents = { observe: apply };

  function setEnabled(value) {
    if (enabled === value) return;
    enabled = value;
    if (!enabled) {
      Services.obs.removeObserver(documents, "document-element-inserted");
      for (const doc of attached.keys()) remove(doc);
      return;
    }
    Services.obs.addObserver(documents, "document-element-inserted");
    for (const win of Services.wm.getEnumerator(null)) {
      const doc = win.document;
      apply(doc);
      // Zotero displays the add-on manager in an embedded browser.
      if (doc.documentURI === "chrome://zotero/content/standalone/basicViewer.xhtml") {
        apply(doc.querySelector("browser")?.contentDocument);
      }
    }
  }

  const settings = {
    observe() { setEnabled(Services.prefs.getBoolPref(ENABLED, true)); },
  };
  return {
    start() {
      Services.prefs.addObserver(ENABLED, settings);
      settings.observe();
    },
    stop() {
      Services.prefs.removeObserver(ENABLED, settings);
      setEnabled(false);
    },
  };
}

async function startup({ id, rootURI, resourceURI }) {
  const current = session = {};
  await Zotero.initializationPromise;
  if (session !== current) return;

  const base = (rootURI || resourceURI.spec).replace(/\/?$/, "/");
  const manager = Components.classes["@mozilla.org/addons/addon-manager-startup;1"]
    .getService(Components.interfaces.amIAddonManagerStartup);
  current.chrome = manager.registerChrome(Services.io.newURI(base + "manifest.json"), [
    ["content", "zotero-themes", base],
  ]);
  current.theme = createTheme();
  current.theme.start();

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
