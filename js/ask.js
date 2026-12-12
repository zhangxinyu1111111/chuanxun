/* ============================================================
   Milk · 传讯 — 问问他
   ============================================================ */
(function () {
  "use strict";
  const M = window.Milk;
  const U = M.ui;
  const D = M.data;

  let cat = "me";
  let current = null;

  function answerFor(qObj, question) {
    let text;
    if (qObj && qObj.answers && qObj.answers.length) text = U.pick(qObj.answers);
    else text = U.pick(D.GENERIC_ANSWERS);
    return {
      id: D.uid("a"),
      q: question,
      a: text,
      cat: (D.ASK_CATEGORIES.find((c) => c.id === cat) || {}).name || "问问",
      time: Date.now(),
      mood: U.pick(["温柔", "认真", "想你", "心软", "雀跃"]),
      emotion: U.pick(["温柔", "害羞", "认真", "期待"]),
      intent: U.pick(["分享", "试探", "关心"])
    };
  }

  function findPreset(q) {
    for (const c of D.ASK_CATEGORIES) {
      const hit = c.questions.find((x) => x.q === q);
      if (hit) return hit;
    }
    return null;
  }

  const page = {
    render() {
      const st = M.store.state;
      const ta = st.partner;
      const category = D.ASK_CATEGORIES.find((c) => c.id === cat) || D.ASK_CATEGORIES[0];
      if (!current && st.ask.history.length) {
        const h = st.ask.history[0];
        current = { q: h.q, a: h.a, cat: h.cat, time: h.time, mood: h.mood, emotion: "温柔", intent: "分享" };
      }
      const history = st.ask.history.slice(0, 8);

      const answerHTML = current ? '<section class="ask-answer glass">' +
        '<div class="ask-q"><span class="aq-mark">Q</span><span>' + U.esc(current.q) + "</span></div>" +
        '<div class="ask-a">' + U.esc(current.a) + "</div>" +
        '<div class="ask-meta">' +
          '<span class="chip sm accent">' + (D.MOOD_EMOJI[current.mood] || "💭") + " TA 的心情 · " + U.esc(current.mood) + "</span>" +
          '<span class="chip sm">' + U.esc(current.emotion || "温柔") + "</span>" +
          '<span class="chip sm">' + U.esc(current.intent || "分享") + "</span>" +
        "</div>" +
        '<div class="ask-actions">' +
          '<button class="btn btn-soft btn-sm" data-act="reroll">' + U.icon("refresh", 15) + "再答一次</button>" +
          '<button class="btn btn-primary btn-sm" data-act="to-chat">' + U.icon("send", 15) + "转存到传讯</button>" +
        "</div></section>" : "";

      const historyHTML = history.length ? history.map((h) =>
        '<button class="history-item" data-h="' + U.attr(h.id) + '" style="display:block;width:100%;text-align:left">' +
          '<div class="hi-q">' + U.esc(h.q) + "</div>" +
          '<div class="hi-a">' + U.esc(h.a) + "</div>" +
        "</button>").join("") : U.empty("question", "还没有问过", "选一个问题，听听 TA 怎么说");

      return '<div class="page">' +
        '<header class="page-head">' +
          '<button class="back-btn" data-go="apps" aria-label="返回">' + U.icon("back", 20) + "</button>" +
          '<div class="ph-title">问问他<span class="ph-sub">有些话，直接问就好</span></div>' +
          U.avatar(ta, "sm") +
        "</header>" +

        '<section class="ask-hero glass">' +
          '<h2>问 ' + U.esc(ta.name) + " 一个问题</h2>" +
          '<p>不是考试，也没有标准答案。你问，他答。</p>' +
          '<div class="ask-box"><input class="ask-input" id="askInput" maxlength="50" placeholder="比如：今天想我了吗？">' +
            '<button class="btn btn-primary btn-icon" data-act="ask-custom" aria-label="提问">' + U.icon("send", 18) + "</button></div>" +
        "</section>" +

        answerHTML +

        '<div class="section-head"><h2>题库</h2><span class="muted" style="font-size:11px">选一个，听答案</span></div>' +
        '<div class="chip-row" style="margin-bottom:10px">' +
          D.ASK_CATEGORIES.map((c) => '<button class="chip ' + (c.id === cat ? "on" : "") + '" data-cat="' + c.id + '">' + U.icon(c.icon, 13) + " " + c.name + "</button>").join("") +
        "</div>" +
        '<div class="q-cards">' + category.questions.map((q, i) =>
          '<button class="q-card" data-q="' + i + '"><span class="q-ico">' + U.icon("question", 16) + "</span>" +
          '<span class="q-text">' + U.esc(q.q) + "</span>" + U.icon("chevronRight", 15) + "</button>"
        ).join("") + "</div>" +

        '<div class="section-head"><h2>问过的</h2><span class="muted" style="font-size:11px">' + st.ask.history.length + " 条</span></div>" +
        '<div>' + historyHTML + "</div>" +
      "</div>";
    },

    mount(root) {
      const st = M.store.state;
      const ta = st.partner;

      root.querySelectorAll("[data-cat]").forEach((b) => {
        b.addEventListener("click", () => { cat = b.dataset.cat; U.haptic(); M.rerender(); });
      });

      root.querySelectorAll("[data-q]").forEach((b) => {
        b.addEventListener("click", () => {
          const category = D.ASK_CATEGORIES.find((c) => c.id === cat) || D.ASK_CATEGORIES[0];
          const qObj = category.questions[Number(b.dataset.q)];
          if (!qObj) return;
          ask(qObj.q, qObj);
        });
      });

      const input = root.querySelector("#askInput");
      const customBtn = root.querySelector('[data-act="ask-custom"]');
      if (customBtn) customBtn.addEventListener("click", () => {
        const q = (input && input.value || "").trim();
        if (!q) { U.toast("先写下你的问题"); if (input) input.focus(); return; }
        ask(q, findPreset(q));
      });
      if (input) input.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.isComposing) {
          e.preventDefault();
          const q = input.value.trim();
          if (q) ask(q, findPreset(q));
        }
      });

      const reroll = root.querySelector('[data-act="reroll"]');
      if (reroll) reroll.addEventListener("click", () => {
        if (!current) return;
        const qObj = findPreset(current.q);
        const item = answerFor(qObj, current.q);
        current = item;
        M.store.addAsk(item.q, item.a, item.cat, item.mood);
        U.toast("TA 想了想，换了个答案");
      });

      const toChat = root.querySelector('[data-act="to-chat"]');
      if (toChat) toChat.addEventListener("click", () => {
        if (!current) return;
        M.store.update((s) => {
          s.chat.messages.push({
            id: D.uid("m"), from: "ta", text: current.a, time: Date.now(),
            emotion: current.emotion || "温柔", intent: current.intent || "分享",
            mood: current.mood, supplement: "你问：" + current.q,
            replyTo: null, recalled: false
          });
          s.partner.mood = current.mood;
        });
        U.toast("已放进传讯");
        M.go("chat");
      });

      root.querySelectorAll("[data-h]").forEach((b) => {
        b.addEventListener("click", () => {
          const h = st.ask.history.find((x) => x.id === b.dataset.h);
          if (!h) return;
          current = { q: h.q, a: h.a, cat: h.cat, time: h.time, mood: h.mood, emotion: "温柔", intent: "分享" };
          M.rerender();
          window.scrollTo(0, 0);
          const v = document.getElementById("view");
          if (v) v.scrollTop = 0;
        });
      });

      function ask(question, qObj) {
        const item = answerFor(qObj, question);
        current = item;
        M.store.addAsk(item.q, item.a, item.cat, item.mood);
        U.haptic(8);
        const v = document.getElementById("view");
        if (v) v.scrollTo({ top: 0, behavior: "smooth" });
      }
    },

    leave() {}
  };

  M.pages = M.pages || {};
  M.pages.ask = page;
})();
