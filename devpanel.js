// Панель разработчика: Ctrl+Shift+A (или ?dev в адресе). Грузится из app.js только по этой команде.
// Правки живут только до перезагрузки страницы. Забрать их можно через «Копировать» / «Скачать .json»,
// вернуть обратно: вставить JSON в поле и нажать «Применить» или перетащить .json-файл на панель.

const GROUPS = {
  ui:      { title: "Интерфейс (кнопки и тексты)", color: false, text: false, sizeHint: "размер кнопок и основного текста, px" },
  title:   { title: "Название игры", color: true, text: false, sizeHint: "размер, px" },
  tagline: { title: "Верхний заголовок меню", color: true, text: true, sizeHint: "размер, px" },
};
const FONTS = ["Inter", "Roboto", "Open Sans", "Montserrat", "Nunito", "Rubik", "Manrope", "Exo 2", "Oswald", "Russo One", "Bebas Neue",
  "Playfair Display", "Lora", "Merriweather", "PT Sans", "PT Serif", "Fira Sans", "Source Sans 3", "Ubuntu", "Comfortaa", "Caveat",
  "Pacifico", "Lobster", "Marck Script", "Jura", "Philosopher", "Play", "Tektur", "Unbounded", "Golos Text", "Onest", "Wix Madefor Display",
  "Roboto Condensed", "Roboto Slab", "Noto Sans", "Noto Serif", "Raleway", "Poppins", "Lato", "Mulish", "Cormorant Garamond", "EB Garamond", "Alegreya",
  "Bad Script", "Neucha", "Pangolin", "Press Start 2P", "Yeseva One", "Rubik Mono One", "Days One", "Ruslan Display", "Amatic SC", "Scada", "Tenor Sans",
  "Prosto One", "Stalinist One", "Forum", "Cuprum", "Oranienbaum", "Spectral", "Alice", "Podkova", "Marmelad", "IBM Plex Sans", "Fira Code"];
const WEIGHTS = ["", "300", "400", "500", "600", "700", "800", "900"];
const CASES = [["", "по умолчанию"], ["uppercase", "ЗАГЛАВНЫЕ"], ["capitalize", "Каждое Слово С Заглавной"], ["none", "как написано"]];
const KEYS = ["font", "size", "weight", "spacing", "color", "upper"];

const fresh = () => ({ ui: blank(), title: blank(), tagline: Object.assign(blank(), { text: null }) });
function blank() { return { font: "", size: "", weight: "", spacing: "", color: "", upper: "" }; }

let state = fresh();
let panel = null, styleEl = null, jsonBox = null, statusEl = null, initialTagline = null;
const loaded = new Set();

const clean = (s) => String(s || "").replace(/["'\\;{}<>]/g, "").trim().slice(0, 60);
const num = (v) => (v === "" || v === null || isNaN(Number(v)) ? "" : String(Number(v)));

function say(text) { if (statusEl) statusEl.textContent = text; }

// ---------- шрифты Google ----------
function addLink(href) {
  return new Promise((resolve) => {
    const l = document.createElement("link");
    l.rel = "stylesheet"; l.href = href;
    l.onload = () => resolve(true);
    l.onerror = () => { l.remove(); resolve(false); };
    document.head.appendChild(l);
  });
}
async function loadFont(raw) {
  const name = clean(raw);
  if (!name || loaded.has(name)) return true;
  const fam = encodeURIComponent(name).replace(/%20/g, "+");
  let ok = await addLink("https://fonts.googleapis.com/css?family=" + fam + ":300,400,500,600,700,800,900&display=swap");
  if (!ok) ok = await addLink("https://fonts.googleapis.com/css?family=" + fam + "&display=swap");
  if (ok) {
    loaded.add(name);
    try { await Promise.all([400, 700].map((w) => document.fonts.load(w + ' 16px "' + name + '"', "Шашки Checkers"))); } catch (e) {}
  }
  return ok;
}
async function loadAllFonts() {
  const names = [...new Set(Object.values(state).map((g) => clean(g.font)).filter(Boolean))];
  const bad = [];
  for (const n of names) if (!(await loadFont(n))) bad.push(n);
  say(bad.length ? "Шрифт не найден в Google Fonts: " + bad.join(", ") : "Готово");
}

// ---------- применение ----------
function decl(o, withColor) {
  let s = "";
  if (clean(o.font)) s += 'font-family:"' + clean(o.font) + '",system-ui,sans-serif!important;';
  if (o.weight) s += "font-weight:" + num(o.weight) + "!important;";
  if (num(o.spacing) !== "") s += "letter-spacing:" + num(o.spacing) + "em!important;";
  if (withColor && /^#[0-9a-f]{3,8}$/i.test(o.color)) s += "color:" + o.color + "!important;";
  if (o.upper === "uppercase" || o.upper === "capitalize" || o.upper === "none") s += "text-transform:" + o.upper + "!important;";
  return s;
}
function sizeDecl(o) { return num(o.size) !== "" ? "font-size:" + num(o.size) + "px!important;" : ""; }

function apply() {
  const { ui, title, tagline } = state;
  const rules = [];
  const u = decl(ui, false);
  if (u) rules.push('body,body *:not(h1):not([data-dev="tagline"]){' + u + "}");
  const us = sizeDecl(ui);
  if (us) rules.push("#mainMenu button,#mainMenu input,.button,.status,.player-meta strong,.actions button{" + us + "}");
  const t = decl(title, true) + sizeDecl(title);
  if (t) rules.push("#mainMenu h1,.topbar h1{" + t + "}");
  const g = decl(tagline, true) + sizeDecl(tagline);
  if (g) rules.push('[data-dev="tagline"]{' + g + "}");
  // сама панель всегда остаётся в своём шрифте
  rules.push("#devPanel,#devPanel *{font-family:system-ui,-apple-system,'Segoe UI',Arial,sans-serif!important;letter-spacing:normal!important;text-transform:none!important}");
  styleEl.textContent = rules.join("\n");
  if (window.__ui && tagline.text !== null) {
    window.__ui.tagline = tagline.text;
    const node = document.querySelector('[data-dev="tagline"]');
    if (node) node.textContent = tagline.text;
  }
  refreshJson();
}

// ---------- JSON ----------
function exportData() {
  const out = { version: 1 };
  for (const g of Object.keys(GROUPS)) {
    const o = {};
    for (const k of KEYS) if (state[g][k] !== "") o[k] = state[g][k];
    if (g === "tagline" && state.tagline.text !== null) o.text = state.tagline.text;
    if (Object.keys(o).length) out[g] = o;
  }
  return out;
}
function refreshJson() { if (jsonBox && document.activeElement !== jsonBox) jsonBox.value = JSON.stringify(exportData(), null, 2); }

async function importData(text) {
  let data;
  try { data = JSON.parse(text); } catch (e) { say("Не JSON: " + e.message); return; }
  if (!data || typeof data !== "object") { say("Пустой или неверный JSON"); return; }
  const next = fresh();
  for (const g of Object.keys(GROUPS)) {
    const src = data[g];
    if (!src || typeof src !== "object") continue;
    for (const k of KEYS) if (src[k] !== undefined && src[k] !== null) next[g][k] = String(src[k]);
    if (g === "tagline" && typeof src.text === "string") next.tagline.text = src.text.slice(0, 80);
  }
  state = next;
  buildForm();
  apply();
  await loadAllFonts();
  apply();
  jsonBox.value = JSON.stringify(exportData(), null, 2);
}

function copyText(text) {
  const fallback = () => { jsonBox.focus(); jsonBox.select(); try { document.execCommand("copy"); say("Скопировано"); } catch (e) { say("Выделите текст и скопируйте вручную"); } };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => say("Скопировано"), fallback);
  else fallback();
}
function download(text) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  a.download = "checkers-ui.json";
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// ---------- интерфейс панели ----------
function el(tag, css, text) {
  const n = document.createElement(tag);
  if (css) n.style.cssText = css;
  if (text) n.textContent = text;
  return n;
}
const INPUT = "width:100%;box-sizing:border-box;padding:6px 8px;border-radius:7px;border:1px solid rgba(255,255,255,.18);background:#1b1f2b;color:#f4f5f7;font-size:12px";
const BTN = "padding:7px 10px;border-radius:8px;border:1px solid rgba(255,255,255,.2);background:#2a3042;color:#f4f5f7;font-size:12px;cursor:pointer";

function row(label, control) {
  const r = el("label", "display:grid;grid-template-columns:96px 1fr;gap:8px;align-items:center;margin:6px 0");
  r.appendChild(el("span", "color:#9da5b5;font-size:11px", label));
  r.appendChild(control);
  return r;
}
function select(options, value, onChange) {
  const s = el("select", INPUT);
  for (const o of options) {
    const [v, t] = Array.isArray(o) ? o : [o, o || "по умолчанию"];
    const opt = el("option", "", t); opt.value = v; s.appendChild(opt);
  }
  s.value = value;
  s.addEventListener("change", () => onChange(s.value));
  return s;
}

function buildForm() {
  const form = panel.querySelector("#devForm");
  form.innerHTML = "";
  for (const [g, meta] of Object.entries(GROUPS)) {
    const o = state[g];
    const box = el("div", "border:1px solid rgba(255,255,255,.12);border-radius:10px;padding:8px 10px;margin-bottom:10px");
    box.appendChild(el("div", "font-weight:700;font-size:12px;color:#d9b56d;margin-bottom:2px", meta.title));
    if (meta.text) {
      const t = el("input", INPUT); t.type = "text"; t.maxLength = 80;
      t.value = o.text === null ? (window.__ui ? window.__ui.tagline : "") : o.text;
      t.addEventListener("input", () => { o.text = t.value; apply(); });
      box.appendChild(row("Текст", t));
    }
    const setFont = (name) => {
      o.font = name; apply();
      if (!name) { say("Шрифт по умолчанию"); return; }
      say("Загружаю шрифт…");
      loadFont(name).then((ok) => { if (o.font === name) say(ok ? "Шрифт: " + name : "Шрифт не найден в Google Fonts"); });
    };
    const names = [...new Set([...FONTS, ...(clean(o.font) ? [clean(o.font)] : [])])];
    const fs = select([["", "по умолчанию"], ...names.map((n) => [n, n])], clean(o.font), (v) => setFont(v));
    let lastWheel = 0;
    // колесо мыши над закрытым списком листает шрифты и сразу применяет их
    fs.addEventListener("wheel", (e) => {
      e.preventDefault();
      const now = Date.now(); if (now - lastWheel < 70) return; lastWheel = now;
      const i = Math.max(0, Math.min(fs.options.length - 1, fs.selectedIndex + (e.deltaY > 0 ? 1 : -1)));
      if (i !== fs.selectedIndex) { fs.selectedIndex = i; setFont(fs.value); }
    }, { passive: false });
    box.appendChild(row("Шрифт", fs));
    const f = el("input", INPUT); f.type = "text"; f.setAttribute("list", "devFonts"); f.placeholder = "любой шрифт Google"; f.value = "";
    f.addEventListener("change", () => {
      const name = clean(f.value); if (!name) return;
      if (![...fs.options].some((x) => x.value === name)) { const opt = el("option", "", name); opt.value = name; fs.appendChild(opt); }
      fs.value = name; setFont(name); f.value = "";
    });
    box.appendChild(row("Другой", f));
    const sz = el("input", INPUT); sz.type = "number"; sz.min = "6"; sz.max = "120"; sz.step = "1"; sz.placeholder = meta.sizeHint; sz.value = o.size;
    sz.addEventListener("input", () => { o.size = sz.value; apply(); });
    box.appendChild(row("Размер", sz));
    box.appendChild(row("Начертание", select(WEIGHTS, o.weight, (v) => { o.weight = v; apply(); })));
    const sp = el("input", INPUT); sp.type = "number"; sp.step = "0.01"; sp.min = "-0.2"; sp.max = "1"; sp.placeholder = "em"; sp.value = o.spacing;
    sp.addEventListener("input", () => { o.spacing = sp.value; apply(); });
    box.appendChild(row("Интервал, em", sp));
    if (meta.color) {
      const wrap = el("div", "display:flex;gap:6px;align-items:center");
      const c = el("input", "width:44px;height:28px;padding:0;border:0;background:none"); c.type = "color"; c.value = /^#[0-9a-f]{6}$/i.test(o.color) ? o.color : "#d9b56d";
      c.addEventListener("input", () => { o.color = c.value; apply(); });
      const x = el("button", BTN, "по умолчанию"); x.type = "button";
      x.addEventListener("click", () => { o.color = ""; apply(); });
      wrap.appendChild(c); wrap.appendChild(x);
      box.appendChild(row("Цвет", wrap));
    }
    box.appendChild(row("Регистр", select(CASES, o.upper, (v) => { o.upper = v; apply(); })));
    form.appendChild(box);
  }
}

function build() {
  styleEl = document.createElement("style"); styleEl.id = "devPanelStyles"; document.head.appendChild(styleEl);
  panel = el("div", "position:fixed;top:8px;right:8px;bottom:8px;width:min(350px,calc(100vw - 16px));overflow:auto;box-sizing:border-box;padding:12px;border-radius:14px;" +
    "background:rgba(20,22,34,.97);color:#f4f5f7;border:1px solid rgba(255,255,255,.18);box-shadow:0 10px 40px rgba(0,0,0,.55);z-index:2147483000;font-size:12px;line-height:1.35");
  panel.id = "devPanel";
  panel.style.setProperty("visibility", "visible", "important"); // в меню игра прячет все лишние элементы body (visibility:hidden), панель должна быть видна
  const head = el("div", "display:flex;justify-content:space-between;align-items:center;margin-bottom:8px");
  head.appendChild(el("strong", "font-size:14px", "Панель разработчика"));
  const close = el("button", BTN, "✕"); close.type = "button"; close.addEventListener("click", toggleDevPanel);
  head.appendChild(close);
  panel.appendChild(head);
  panel.appendChild(el("div", "color:#9da5b5;margin-bottom:10px", "Правки пропадают после перезагрузки. Сохранить: скопируй или скачай JSON ниже."));
  const dl = el("datalist"); dl.id = "devFonts";
  for (const n of FONTS) { const o = el("option"); o.value = n; dl.appendChild(o); }
  panel.appendChild(dl);
  const form = el("div"); form.id = "devForm"; panel.appendChild(form);

  panel.appendChild(el("div", "font-weight:700;color:#d9b56d;margin:4px 0 6px", "JSON настроек"));
  jsonBox = el("textarea", INPUT + ";height:150px;font-family:ui-monospace,Consolas,monospace!important;resize:vertical");
  jsonBox.spellcheck = false;
  panel.appendChild(jsonBox);
  const btns = el("div", "display:flex;flex-wrap:wrap;gap:6px;margin-top:6px");
  const mk = (t, fn) => { const b = el("button", BTN, t); b.type = "button"; b.addEventListener("click", fn); btns.appendChild(b); };
  mk("Копировать", () => copyText(JSON.stringify(exportData(), null, 2)));
  mk("Скачать .json", () => download(JSON.stringify(exportData(), null, 2)));
  mk("Применить из поля", () => importData(jsonBox.value));
  mk("Сбросить всё", () => {
    state = fresh();
    if (window.__ui && initialTagline !== null) window.__ui.tagline = initialTagline;
    const node = document.querySelector('[data-dev="tagline"]'); if (node && initialTagline !== null) node.textContent = initialTagline;
    buildForm(); apply(); say("Сброшено");
  });
  panel.appendChild(btns);
  const drop = el("div", "margin-top:10px;padding:14px;border:2px dashed rgba(255,255,255,.25);border-radius:10px;text-align:center;color:#9da5b5", "Перетащи сюда .json-файл с настройками");
  panel.appendChild(drop);
  statusEl = el("div", "margin-top:8px;min-height:16px;color:#d9b56d");
  panel.appendChild(statusEl);

  const readFile = async (file) => { if (file) { drop.style.borderColor = "rgba(255,255,255,.25)"; await importData(await file.text()); } };
  for (const target of [panel, drop]) {
    target.addEventListener("dragover", (e) => { e.preventDefault(); drop.style.borderColor = "#d9b56d"; });
    target.addEventListener("dragleave", () => { drop.style.borderColor = "rgba(255,255,255,.25)"; });
    target.addEventListener("drop", (e) => { e.preventDefault(); e.stopPropagation(); readFile(e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]); });
  }
  // чтобы промах мимо панели не открыл файл в браузере вместо игры
  window.addEventListener("dragover", (e) => { if (panel && panel.isConnected) e.preventDefault(); });
  window.addEventListener("drop", (e) => { if (panel && panel.isConnected) { e.preventDefault(); readFile(e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]); } });
}

export function toggleDevPanel() {
  if (panel && panel.isConnected) { panel.remove(); return; }
  if (initialTagline === null) initialTagline = window.__ui ? window.__ui.tagline : "";
  if (!panel) build();
  buildForm();
  document.body.appendChild(panel);
  apply();
}
