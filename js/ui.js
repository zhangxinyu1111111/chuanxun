/* ============================================================
   Milk · 传讯 — UI 工具
   ============================================================ */
(function () {
  "use strict";
  const M = window.Milk;
  const U = {};

  /* ---------------- basic ---------------- */
  U.$ = (sel, root) => (root || document).querySelector(sel);
  U.$$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  U.esc = (s) => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  U.attr = (s) => U.esc(s).replace(/`/g, "&#96;");
  U.clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  U.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  U.rand = (a, b) => a + Math.random() * (b - a);
  U.uid = (p) => M.data.uid(p);

  U.fmtTime = (ts) => {
    const d = new Date(ts);
    return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  };
  U.fmtClock = (sec) => {
    sec = Math.max(0, Math.floor(sec || 0));
    return String(Math.floor(sec / 60)).padStart(2, "0") + ":" + String(sec % 60).padStart(2, "0");
  };
  U.fmtDate = (ts) => {
    const d = new Date(ts), now = new Date();
    const same = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
    if (same(d, now)) return "今天 " + U.fmtTime(ts);
    const y = new Date(now.getTime() - 86400000);
    if (same(d, y)) return "昨天 " + U.fmtTime(ts);
    return (d.getMonth() + 1) + "月" + d.getDate() + "日 " + U.fmtTime(ts);
  };
  U.dayLabel = (ts) => {
    const d = new Date(ts), now = new Date();
    const same = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
    if (same(d, now)) return "今天";
    if (same(d, new Date(now.getTime() - 86400000))) return "昨天";
    return (d.getMonth() + 1) + " 月 " + d.getDate() + " 日";
  };

  U.haptic = (ms) => {
    try {
      if (M.store && M.store.state && M.store.state.settings.haptics && navigator.vibrate) navigator.vibrate(ms || 8);
    } catch (e) {}
  };

  /* ---------------- icons ---------------- */
  const ICONS = {
    home: '<path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15v-6H9v6H5.5A1.5 1.5 0 0 1 4 19z"/>',
    chat: '<path d="M20.5 11.6a7.9 7.9 0 0 1-8.4 7.9c-1.1 0-2.2-.2-3.2-.7L4 20l1.2-4.4a7.8 7.8 0 0 1-.8-3.4 7.9 7.9 0 0 1 8-7.7 7.9 7.9 0 0 1 8.1 7.1z"/>',
    users: '<path d="M16.5 20v-1.6a3.4 3.4 0 0 0-3.4-3.4H6.9a3.4 3.4 0 0 0-3.4 3.4V20"/><circle cx="10" cy="7.6" r="3.2"/><path d="M20.5 20v-1.6a3.4 3.4 0 0 0-2.6-3.3M15.6 4.6a3.2 3.2 0 0 1 0 6"/>',
    grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
    sliders: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h7M15 18h5"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="13" cy="18" r="2"/>',
    back: '<path d="M15 18l-6-6 6-6"/>',
    chevronRight: '<path d="M9 18l6-6-6-6"/>',
    chevronDown: '<path d="M6 9l6 6 6-6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    send: '<path d="M21 3 10.5 13.5M21 3l-6.8 18-3.7-7.5L3 9.8z"/>',
    smile: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 14.2a4.3 4.3 0 0 0 7 0M9 9.5h.01M15 9.5h.01"/>',
    heart: '<path d="M12 20.5S4.2 15.4 4.2 9.8a4.6 4.6 0 0 1 7.8-3.4 4.6 4.6 0 0 1 7.8 3.4c0 5.6-7.8 10.7-7.8 10.7z"/>',
    heartFilled: '<path d="M12 20.5S4.2 15.4 4.2 9.8a4.6 4.6 0 0 1 7.8-3.4 4.6 4.6 0 0 1 7.8 3.4c0 5.6-7.8 10.7-7.8 10.7z" fill="currentColor" stroke="none"/>',
    sparkle: '<path d="M12 3.5c.6 4.4 2.4 6.2 6.8 6.8-4.4.6-6.2 2.4-6.8 6.8-.6-4.4-2.4-6.2-6.8-6.8 4.4-.6 6.2-2.4 6.8-6.8zM18.5 15.5c.3 2 1.1 2.8 3.1 3.1-2 .3-2.8 1.1-3.1 3.1-.3-2-1.1-2.8-3.1-3.1 2-.3 2.8-1.1 3.1-3.1z"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M2.5 12h2M19.5 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/>',
    gear: '<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    camera: '<path d="M4 8.5h3l1.3-2h7.4l1.3 2h3A1.5 1.5 0 0 1 21.5 10v8a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 18v-8A1.5 1.5 0 0 1 4 8.5z"/><circle cx="12" cy="13.8" r="3.4"/>',
    edit: '<path d="M4 20h4.5L20 8.5a2.1 2.1 0 0 0-3-3L5.5 17z"/><path d="M13.5 6.5l3 3"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
    shuffle: '<path d="M3 7h3.5c1.4 0 2.6.7 3.4 1.9l4.2 6.2c.8 1.2 2 1.9 3.4 1.9H21M18 4l3 3-3 3M3 17h3.5c1.4 0 2.6-.7 3.4-1.9M21 17h-3M18 14l3 3-3 3"/>',
    trash: '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l.8 12.5h9.4L17.5 7M10 11v5M14 11v5"/>',
    refresh: '<path d="M20 11.5a8 8 0 1 0-1.9 6.2M20 4.5V11h-6.5"/>',
    play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/>',
    pause: '<path d="M8 5h3v14H8zM13 5h3v14h-3z" fill="currentColor" stroke="none"/>',
    prev: '<path d="M18.5 5.5v13L9 12zM6.5 5.5v13"/>',
    next: '<path d="M5.5 5.5v13L15 12zM17.5 5.5v13"/>',
    volume: '<path d="M4 9.5h3l4-3.5v12l-4-3.5H4z"/><path d="M15 8.5a5 5 0 0 1 0 7M17.5 6a8.5 8.5 0 0 1 0 12"/>',
    at: '<circle cx="12" cy="12" r="4"/><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8"/>',
    undo: '<path d="M4 9h9a6 6 0 0 1 0 12H8M4 9l4-4M4 9l4 4"/>',
    card: '<rect x="4" y="5" width="16" height="14" rx="2.5"/><path d="M8 9.5h8M8 13h5"/>',
    text: '<path d="M5 6h14M12 6v13M8.5 19h7"/>',
    glass: '<rect x="4" y="4" width="16" height="16" rx="5"/><path d="M4 14 8 9l4 4 3-3 5 5"/><path d="M15 4.5 20 10" opacity=".5"/>',
    wifi: '<path d="M2.5 8.5a14 14 0 0 1 19 0M5.5 11.8a9.5 9.5 0 0 1 13 0M8.6 15a5 5 0 0 1 6.8 0"/><circle cx="12" cy="18.5" r="1.1" fill="currentColor" stroke="none"/>',
    wifiOff: '<path d="M3 3l18 18M2.5 8.5a14 14 0 0 1 5-2.6M11.5 5.6a14 14 0 0 1 10 2.9M5.5 11.8a9.5 9.5 0 0 1 3.3-1.9M15 11.4a9.5 9.5 0 0 1 3.5.4M8.6 15a5 5 0 0 1 6.8 0"/><circle cx="12" cy="18.5" r="1.1" fill="currentColor" stroke="none"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M4.5 19.5h15"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5M4.5 19.5h15"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.8h.01"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
    bell: '<path d="M18 9a6 6 0 1 0-12 0c0 5-2 6-2 6h16s-2-1-2-6M10 19.5a2.2 2.2 0 0 0 4 0"/>',
    image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.7"/><path d="M4.5 17l4.5-4 3.5 3 2.5-2.5 4.5 4"/>',
    music: '<path d="M9 18.5V6l10-2v12.5"/><circle cx="6.5" cy="18.5" r="2.6"/><circle cx="16.5" cy="16.5" r="2.6"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5.2l3.2 2"/>',
    more: '<circle cx="5" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.3" fill="currentColor" stroke="none"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4H5.5A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>',
    quote: '<path d="M7.5 7.5c-2 0-3.5 1.6-3.5 3.7 0 1.9 1.3 3.3 3 3.3 1.6 0 2.7-1.2 2.7-2.7 0-1.4-1-2.5-2.3-2.5-.3 0-.6 0-.8.1.3-.8 1.1-1.4 2-1.5zM17.5 7.5c-2 0-3.5 1.6-3.5 3.7 0 1.9 1.3 3.3 3 3.3 1.6 0 2.7-1.2 2.7-2.7 0-1.4-1-2.5-2.3-2.5-.3 0-.6 0-.8.1.3-.8 1.1-1.4 2-1.5z"/>',
    star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
    cloud: '<path d="M7 18.5h10a4 4 0 0 0 .4-8A6 6 0 0 0 6 11.4 3.6 3.6 0 0 0 7 18.5z"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v16.5H6.5A2.5 2.5 0 0 0 4 22zM4 19.5A2.5 2.5 0 0 1 6.5 17H19"/>',
    arrowUp: '<path d="M12 20V4M6 10l6-6 6 6"/>',
    palette: '<path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-1 2-1.8 0-.7-.5-1.2-1-1.8-.6-.7-1.1-1.3-1.1-2.2 0-1.3 1-2.2 2.4-2.2H16a5 5 0 0 0 5-5C21 5.5 17 3 12 3z"/><circle cx="7.5" cy="10" r="1" fill="currentColor" stroke="none"/><circle cx="9.5" cy="6.8" r="1" fill="currentColor" stroke="none"/><circle cx="14" cy="6.5" r="1" fill="currentColor" stroke="none"/>',
    type: '<path d="M4 6V4h10v2M9 4v16M6.5 20h5M13 10V9h8v1M17 9v11M15 20h4"/>',
    shield: '<path d="M12 3.5 20 6v5.5c0 4.8-3.4 8-8 9.5-4.6-1.5-8-4.7-8-9.5V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
    database: '<ellipse cx="12" cy="6" rx="7.5" ry="3"/><path d="M4.5 6v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3V6M4.5 12v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-6"/>',
    share: '<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="M8.2 10.8l7.6-4M8.2 13.2l7.6 4"/>',
    install: '<rect x="5" y="2.5" width="14" height="19" rx="3"/><path d="M12 7v6M9.5 10.5 12 13l2.5-2.5M10 18h4"/>',
    question: '<circle cx="12" cy="12" r="9"/><path d="M9.2 9.2a2.9 2.9 0 0 1 5.6 1c0 1.9-2.8 2.1-2.8 4M12 17.5h.01"/>',
    wind: '<path d="M3 8.5h11a2.8 2.8 0 1 0-2.8-2.8M3 12.5h15a2.6 2.6 0 1 1-2.6 2.6M3 16.5h7a2.2 2.2 0 1 1-2.2 2.2"/>',
    pin: '<path d="M12 21s6.5-5.4 6.5-10.5a6.5 6.5 0 1 0-13 0C5.5 15.6 12 21 12 21z"/><circle cx="12" cy="10.3" r="2.3"/>',
    minus: '<path d="M5 12h14"/>',
    eye: '<path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
    message: '<path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.3 9 9 0 0 1-3.3-.6L4 21l1.4-4.2a8 8 0 0 1-1.3-4.3A8.4 8.4 0 0 1 12.5 4 8.4 8.4 0 0 1 21 11.5z"/>'
  };

  U.icon = (name, size, extra) => {
    const p = ICONS[name] || ICONS.info;
    return '<svg viewBox="0 0 24 24" width="' + (size || 20) + '" height="' + (size || 20) +
      '" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' +
      (extra ? " " + extra : "") + ">" + p + "</svg>";
  };
  U.iconNames = Object.keys(ICONS);

  /* ---------------- avatar ---------------- */
  const PALETTES = [
    ["#8ea1ff", "#ff9ccb"], ["#7fd8cf", "#6b8cff"], ["#ffcf6e", "#ff8e9e"],
    ["#c3b4ff", "#8ea1ff"], ["#ffb09c", "#e379ff"], ["#8ee0a5", "#5fb7d4"],
    ["#ffa8cf", "#b79cff"], ["#9ed8ff", "#7c8cff"]
  ];
  function hash(str) {
    let h = 0;
    for (let i = 0; i < (str || "").length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
    return Math.abs(h);
  }
  U.paletteFor = (key) => PALETTES[hash(String(key || "milk")) % PALETTES.length];
  U.avatar = (person, size, extra) => {
    const p = person || {};
    const cls = "avatar " + (size || "");
    const pal = p.color || U.paletteFor(p.name || p.id || "milk");
    const initial = (p.name || "?").trim().slice(0, 1) || "?";
    const style = "--av-a:" + U.attr(pal[0]) + ";--av-b:" + U.attr(pal[1]);
    const inner = p.avatar
      ? '<img src="' + U.attr(p.avatar) + '" alt="' + U.attr(p.name || "头像") + '">'
      : U.esc(initial);
    return '<span class="' + cls + '" style="' + style + '"' + (extra || "") + ">" + inner + "</span>";
  };

  /* ---------------- toast ---------------- */
  let toastTimer = 0;
  U.toast = (msg, opts) => {
    opts = opts || {};
    const el = document.getElementById("toast");
    if (!el) return;
    el.innerHTML = '<span>' + U.esc(msg) + '</span>' + (opts.action ? '<button type="button">' + U.esc(opts.action) + "</button>" : "");
    el.classList.add("show");
    clearTimeout(toastTimer);
    const btn = el.querySelector("button");
    if (btn) {
      btn.addEventListener("click", () => {
        el.classList.remove("show");
        if (opts.onAction) opts.onAction();
      });
    }
    toastTimer = setTimeout(() => el.classList.remove("show"), opts.duration || 2600);
  };

  /* ---------------- layer / sheet ---------------- */
  const layer = () => document.getElementById("layer");
  const host = () => document.getElementById("layerHost");

  U.closeLayer = () => {
    const l = layer();
    if (!l) return;
    l.classList.remove("open", "center");
    l.setAttribute("aria-hidden", "true");
    host().innerHTML = "";
  };

  U.sheet = (opts) => {
    opts = opts || {};
    const l = layer(), h = host();
    if (!l || !h) return;
    h.innerHTML = '<div class="sheet glass" role="dialog" aria-modal="true">' +
      '<div class="sheet-handle"></div>' +
      (opts.title ? '<div class="sheet-title">' + opts.title + "</div>" : "") +
      (opts.sub ? '<div class="sheet-sub">' + opts.sub + "</div>" : "") +
      (opts.body || "") + "</div>";
    l.classList.add("open");
    l.classList.toggle("center", !!opts.center);
    l.setAttribute("aria-hidden", "false");
    return h.firstElementChild;
  };

  U.actionsSheet = (opts) => {
    const items = (opts.actions || []).map((a, i) =>
      '<button class="sheet-action' + (a.danger ? " danger" : "") + '" data-sa="' + i + '">' +
      '<span class="sa-ico">' + (a.icon ? U.icon(a.icon, 18) : "") + "</span><span>" + a.label + "</span></button>"
    ).join("");
    const sh = U.sheet({
      title: opts.title || "",
      sub: opts.sub || "",
      body: '<div class="sheet-actions">' + items + "</div>"
    });
    U.$$(".sheet-action", sh).forEach((btn) => {
      btn.addEventListener("click", () => {
        const a = opts.actions[Number(btn.dataset.sa)];
        U.closeLayer();
        if (a && a.onClick) a.onClick();
      });
    });
    return sh;
  };

  U.confirm = (opts) => {
    const sh = U.sheet({
      center: true,
      title: opts.title || "确认",
      sub: opts.sub || "",
      body: '<div style="display:flex;gap:8px;margin-top:16px">' +
        '<button class="btn btn-soft grow" data-no>取消</button>' +
        '<button class="btn ' + (opts.danger ? "btn-danger" : "btn-primary") + ' grow" data-yes>' + U.esc(opts.yes || "确定") + "</button></div>"
    });
    sh.querySelector("[data-no]").addEventListener("click", U.closeLayer);
    sh.querySelector("[data-yes]").addEventListener("click", () => {
      U.closeLayer();
      if (opts.onYes) opts.onYes();
    });
  };

  // global layer events
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-close]")) U.closeLayer();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") U.closeLayer();
  });

  /* ---------------- files ---------------- */
  U.readFile = (file, max, quality) => new Promise((resolve, reject) => {
    if (!file) return reject(new Error("no file"));
    if (!/^image\//.test(file.type || "")) return reject(new Error("not image"));
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error || new Error("read fail"));
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let w = img.width, h = img.height;
        const m = max || 640;
        if (w > m || h > m) {
          const r = Math.min(m / w, m / h);
          w = Math.round(w * r); h = Math.round(h * r);
        }
        const c = document.createElement("canvas");
        c.width = w; c.height = h;
        const ctx = c.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        try { resolve(c.toDataURL("image/jpeg", quality || 0.86)); }
        catch (err) { reject(err); }
      };
      img.onerror = () => reject(new Error("image fail"));
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

  U.pickImage = (cb, opts) => {
    const input = document.getElementById(opts && opts.cover ? "coverInput" : "avatarInput");
    if (!input) return;
    input.value = "";
    input.onchange = async () => {
      const f = input.files && input.files[0];
      if (!f) return;
      try {
        const data = await U.readFile(f, opts && opts.max || 640, opts && opts.quality || .86);
        cb(data);
      } catch (e) { U.toast("图片读取失败，换一张试试"); }
    };
    input.click();
  };

  U.copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      U.toast("已复制");
    } catch (e) {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); U.toast("已复制"); } catch (err) { U.toast("复制失败"); }
      ta.remove();
    }
  };

  U.download = (name, text, type) => {
    const blob = new Blob([text], { type: type || "application/json;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  /* ---------------- mention ---------------- */
  U.mentionHTML = (text) => {
    let s = U.esc(text);
    s = s.replace(/@所有人/g, '<span class="mention mention-all">@所有人</span>');
    s = s.replace(/@([\u4e00-\u9fa5A-Za-z0-9_]{1,10})/g, (m, n) => '<span class="mention">@' + n + "</span>");
    return s;
  };

  // add mention tokens for accessibility
  U.nameMention = (name) => "@" + name;

  U.empty = (icon, title, sub) =>
    '<div class="empty"><div class="e-ico">' + U.icon(icon || "cloud", 24) + '</div><div class="e-title">' + U.esc(title) +
    "</div>" + (sub ? '<div class="e-sub">' + U.esc(sub) + "</div>" : "") + "</div>";

  U.scrollBottom = (el) => {
    if (!el) return;
    requestAnimationFrame(() => { el.scrollTop = el.scrollHeight; });
  };

  U.navIconInit = () => {
    U.$$(".tab-ico[data-icon]").forEach((el) => { el.innerHTML = U.icon(el.dataset.icon, 21); });
  };

  U.hexToRgba = (hex, a) => {
    const rgb = M.hexToRgb ? M.hexToRgb(hex) : [107, 118, 255];
    return "rgba(" + rgb.join(",") + "," + a + ")";
  };

  M.ui = U;
})();
