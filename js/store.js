/* ============================================================
   Milk · 传讯 — 状态仓库
   ============================================================ */
(function () {
  "use strict";
  const M = window.Milk;
  const KEY = "milk.v2.state";
  const D = M.data;

  const clone = (x) => JSON.parse(JSON.stringify(x));

  function deepMerge(base, patch) {
    if (Array.isArray(base)) return Array.isArray(patch) ? patch : base;
    if (base && typeof base === "object" && patch && typeof patch === "object") {
      const out = {};
      Object.keys(base).forEach((k) => { out[k] = deepMerge(base[k], patch[k]); });
      Object.keys(patch).forEach((k) => { if (!(k in out)) out[k] = patch[k]; });
      return out;
    }
    return patch === undefined ? base : patch;
  }

  function read() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) { return null; }
  }

  const S = {
    state: null,
    listeners: [],
    _timer: 0,

    init() {
      const saved = read();
      const base = D.initialState();
      this.state = saved ? deepMerge(base, saved) : base;
      if (!Array.isArray(this.state.profile && this.state.profile.id)) { /* noop */ }
      this.apply();
      this.saveNow();
      return this.state;
    },

    onChange(fn) { this.listeners.push(fn); },
    emit() { this.listeners.forEach((f) => { try { f(this.state); } catch (e) {} }); },

    save() {
      clearTimeout(this._timer);
      this._timer = setTimeout(() => this.saveNow(), 180);
    },

    saveNow() {
      try { localStorage.setItem(KEY, JSON.stringify(this.state)); }
      catch (e) {
        if (window.Milk && M.ui && M.ui.toast) M.ui.toast("本地存储已满，建议导出备份或换一张小一点的图片");
      }
    },

    update(mutator, opts) {
      mutator(this.state);
      this.save();
      this.apply();
      if (!opts || opts.render !== false) { if (M.rerender) M.rerender(); }
      this.emit();
    },

    reset() {
      this.state = D.initialState();
      this.saveNow();
      this.apply();
      if (M.rerender) M.rerender();
      this.emit();
    },

    exportJSON() {
      return JSON.stringify(this.state, null, 2);
    },

    importJSON(text) {
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== "object") throw new Error("bad json");
      const base = D.initialState();
      this.state = deepMerge(base, parsed);
      this.state.version = 2;
      this.saveNow();
      this.apply();
      if (M.rerender) M.rerender();
      this.emit();
    },

    apply() {
      const st = this.state;
      if (!st) return;
      const set = st.settings || {};
      const root = document.documentElement;

      // theme
      let dark = set.theme === "dark";
      if (set.theme === "auto") {
        dark = !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
      }
      root.setAttribute("data-theme", dark ? "dark" : "light");
      const meta = document.getElementById("metaThemeColor");
      if (meta) meta.setAttribute("content", dark ? "#0b0c11" : "#eef1ff");

      // glass
      const glass = Math.max(0, Math.min(100, Number(set.glass) || 0));
      const alpha = 0.12 + (glass / 100) * 0.82;
      root.style.setProperty("--glass-alpha", alpha.toFixed(3));
      root.style.setProperty("--glass-blur", Math.max(0, Math.min(40, Number(set.blur) || 0)) + "px");

      // accent
      const accent = set.accent || "#6b76ff";
      const rgb = hexToRgb(accent);
      root.style.setProperty("--accent", accent);
      root.style.setProperty("--accent-rgb", rgb.join(", "));
      root.style.setProperty("--accent-soft", "rgba(" + rgb.join(", ") + ", .14)");

      // motion / font
      root.classList.toggle("reduce-motion", !!set.reduceMotion);
      const scale = Number(set.fontScale) || 1;
      root.style.setProperty("--font-scale", scale);
      const view = document.getElementById("view");
      if (view) view.style.zoom = scale === 1 ? "" : String(scale);
    },

    // ---------------- profile ----------------
    saveProfile(patch, who) {
      this.update((st) => {
        const target = (who === "ta" || who === "partner") ? st.partner : st.profile;
        Object.assign(target, patch);
      });
    },

    // ---------------- chat ----------------
    addMessage(msg) {
      this.update((st) => {
        st.chat.messages.push(Object.assign({
          id: D.uid("m"), from: "me", text: "", time: Date.now(),
          emotion: null, intent: null, mood: null, supplement: null,
          replyTo: null, recalled: false
        }, msg));
        if (msg.from !== "ta") st.ui.lastSeenChat = Date.now();
      });
      return this.state.chat.messages[this.state.chat.messages.length - 1];
    },

    findMessage(id) { return this.state.chat.messages.find((m) => m.id === id); },

    recallMessage(id) {
      const st = this.state;
      const msg = st.chat.messages.find((m) => m.id === id);
      if (!msg || msg.recalled) return false;
      msg.recalled = true;
      msg.recalledAt = Date.now();
      st.recall.history.unshift({
        id: msg.id, from: msg.from, text: msg.text, time: msg.time,
        recalledAt: msg.recalledAt, emotion: msg.emotion, intent: msg.intent,
        mood: msg.mood, supplement: msg.supplement, source: "chat"
      });
      st.recall.history = st.recall.history.slice(0, 80);
      this.save();
      if (M.rerender) M.rerender();
      return true;
    },

    removeRecall(id) {
      this.update((st) => { st.recall.history = st.recall.history.filter((x) => x.id !== id); });
    },

    restoreRecall(id) {
      const st = this.state;
      const item = st.recall.history.find((x) => x.id === id);
      if (!item) return null;
      st.recall.history = st.recall.history.filter((x) => x.id !== id);
      const msg = st.chat.messages.find((m) => m.id === item.id);
      if (msg) {
        msg.recalled = false;
        delete msg.recalledAt;
        const idx = st.chat.messages.indexOf(msg);
        st.chat.messages.splice(idx, 1);
        st.chat.messages.push(msg);
        msg.time = Date.now();
        this.save();
        if (M.rerender) M.rerender();
        return msg;
      }
      this.save();
      return null;
    },

    deleteMessage(id) {
      this.update((st) => { st.chat.messages = st.chat.messages.filter((m) => m.id !== id); });
    },

    setQuote(id) {
      this.update((st) => { st.chat.quote = id || null; });
    },

    // ---------------- group ----------------
    addGroupMessage(msg) {
      this.update((st) => {
        st.group.messages.push(Object.assign({
          id: D.uid("g"), from: "me", text: "", time: Date.now(),
          emotion: null, recalled: false, mentions: []
        }, msg));
      });
      return this.state.group.messages[this.state.group.messages.length - 1];
    },

    recallGroupMessage(id) {
      const st = this.state;
      const msg = st.group.messages.find((m) => m.id === id);
      if (!msg || msg.recalled) return false;
      msg.recalled = true;
      msg.recalledAt = Date.now();
      st.recall.history.unshift({
        id: msg.id, from: msg.from, text: msg.text, time: msg.time,
        recalledAt: msg.recalledAt, emotion: msg.emotion, intent: "群聊",
        mood: null, supplement: null, source: "group"
      });
      this.save();
      if (M.rerender) M.rerender();
      return true;
    },

    groupMember(id) { return this.state.group.members.find((m) => m.id === id); },

    addGroupMember(member) {
      this.update((st) => {
        st.group.members.push(Object.assign({
          id: D.uid("gm"), name: "新成员", color: ["#8ea1ff", "#ff9ccb"], avatar: null, tag: ""
        }, member));
      });
      return this.state.group.members[this.state.group.members.length - 1];
    },

    updateGroupMember(id, patch) {
      this.update((st) => {
        const m = st.group.members.find((x) => x.id === id);
        if (m) Object.assign(m, patch);
      });
    },

    removeGroupMember(id) {
      if (id === "me") return;
      this.update((st) => {
        st.group.members = st.group.members.filter((m) => m.id !== id);
      });
    },

    // ---------------- ask ----------------
    addAsk(q, a, cat, mood) {
      const item = { id: D.uid("a"), q, a, cat: cat || "问问", time: Date.now(), mood: mood || "温柔" };
      this.update((st) => { st.ask.history.unshift(item); st.ask.history = st.ask.history.slice(0, 60); });
      return item;
    },

    // ---------------- music ----------------
    setMusic(patch) {
      this.update((st) => { Object.assign(st.music, patch); }, { render: false });
    },

    toggleLike(id) {
      this.update((st) => {
        const i = st.music.likes.indexOf(id);
        if (i >= 0) st.music.likes.splice(i, 1); else st.music.likes.push(id);
      }, { render: false });
    },

    // ---------------- sync ----------------
    addSync(me, ta, score, note) {
      const date = new Date().toLocaleDateString("zh-CN", { month: "2-digit", day: "2-digit" });
      const rec = { id: D.uid("s"), date, me, ta, score, note, time: Date.now() };
      this.update((st) => {
        st.sync.records.unshift(rec);
        st.sync.records = st.sync.records.slice(0, 30);
        st.sync.last = rec;
      });
      return rec;
    },

    // ---------------- cards ----------------
    saveCard(text) {
      if (!text || !text.trim()) return;
      this.update((st) => {
        st.cards.saved.unshift({ id: D.uid("c"), text: text.trim(), time: Date.now() });
        st.cards.saved = st.cards.saved.slice(0, 50);
      });
    },

    removeCard(id) {
      this.update((st) => { st.cards.saved = st.cards.saved.filter((c) => c.id !== id); });
    },

    // ---------------- settings ----------------
    setSettings(patch, opts) {
      this.update((st) => { Object.assign(st.settings, patch); }, opts);
    },

    // ---------------- misc ----------------
    markChatSeen() {
      this.state.ui.lastSeenChat = Date.now();
      this.save();
    }
  };

  function hexToRgb(hex) {
    const h = (hex || "#6b76ff").replace("#", "");
    const v = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
    return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
  }

  M.store = S;
  M.hexToRgb = hexToRgb;

  // auto theme listener
  if (window.matchMedia) {
    try {
      window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
        if (S.state && S.state.settings.theme === "auto") S.apply();
      });
    } catch (e) {}
  }
})();
