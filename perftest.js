// Замер скорости меню: от нажатия до готовой отрисовки. Грузится только по кнопке «Тест интерфейса» у тестеров.
// Два прохода: с фоном-доской и без него, чтобы видеть, сколько он стоит. Для отрисовки используется
// Long Animation Frames (скрипты, стили и вёрстка, рендер), для кадров - requestAnimationFrame.
const frame = () => new Promise((r) => requestAnimationFrame(r));
const sleep = (t) => new Promise((r) => setTimeout(r, t));
const r1 = (v) => Math.round(v * 10) / 10;
const pct = (a, p) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const heap = () => (performance.memory ? performance.memory.usedJSHeapSize / 1048576 : 0);
const observe = (type, fn) => { try { const o = new PerformanceObserver((l) => l.getEntries().forEach(fn)); o.observe({ type, buffered: false }); return o; } catch (e) { return null; } };

// Одно действие: нажатие и 700 мс наблюдения (дольше, пока не будет готово, максимум 3 с).
async function step(box, name, action, ready, watch = 700) {
  const loaf = [], shifts = [], tasks = [];
  const o1 = observe("long-animation-frame", (e) => loaf.push(e)), o2 = observe("layout-shift", (e) => { if (!e.hadRecentInput) shifts.push(e.value); }), o3 = observe("longtask", (e) => tasks.push(e.duration));
  const h0 = heap(), t0 = performance.now();
  action();
  const sync = performance.now() - t0;
  const gaps = []; let last = t0, first = 0, done = 0, height = 0, jumps = 0;
  while (performance.now() - t0 < watch || (!done && performance.now() - t0 < 3000)) {
    await frame();
    const now = performance.now(); gaps.push(now - last); last = now;
    if (!first) first = now - t0;
    const h = box.offsetHeight; if (height && h !== height) jumps++; height = h;
    if (!done && ready()) done = now - t0;
  }
  await sleep(0);
  [o1, o2, o3].forEach((o) => o && o.disconnect());
  const dropped = gaps.reduce((s, g) => s + Math.max(0, Math.round(g / 16.7) - 1), 0);
  const end = (e) => e.startTime + e.duration;
  return {
    name, sync: r1(sync), first: r1(first), ready: done ? r1(done) : null,
    worst: r1(Math.max(...gaps)), p95: r1(pct(gaps, 0.95)), dropped, frames: gaps.length,
    // Long Animation Frames: сколько кадр заняли скрипты, стили с вёрсткой и рендер
    loaf: loaf.length, block: r1(loaf.reduce((s, e) => s + (e.blockingDuration || 0), 0)),
    script: r1(loaf.reduce((s, e) => s + (e.scripts || []).reduce((q, c) => q + c.duration, 0), 0)),
    style: r1(Math.max(0, ...loaf.map((e) => (e.styleAndLayoutStart ? end(e) - e.styleAndLayoutStart : 0)))),
    render: r1(Math.max(0, ...loaf.map((e) => (e.renderStart ? end(e) - e.renderStart : 0)))),
    maxFrame: r1(Math.max(0, ...loaf.map((e) => e.duration))),
    longTasks: tasks.length, shift: r1(shifts.reduce((s, v) => s + v, 0) * 1000) / 1000, jumps,
    nodes: document.querySelectorAll("*").length, anims: document.getAnimations().length, heap: r1(heap() - h0),
  };
}
const line = (s) => `${s.name}: нажатие->первый кадр ${s.first} мс, готово ${s.ready ?? "НЕТ"}, код ${s.sync}, худший кадр ${s.worst}, p95 ${s.p95}, пропущено кадров ${s.dropped}/${s.frames}` +
  `, LoAF ${s.loaf} (блок ${s.block}, скрипты ${s.script}, стили+вёрстка ${s.style}, рендер ${s.render}, макс ${s.maxFrame})` +
  `, долгих задач ${s.longTasks}, сдвиг ${s.shift}, скачков высоты ${s.jumps}, узлов ${s.nodes}, анимаций ${s.anims}, куча ${s.heap >= 0 ? "+" : ""}${s.heap} МБ`;
const med = (a) => r1(pct(a, 0.5));
function summary(title, rows) {
  const g = (f) => rows.map(f).filter((v) => v != null);
  return `${title}: переходов ${rows.length} | первый кадр: медиана ${med(g((s) => s.first))}, p95 ${r1(pct(g((s) => s.first), 0.95))}, макс ${r1(Math.max(...g((s) => s.first)))} | ` +
    `готово: медиана ${med(g((s) => s.ready))} | худший кадр: медиана ${med(g((s) => s.worst))}, макс ${r1(Math.max(...g((s) => s.worst)))} | пропущено кадров: ${rows.reduce((s, x) => s + x.dropped, 0)} из ${rows.reduce((s, x) => s + x.frames, 0)} | ` +
    `блокировка LoAF: ${r1(rows.reduce((s, x) => s + x.block, 0))} мс | рендер макс ${r1(Math.max(...g((s) => s.render)))} | стили+вёрстка макс ${r1(Math.max(...g((s) => s.style)))} | скачки высоты ${rows.reduce((s, x) => s + x.jumps, 0)}`;
}

export async function runPerfTest({ box, views, info, send, progress, setBackground, ping, setVariant }) {
  const nav = performance.getEntriesByType("navigation")[0] || {}, conn = navigator.connection || {}, tg = (window.Telegram && window.Telegram.WebApp) || {};
  const res = performance.getEntriesByType("resource").filter((e) => /app\.js|i18n|style\.css/.test(e.name)).map((e) => e.name.split("/").pop().split("?")[0] + " " + Math.round(e.transferSize / 1024) + " КБ " + Math.round(e.duration) + " мс");
  const fcp = (performance.getEntriesByName("first-contentful-paint")[0] || {}).startTime;
  let battery = "?"; try { const b = await navigator.getBattery(); battery = Math.round(b.level * 100) + "%" + (b.charging ? " (заряжается)" : ""); } catch (e) {}
  const log = ["Тест интерфейса " + new Date().toISOString(), info, navigator.userAgent,
    `Telegram ${tg.platform || "?"} ${tg.version || "?"}, тема ${tg.colorScheme || "?"}, ядра ${navigator.hardwareConcurrency}, память ${navigator.deviceMemory || "?"} ГБ, экран ${innerWidth}x${innerHeight} @${devicePixelRatio}, ` +
    `частота кадров ~${Math.round(1000 / pct(await (async () => { const g = []; let l = performance.now(); for (let i = 0; i < 30; i++) { await frame(); const n = performance.now(); g.push(n - l); l = n; } return g; })(), 0.5))} Гц, ` +
    `сеть ${conn.effectiveType || "?"} rtt ${conn.rtt ?? "?"} ${conn.downlink ?? "?"} Мбит/с${conn.saveData ? " экономия трафика" : ""}, батарея ${battery}, режим экономии анимаций ${matchMedia("(prefers-reduced-motion: reduce)").matches ? "да" : "нет"}`,
    `Загрузка: DOMContentLoaded ${Math.round(nav.domContentLoadedEventEnd || 0)} мс, load ${Math.round(nav.loadEventEnd || 0)} мс, первая отрисовка ${fcp ? Math.round(fcp) : "?"} мс; ${res.join("; ")}`,
    `Память страницы: куча JS ${r1(heap())} МБ, узлов DOM ${document.querySelectorAll("*").length}, анимаций ${document.getAnimations().length}, API: LoAF ${PerformanceObserver.supportedEntryTypes.includes("long-animation-frame") ? "да" : "НЕТ"}, heap ${performance.memory ? "да" : "нет"}`];
  if (ping) { const t = []; for (let i = 0; i < 3; i++) t.push(await ping()); log.push("Сервер: ответ на запрос " + t.map((v) => Math.round(v)).join(" / ") + " мс"); }

  const all = {};
  const names = Object.keys(views).filter((k) => k !== "home");
  const ready = () => !box.querySelector(".ui-wait,.ui-skel");
  const i18n = window.I18N, start = i18n && i18n.lang;
  for (const pass of ["с фоном", "без фона"]) {
    if (setBackground) setBackground(pass === "с фоном");
    await sleep(400);
    const rows = { to: [], back: [], lang: [] }, lines = [];
    progress("Проход «" + pass + "»: простой");
    lines.push(line(await step(box, "простой 2 с", () => {}, () => true, 2000)));
    for (let round = 1; round <= 2; round++) {
      for (const name of names) {
        progress("Проход «" + pass + "» " + round + "/2: " + name);
        const a = await step(box, round + " дом -> " + name, views[name], ready); rows.to.push(a); lines.push(line(a));
        const b = await step(box, round + " " + name + " -> дом", views.home, ready); rows.back.push(b); lines.push(line(b));
      }
    }
    if (i18n && i18n.set) {
      views.settings && views.settings(); await sleep(500);
      for (const code of ["en", "de", "uk", "de", "ru", start]) {
        progress("Проход «" + pass + "»: язык " + code);
        const title = () => (box.querySelector("h2") || box).textContent, before = title(), same = i18n.lang === code;
        const s = await step(box, "язык " + i18n.lang + " -> " + code, () => i18n.set(code), () => same || title() !== before);
        rows.lang.push(s); lines.push(line(s));
      }
      views.home(); await sleep(400);
    }
    all[pass] = { rows, lines };
  }
  if (setBackground) setBackground(true);
  // Пробы по одной: одинаковый короткий сценарий для каждой.
  const probes = [];
  if (setVariant) {
    try {
      for (const [v, title] of [["", "без проб"], ["1", "1: цвета без opacity"], ["2", "2: язык через opacity"], ["4", "4: слои шашек"], ["5", "5: непрозрачная панель"], ["1245", "1+2+4+5"]]) {
        setVariant(v);
        progress("Проба " + title);
        await sleep(1500);
        const rows = [await step(box, "простой", () => {}, () => true, 2000)];
        for (const name of ["profile", "rating"]) {
          rows.push(await step(box, "дом -> " + name, views[name], ready), await step(box, name + " -> дом", views.home, ready));
        }
        if (i18n && i18n.set) {
          views.settings(); await sleep(500);
          for (const code of ["en", "de", start]) rows.push(await step(box, "язык " + code, () => i18n.set(code), () => true));
          views.home(); await sleep(400);
        }
        const lang = rows.filter((s) => s.name.startsWith("язык"));
        probes.push({ title, lines: rows.map(line), sum: `${title}: пропущено ${rows.reduce((s, x) => s + x.dropped, 0)}/${rows.reduce((s, x) => s + x.frames, 0)}, худший кадр ${r1(Math.max(...rows.map((s) => s.worst)))}, язык ${lang.length ? r1(Math.max(...lang.map((s) => s.worst))) : "?"} мс` });
      }
    } finally { setVariant(null); }
  }
  const out = ["", "ИТОГ"];
  for (const pass of Object.keys(all)) {
    out.push("== " + pass.toUpperCase());
    out.push(summary("Переходы вперёд", all[pass].rows.to), summary("Назад в меню", all[pass].rows.back));
    if (all[pass].rows.lang.length) out.push(summary("Смена языка", all[pass].rows.lang));
  }
  const worst = (p) => r1(Math.max(...all[p].rows.lang.concat(all[p].rows.to).map((s) => s.worst)));
  const dropped = (p) => all[p].rows.lang.concat(all[p].rows.to, all[p].rows.back).reduce((s, x) => s + x.dropped, 0);
  out.push("Фон: худший кадр " + worst("с фоном") + " мс с фоном и " + worst("без фона") + " мс без; пропущено кадров " + dropped("с фоном") + " и " + dropped("без фона") + ".");
  if (probes.length) out.push("== ПРОБЫ", ...probes.map((p) => p.sum));
  const text = log.concat(Object.keys(all).flatMap((p) => ["", "== ПРОХОД: " + p.toUpperCase()].concat(all[p].lines)), probes.flatMap((p) => ["", "== ПРОБА " + p.title].concat(p.lines)), out).join("\n");
  progress("Отправляю лог…");
  const sent = await send(text).catch(() => false);
  return { text, sent };
}
