// Only validated RGB values reach CSS and the preview sprite. Names are text.
function normalizeHex(input) {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(input.trim());
  if (!match) return null;
  const digits = match[1].toUpperCase();
  return "#" + (digits.length === 3 ? digits.replace(/./g, "$&$&") : digits);
}

function rgb(hex) {
  return hex.slice(1).match(/../g).map(part => parseInt(part, 16));
}

function hexColor(channels) {
  return "#" + channels.map(n => Math.round(n).toString(16).padStart(2, "0")).join("").toUpperCase();
}

function mix(a, b, t) {
  const end = rgb(b);
  return hexColor(rgb(a).map((n, i) => n + (end[i] - n) * t));
}

function luminance(hex) {
  const [r, g, b] = rgb(hex).map(n => {
    const c = n / 255;
    return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
  });
  return .2126 * r + .7152 * g + .0722 * b;
}

function paletteFor(hex, dark) {
  // Preserve the chosen accent whenever it can carry a label on a solid row.
  // Use a lighter/darker variant for contrast even for pure white or black.
  const paper = dark ? "#17191D" : "#FFFFFF", text = dark ? "#FFFFFF" : "#000000";
  let accent = hex;
  for (let i = 1; i <= 20; i++) {
    if (dark ? luminance(accent) >= .31 : luminance(accent) <= .176) break;
    accent = mix(hex, text, i / 20);
  }
  const tint = amount => mix(paper, accent, amount);
  return {
    bar: tint(dark ? .10 : .20), rail: tint(dark ? .15 : .11), toolbar: tint(dark ? .18 : .065),
    bg: tint(dark ? .035 : .008), stripe: tint(dark ? .09 : .06),
    line: tint(.30), focus: tint(dark ? .32 : .245), accent,
    ink: mix(text, accent, .23), sub: mix(dark ? "#C8C8C8" : "#555555", accent, .27),
    strong: mix(text, accent, .63), tile: tint(dark ? .17 : .025),
  };
}

function readCards(raw) {
  const cards = new Map();
  let values;
  try { values = JSON.parse(raw); } catch { return cards; }
  if (!Array.isArray(values)) return cards;
  for (const item of values) {
    if (typeof item?.id !== "string" || !/^user-[0-9a-f-]{36}$/.test(item.id) ||
        typeof item.hex !== "string" || typeof item.name !== "string" ||
        typeof item.dark !== "boolean" || cards.has(item.id)) continue;
    const hex = normalizeHex(item.hex);
    if (!hex) continue;
    const { id, dark } = item;
    const name = item.name.trim().slice(0, 32) || hex;
    cards.set(id, { id, name, hex, dark, colors: paletteFor(hex, dark) });
  }
  return cards;
}

function fromHSV(h, s, v) {
  return hexColor([5, 3, 1].map(n => {
    const k = (n + h / 60) % 6;
    return 255 * v * (1 - s * Math.max(0, Math.min(k, 4 - k, 1)));
  }));
}

function toHSV(hex, previousHue) {
  const [r, g, b] = rgb(hex).map(n => n / 255);
  const v = Math.max(r, g, b), d = v - Math.min(r, g, b);
  let h = previousHue;
  if (d) {
    const sector = v === r ? (g - b) / d : v === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h = (sector * 60 + 360) % 360;
  }
  return [h, v ? d / v : 0, v];
}

// Accept one pair of labelled lines, with optional Markdown formatting.
// Neither the text nor any other preferences are evaluated or imported.
function parseThemeReply(text) {
  if (text.length > 4096) return null;
  const lines = text.trim().split(/\r\n?|\n/).map(line => line.trim()).filter(Boolean);
  if (/^```(?:text|plaintext)?$/i.test(lines[0]) && lines.at(-1) === "```") {
    lines.shift();
    lines.pop();
  }
  if (lines.length !== 2) return null;
  const [first, second] = lines.map(line => line.replace(/^[-*•]\s+/, "").replace(/\*\*|`/g, "").trim());
  const name = /^(?:名称|名稱|主题名称|主題名稱|name)\s*[:：]\s*(.+)$/i.exec(first)?.[1].trim();
  const color = /^(?:颜色|顏色|色码|色碼|颜色代码|color|colour)\s*[:：]\s*(#?[a-f\d]{6})$/i.exec(second);
  if (!name || name.length > 32 || /[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/.test(name) || !color) return null;
  return { name, hex: normalizeHex(color[1]) };
}

// Keep the rotation across editor openings, without storing user data. Jump
// five stops on the 12-color wheel so consecutive prompts are far apart.
// With 17 scenes, the same hue and scene meet again after 204 prompts.
let promptIndex;
function nextPrompt(el, tone) {
  const text = id => el("ai-" + id).textContent.trim();
  const hues = text("hues").split("|");
  const scenes = text("scenes").split("|");
  promptIndex ??= Math.floor(Math.random() * hues.length * scenes.length);
  const hue = hues[(promptIndex * 5) % hues.length];
  const prompt = text("prompt")
    .replace("%HUE%", hue)
    .replace("%SCENE%", scenes[promptIndex % scenes.length]);
  promptIndex++;
  return { text: text(tone) + "\n" + prompt, hue };
}

function bindEditor(el, listen, copyText, save, focusCard, sample, valid, previewDraft) {
  const editor = el("editor"), pad = el("pad"), hue = el("hue"), code = el("hex");
  const ai = el("ai"), reply = el("ai-input"), name = el("name");
  const copied = el("ai-copied");
  const dropper = el("eyedropper"), failure = el("sample-error");
  const win = editor.ownerDocument.defaultView;
  let sampling;
  dropper.hidden = !sample;
  function stopSampling() {
    if (!failure.hidden) failure.hidden = true;
    if (!sampling) return;
    sampling.abort();
    sampling = null;
    dropper.removeAttribute("aria-busy");
  }
  listen(dropper, "click", async () => {
    if (!sample || sampling || editor.hidden || !ai.hidden) return;
    const request = sampling = new win.AbortController();
    failure.hidden = true;
    dropper.setAttribute("aria-busy", "true");
    const timer = win.setTimeout(stopSampling, 120000);
    request.signal.addEventListener("abort", () => win.clearTimeout(timer), { once: true });
    const current = () => sampling === request && valid() && !editor.hidden && ai.hidden &&
      dropper.getClientRects().length > 0;
    try {
      const hex = await sample(request.signal);
      if (!current() || !hex) return;
      sampling = null;
      dropper.removeAttribute("aria-busy");
      code.value = hex;
      parse();
    } catch (error) {
      if (current()) {
        failure.hidden = false;
        win.Zotero?.debug?.("[Zotero Themes] Eyedropper: " + error.message, 2);
      }
    } finally {
      win.clearTimeout(timer);
      if (sampling === request) {
        sampling = null;
        dropper.removeAttribute("aria-busy");
      }
    }
  });
  let manualDraft, promptTone, editing;
  let h = 0, s = 0, v = 1, pointer = null;
  const draft = el("draft"), title = draft.querySelector(".zt-title");
  let frame = null, last;
  function paint() {
    frame = null;
    if (!valid() || editor.hidden || editing) return;
    const hex = normalizeHex(code.value);
    if (!hex || code.disabled) return;
    const dark = el("tone").value === "dark";
    const label = name.value.trim() || hex;
    if (title.textContent !== label) title.textContent = label;
    if (last?.hex === hex && last.dark === dark) return;
    const colors = paletteFor(hex, dark);
    draft.style.setProperty("--zt-sample", hex);
    for (const [key, color] of Object.entries(colors)) draft.style.setProperty("--draft-" + key, color);
    el("new").hidden = true;
    draft.hidden = false;
    last = { hex, dark, colors };
    previewDraft(last);
  }
  function queuePaint() {
    if (editing || editor.hidden || frame !== null) return;
    if (!last) paint();
    else frame = win.requestAnimationFrame(paint);
  }
  function clearDraft() {
    if (frame !== null) win.cancelAnimationFrame(frame);
    frame = null;
    if (!last) return;
    last = null;
    draft.hidden = true;
    el("new").hidden = false;
    previewDraft(null);
  }
  const leave = () => {
    stopSampling();
    if (!editing && !editor.hidden) close();
  };
  listen(el("appearance"), "toggle", () => { if (!el("appearance").open) leave(); });
  listen(editor.closest("#zt-theme"), "unload", leave);
  const navigation = editor.ownerDocument.getElementById("prefs-navigation");
  if (navigation) listen(navigation, "select", leave);
  function render(typing = false) {
    stopSampling();
    const hex = fromHSV(h, s, v);
    if (!typing) code.value = hex;
    el("invalid").hidden = true;
    code.removeAttribute("aria-invalid");
    el("add").disabled = false;
    el("swatch").style.backgroundColor = hex;
    el("name").placeholder = hex;
    editor.style.setProperty("--hue", "hsl(" + h + " 100% 50%)");
    pad.style.setProperty("--s", s * 100 + "%");
    pad.style.setProperty("--v", (1 - v) * 100 + "%");
    pad.setAttribute("aria-description", hex);
    queuePaint();
  }
  function parse() {
    const hex = normalizeHex(code.value);
    if (!hex) {
      stopSampling();
      el("invalid").hidden = false;
      el("add").disabled = true;
      code.setAttribute("aria-invalid", "true");
      return;
    }
    [h, s, v] = toHSV(hex, h);
    hue.value = String(h);
    render(true);
  }
  function copyPrompt() {
    promptTone = el("tone").value;
    const prompt = nextPrompt(el, promptTone === "dark" ? "dark" : "light");
    const fallback = el("ai-fallback");
    fallback.value = "";
    try {
      copyText(prompt.text);
    } catch {
      fallback.value = prompt.text;
    }
    showCopyStatus();
    if (!fallback.value) {
      editor.ownerDocument.l10n.setAttributes(copied, "zt-ai-copied", { hue: prompt.hue });
      for (const animation of copied.getAnimations()) animation.cancel();
      if (!editor.ownerDocument.defaultView.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        copied.animate([
          { backgroundColor: "color-mix(in srgb, currentColor 18%, transparent)" },
          { backgroundColor: "transparent" },
        ], { duration: 950, easing: "ease-in" });
      }
      reply.focus();
    } else {
      fallback.focus();
      fallback.select();
    }
  }
  function showStatus(state) {
    for (const message of el("ai-status").children) {
      message.hidden = message.id !== "zt-ai-" + state;
    }
    el("ai-fallback").hidden = state !== "failed";
  }
  function showCopyStatus() {
    if (ai.hidden) return;
    const changed = promptTone !== el("tone").value;
    showStatus(changed ? "changed" : el("ai-fallback").value ? "failed" : "copied");
  }
  function readReply() {
    const result = parseThemeReply(reply.value);
    const empty = !reply.value.trim();
    if (empty) showCopyStatus();
    else showStatus(result ? "ready" : "error");
    reply.setAttribute("aria-invalid", String(!empty && !result));
    code.disabled = name.disabled = !result;
    if (result) {
      code.placeholder = "#258067";
      code.value = result.hex;
      name.value = result.name;
      parse();
    } else {
      code.value = name.value = name.placeholder = code.placeholder = "";
      el("swatch").style.backgroundColor = "transparent";
      el("invalid").hidden = true;
      code.removeAttribute("aria-invalid");
      el("add").disabled = true;
    }
  }
  function setAI(enabled) {
    stopSampling();
    dropper.hidden = enabled || !sample;
    ai.hidden = !enabled;
    el("picker").hidden = enabled;
    editor.toggleAttribute("data-ai", enabled);
    el("ai-toggle").setAttribute("aria-expanded", String(enabled));
    reply.value = "";
    if (enabled) {
      manualDraft = { hex: code.value, name: name.value, placeholder: name.placeholder };
      readReply();
      copyPrompt();
    } else {
      // Keep a valid import for fine-tuning. With no result, restore the draft.
      if (code.disabled && manualDraft) {
        code.value = manualDraft.hex;
        name.value = manualDraft.name;
        name.placeholder = manualDraft.placeholder;
      }
      manualDraft = null;
      code.disabled = name.disabled = false;
      code.placeholder = "#258067";
      parse();
    }
  }
  listen(el("ai-toggle"), "click", () => setAI(ai.hidden));
  listen(el("ai-copy"), "click", copyPrompt);
  listen(el("tone"), "select", showCopyStatus);
  listen(el("tone"), "select", queuePaint);
  listen(name, "input", queuePaint);
  listen(reply, "input", readReply);
  listen(code, "input", parse);
  listen(hue, "input", () => { h = hue.valueAsNumber; render(); });
  const clamp = x => Math.min(1, Math.max(0, x));
  function pick(e) {
    if (pointer !== e.pointerId) return;
    const r = pad.getBoundingClientRect();
    if (!r.width || !r.height) return;
    s = clamp((e.clientX - r.left) / r.width);
    v = 1 - clamp((e.clientY - r.top) / r.height);
    render();
  }
  listen(pad, "pointerdown", e => {
    if (e.button !== 0 || !e.isPrimary) return;
    pad.setPointerCapture(e.pointerId);
    pointer = e.pointerId;
    pick(e);
  });
  listen(pad, "pointermove", pick);
  listen(pad, "lostpointercapture", () => { pointer = null; });
  listen(pad, "keydown", e => {
    const step = e.shiftKey ? .1 : .01;
    if (e.key === "ArrowLeft") s = clamp(s - step);
    else if (e.key === "ArrowRight") s = clamp(s + step);
    else if (e.key === "ArrowDown") v = clamp(v - step);
    else if (e.key === "ArrowUp") v = clamp(v + step);
    else return;
    e.preventDefault();
    render();
  });
  function open(card) {
    editing = card;
    el("confirm").hidden = true;
    if (!ai.hidden) setAI(false);
    editor.ownerDocument.l10n.setAttributes(el("add"), card ? "zt-custom-save" : "zt-custom-add");
    name.value = card && card.name !== card.hex ? card.name : "";
    el("tone").value = card?.dark ? "dark" : "light";
    code.value = card?.hex ?? "#258067";
    editor.hidden = false;
    parse();
    editor.scrollIntoView({ block: "nearest" });
    const field = card ? name : code;
    field.focus();
    field.select();
  }
  function close() {
    stopSampling();
    clearDraft();
    editor.hidden = true;
    editing = null;
  }
  listen(el("new"), "click", () => open(null));
  listen(el("cancel"), "click", () => {
    const id = editing?.id;
    close();
    focusCard(id);
  });
  listen(editor, "keydown", e => {
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === "Escape" && sampling) stopSampling();
    else if (e.key === "Escape") el("cancel").click();
    else if (e.key === "Enter" && e.target.type === "text") el("add").click();
    else return;
    e.preventDefault();
    e.stopPropagation();
  });
  listen(el("add"), "click", () => {
    const hex = normalizeHex(code.value);
    if (editor.hidden || code.disabled || !hex) return;
    const card = editing;
    close();
    save(card, { hex, name: name.value.trim() || hex, dark: el("tone").value === "dark" });
  });
  return { open, close };
}

// Reuse the built-in library and list artwork. Only its palette is replaced.
function artwork(sprite, colors) {
  const vars = Object.entries(colors).map(([k, v]) => "--" + k + ":" + v).join(";");
  const svg = sprite.replace('<g class="sheets">', '<g class="sheets" style="' + vars + '">');
  return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
}

function mountCustom(host, { live, create, makeStrip, forgetStrip, select, store, getSprite, copyText, sample, previewDraft }) {
  const doc = host.ownerDocument, win = doc.defaultView;
  const el = id => host.querySelector("#zt-" + id);
  const grid = el("custom-grid"), list = el("list"), summary = host.querySelector(".zt-custom-summary");
  const events = new win.AbortController();
  const valid = () => !events.signal.aborted && live() && host.isConnected;
  const listen = (node, type, fn) => node.addEventListener(type, event => {
    if (valid()) fn(event);
  }, { signal: events.signal });
  let cards, selected, removing, sprite;
  const buttons = new Map();
  function focusCard(id) {
    (buttons.get(id) || el("new")).focus();
  }
  function saveCard(card, values) {
    if (!card) {
      const id = "user-" + win.crypto.randomUUID();
      store([...cards.values(), { id, ...values }], id);
      focusCard(id);
      return;
    }
    if (cards.get(card.id) !== card) return;
    // Keep the ID (and its strength), card order and active selection.
    if (card.hex !== values.hex || card.name !== values.name || card.dark !== values.dark) {
      store([...cards.values()].map(item => item === card ? { id: card.id, ...values } : item), selected);
    }
    focusCard(card.id);
  }
  const editor = bindEditor(el, listen, copyText, saveCard, focusCard, sample, valid, previewDraft);
  function preview() {
    const active = buttons.get(selected);
    if (active) list.style.setProperty("--art", active.style.getPropertyValue("--art"));
    else list.style.removeProperty("--art");
  }
  function draw() {
    if (!sprite) return;
    for (const [id, button] of buttons) {
      button.style.setProperty("--art", artwork(sprite, cards.get(id).colors));
    }
    preview();
  }
  function rebuild() {
    for (const [id, button] of buttons) {
      forgetStrip(id);
      button.parentNode.remove();
    }
    buttons.clear();
    editor.close();
    el("confirm").hidden = true;
    removing = null;
    const fragment = doc.createDocumentFragment();
    for (const card of cards.values()) {
      const item = create("div"), button = create("button"), remove = create("button");
      const image = create("span"), title = create("span");
      item.className = "zt-item";
      item.dataset.id = card.id;
      button.type = remove.type = "button";
      button.className = "zt-pick";
      button.style.setProperty("--zt-sample", card.hex);
      button.toggleAttribute("data-dark", card.dark);
      button.title = card.name === card.hex ? card.hex : card.name + " · " + card.hex;
      image.className = "zt-art";
      title.className = "zt-title";
      title.textContent = card.name;
      button.append(image, title);
      const edit = create("button");
      edit.type = "button";
      edit.className = "zt-edit";
      doc.l10n.setAttributes(edit, "zt-custom-edit", { name: card.name });
      const svg = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("width", "13");
      svg.setAttribute("height", "13");
      svg.setAttribute("aria-hidden", "true");
      const pencil = doc.createElementNS(svg.namespaceURI, "path");
      pencil.setAttribute("d", "M4 16 16.5 3.5a2.8 2.8 0 0 1 4 4L8 20l-5 1zM14 6l4 4");
      pencil.setAttribute("fill", "none");
      pencil.setAttribute("stroke", "currentColor");
      pencil.setAttribute("stroke-width", "2");
      pencil.setAttribute("stroke-linejoin", "round");
      svg.append(pencil);
      edit.append(svg);
      remove.className = "zt-remove";
      remove.textContent = "×";
      remove.setAttribute("aria-label", el("delete").textContent + " " + card.name);
      item.append(button, edit, remove, makeStrip(card.id, button, card.name));
      buttons.set(card.id, button);
      fragment.append(item);
    }
    grid.insertBefore(fragment, el("new"));
    draw();
  }
  listen(grid, "click", event => {
    const button = event.target.closest("button");
    const id = button?.closest(".zt-item")?.dataset.id;
    if (!cards.has(id)) return;
    editor.close();
    el("confirm").hidden = true;
    if (button.classList.contains("zt-edit")) {
      editor.open(cards.get(id));
    } else if (button.classList.contains("zt-remove")) {
      removing = id;
      el("target").textContent = buttons.get(id).title;
      el("confirm").hidden = false;
      el("keep").focus();
    } else {
      select(id);
    }
  });
  listen(el("keep"), "click", () => {
    el("confirm").hidden = true;
    buttons.get(removing)?.focus();
    removing = null;
  });
  listen(el("delete"), "click", () => {
    if (el("confirm").hidden || !cards.has(removing)) return;
    const rest = [...cards.values()].filter(card => card.id !== removing);
    const next = removing === selected ? rest[0]?.id : selected;
    store(rest, next);
    (buttons.get(next) || el("new")).focus();
  });
  let loading = false;
  return {
    update(next, active, customMode) {
      if (!customMode) {
        editor.close();
        el("confirm").hidden = true;
      }
      if (cards !== next) {
        cards = next;
        rebuild();
      }
      if (cards.size && !loading) {
        loading = true;
        getSprite().then(source => {
          if (valid()) { sprite = source; draw(); }
        }).catch(() => { loading = false; });
      }
      selected = cards.has(active) ? active : null;
      for (const [id, button] of buttons) button.setAttribute("aria-pressed", String(id === selected));
      summary.textContent = cards.get(selected)?.name || "";
      preview();
    },
    dispose() {
      events.abort();
      editor.close();
      for (const [id, button] of buttons) {
        forgetStrip(id);
        button.parentNode.remove();
      }
      list.style.removeProperty("--art");
      summary.textContent = "";
    },
  };
}
