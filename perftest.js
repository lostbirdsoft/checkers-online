// Замер скорости меню. Грузится только по кнопке «Тест интерфейса» у тестеров.
const frame = () => new Promise((r) => requestAnimationFrame(r));
const ms = (v) => Math.round(v);

// Выполняет действие и смотрит кадры watch миллисекунд: первый кадр, готовность, худший кадр, скачки высоты карточки.
async function measure(box, action, ready, watch = 700) {
  const cap = 3000;
  const long = [];
  let po = null;
  try { po = new PerformanceObserver((l) => l.getEntries().forEach((e) => long.push(ms(e.duration)))); po.observe({ type: "longtask" }); } catch (e) {}
  const t0 = performance.now();
  action();
  const sync = performance.now() - t0;
  let first = 0, done = 0, worst = 0, slow = 0, frames = 0, last = t0, height = 0, jumps = 0;
  while (performance.now() - t0 < watch || (!done && performance.now() - t0 < cap)) {
    await frame();
    const now = performance.now(), gap = now - last; last = now; frames++;
    if (!first) first = now - t0;
    worst = Math.max(worst, gap); if (gap > 34) slow++;
    const h = box.offsetHeight; if (height && h !== height) jumps++; height = h;
    if (!done && ready()) done = now - t0;
  }
  if (po) po.disconnect();
  return "код " + ms(sync) + " мс, первый кадр " + ms(first) + ", готово " + (done ? ms(done) : "НЕТ") + ", худший кадр " + ms(worst) +
    ", кадров >34мс " + slow + "/" + frames + ", изменений высоты " + jumps + (long.length ? ", долгие задачи " + long.join("/") : "");
}

export async function runPerfTest({ box, views, info, send, progress }) {
  const conn = navigator.connection || {};
  const log = ["Тест интерфейса " + new Date().toISOString(), info, navigator.userAgent,
    "ядра " + navigator.hardwareConcurrency + ", память " + (navigator.deviceMemory || "?") + " ГБ, экран " + innerWidth + "x" + innerHeight + " @" + devicePixelRatio +
    ", сеть " + (conn.effectiveType || "?") + " rtt " + (conn.rtt ?? "?")];
  const ready = () => !box.querySelector(".ui-wait,.ui-skel");
  log.push("Простой (фон): " + await measure(box, () => {}, () => true, 2000));
  const names = Object.keys(views).filter((k) => k !== "home");
  for (let round = 1; round <= 2; round++) {
    for (const name of names) {
      progress("Переходы " + round + "/2: " + name);
      log.push(round + " дом -> " + name + ": " + await measure(box, views[name], ready));
      log.push(round + " " + name + " -> дом: " + await measure(box, views.home, ready));
    }
  }
  const i18n = window.I18N;
  if (i18n && i18n.set) {
    const start = i18n.lang;
    views.settings && views.settings();
    for (const code of ["en", "de", "uk", "de", "ru", start]) {
      progress("Язык: " + code);
      const title = () => (box.querySelector("h2") || box).textContent;
      const before = title(), same = i18n.lang === code;
      log.push("язык " + i18n.lang + " -> " + code + ": " + await measure(box, () => i18n.set(code), () => same || title() !== before));
    }
  }
  const text = log.join("\n");
  progress("Отправляю лог…");
  const sent = await send(text).catch(() => false);
  return { text, sent };
}
