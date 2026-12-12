/* ============================================================
   Milk · 传讯 — 单聊
   ============================================================ */
(function () {
  "use strict";
  const M = window.Milk;
  const U = M.ui;
  const D = M.data;

  let draft = { text: "", supplement: "", emotion: null, intent: null, open: false };
  let replyTimers = [];

  function clearTimers() { replyTimers.forEach((t) => clearTimeout(t)); replyTimers = []; }

  function currentMood() {
    const st = M.store.state;
    return st.partner.mood || "想你";
  }

  function msgHTML(m, st) {
    const ta = st.partner, me = st.profile;
    const who = m.from === "me" ? me : ta;
    const quoted = m.replyTo ? st.chat.messages.find((x) => x.id === m.replyTo) : null;
    const chips = [];
    if (m.emotion) chips.push('<span class="meta-chip emotion">' + U.esc(m.emotion) + "</span>");
    if (m.intent) chips.push('<span class="meta-chip intent">' + U.esc(m.intent) + "</span>");
    if (m.mood && m.from === "ta") chips.push('<span class="meta-chip mood">' + (D.MOOD_EMOJI[m.mood] || "") + " TA 的心情 · " + U.esc(m.mood) + "</span>");
    return '<div class="msg ' + (m.from === "me" ? "me" : "ta") + '" data-mid="' + m.id + '">' +
      U.avatar(who, "sm") +
      '<div class="msg-body">' +
        '<div class="bubble" data-mid="' + m.id + '">' +
          (quoted ? '<div class="bq"><b>引用 · ' + U.esc(quoted.from === "me" ? "我" : ta.name) + "</b><span>" + U.esc(quoted.recalled ? "已撤回的消息" : quoted.text) + "</span></div>" : "") +
          U.esc(m.text) +
        "</div>" +
        (chips.length ? '<div class="meta-row">' + chips.join("") + "</div>" : "") +
        (m.supplement ? '<div class="supplement">补充 · ' + U.esc(m.supplement) + "</div>" : "") +
        '<div class="msg-foot">' + U.fmtTime(m.time) + "</div>" +
      "</div>" +
      '<button class="msg-more" data-more="' + m.id + '" aria-label="消息操作">' + U.icon("more", 15) + "</button>" +
    "</div>";
  }

  function renderMessages(st) {
    let out = "";
    let lastDay = "";
    st.chat.messages.forEach((m) => {
      const day = new Date(m.time).toDateString();
      if (day !== lastDay) {
        out += '<div class="date-sep"><span>' + U.dayLabel(m.time) + "</span></div>";
        lastDay = day;
      }
      if (m.recalled) {
        out += '<div class="recalled"><span>' + U.icon("undo", 12) + (m.from === "me" ? "你撤回了一条消息" : "TA 撤回了一条消息") +
          (m.from === "me" ? ' · <button data-reedit="' + m.id + '">重新编辑</button>' : "") + "</span></div>";
      } else {
        out += msgHTML(m, st);
      }
    });
    if (st.chat.typing) {
      out += '<div class="typing">' + U.avatar(st.partner, "sm") +
        '<div class="bubble"><span class="typing-dots"><i></i><i></i><i></i></span></div></div>';
    }
    return out;
  }

  const page = {
    render() {
      if (M.pendingChat) { draft.text = M.pendingChat; draft.open = false; M.pendingChat = null; }
      const st = M.store.state;
      const ta = st.partner;
      const quoteMsg = st.chat.quote ? st.chat.messages.find((m) => m.id === st.chat.quote) : null;
      const moodEmoji = D.MOOD_EMOJI[ta.mood] || "💭";
      const recallWin = st.settings.recallWindow || 120;
      const recallMin = recallWin < 60 ? recallWin + " 秒" : Math.round(recallWin / 60) + " 分钟";

      const tags = [];
      if (draft.emotion) tags.push('<span class="composer-tag">情绪 · ' + U.esc(draft.emotion) + '<button data-clear="emotion" aria-label="清除情绪">' + U.icon("close", 10) + "</button></span>");
      if (draft.intent) tags.push('<span class="composer-tag">意图 · ' + U.esc(draft.intent) + '<button data-clear="intent" aria-label="清除意图">' + U.icon("close", 10) + "</button></span>");
      if (draft.supplement) tags.push('<span class="composer-tag">补充 · ' + U.esc(draft.supplement.slice(0, 12)) + '<button data-clear="supplement" aria-label="清除补充">' + U.icon("close", 10) + "</button></span>");

      return '<div class="page chat-page">' +
        '<header class="chat-head">' +
          U.avatar(ta, "sm") +
          '<div class="ch-main"><div class="ch-name">' + U.esc(ta.name) + '<span class="tag accent">TA</span></div>' +
            '<div class="ch-sub"><span class="pulse-dot"></span>' + U.esc(ta.mood) + " · " + U.esc(ta.status || "在线") + "</div></div>" +
          '<div class="ch-actions">' +
            '<button class="icon-btn sm plain" data-act="chat-more" aria-label="聊天设置">' + U.icon("more", 19) + "</button>" +
          "</div>" +
        "</header>" +

        '<div class="chat-mood"><span class="cm-emoji">' + moodEmoji + '</span><span>TA 此刻的心情 · <b>' + U.esc(ta.mood) + "</b></span>" +
          '<span class="cm-right">撤回时限 ' + recallMin + "</span></div>" +

        '<div class="chat-scroll" id="chatScroll">' + renderMessages(st) +
          '<div class="date-sep" style="margin-bottom:4px"><span>消息只保存在本机 · 仅供温柔消遣</span></div>' +
        "</div>" +

        '<div class="composer-dock">' +
          '<div class="composer glass">' +
            (quoteMsg ? '<div class="composer-tag" style="align-self:flex-start;max-width:100%;overflow:hidden">引用 · ' + U.esc(quoteMsg.text.slice(0, 18)) +
              '<button data-act="clear-quote" aria-label="取消引用">' + U.icon("close", 10) + "</button></div>" : "") +
            (tags.length ? '<div class="composer-tags">' + tags.join("") + "</div>" : "") +
            '<div class="composer-row">' +
              '<button class="round-btn ' + (draft.open ? "on" : "") + '" data-act="toggle-extras" aria-label="更多表达">' + U.icon(draft.open ? "close" : "plus", 19) + "</button>" +
              '<textarea id="chatInput" rows="1" placeholder="说点什么…">' + U.esc(draft.text) + "</textarea>" +
              '<button class="send-btn" data-act="send" aria-label="发送">' + U.icon("send", 19) + "</button>" +
            "</div>" +
            '<div class="composer-extras' + (draft.open ? "" : " hidden") + '">' +
              '<div><div class="extra-label">补充一句（可选）</div><input class="extra-input" id="chatSupplement" maxlength="60" placeholder="让这句话多一点背景…" value="' + U.attr(draft.supplement) + '"></div>' +
              '<div><div class="extra-label">我的情绪</div><div class="chip-row">' +
                D.EMOTIONS.map((e) => '<button class="chip sm ' + (draft.emotion === e ? "on" : "") + '" data-ce="' + U.attr(e) + '">' + (D.MOOD_EMOJI[e] || "") + " " + U.esc(e) + "</button>").join("") +
              "</div></div>" +
              '<div><div class="extra-label">交流意图</div><div class="chip-row">' +
                D.INTENTS.map((e) => '<button class="chip sm ' + (draft.intent === e ? "on" : "") + '" data-ci="' + U.attr(e) + '">' + U.esc(e) + "</button>").join("") +
              "</div></div>" +
              '<div class="extra-actions">' +
                '<button class="btn btn-soft btn-sm" data-go="cards">' + U.icon("card", 15) + "拼字卡</button>" +
                '<button class="btn btn-soft btn-sm" data-go="sentence">' + U.icon("text", 15) + "自由组句</button>" +
              "</div>" +
            "</div>" +
          "</div>" +
        "</div>" +
      "</div>";
    },

    mount(root) {
      const scroll = root.querySelector("#chatScroll");
      if (scroll) {
        scroll.scrollTop = scroll.scrollHeight;
        if (M._chatJump !== false) {
          requestAnimationFrame(() => { scroll.scrollTop = scroll.scrollHeight; });
        }
      }

      const input = root.querySelector("#chatInput");
      const supp = root.querySelector("#chatSupplement");
      const resize = () => {
        if (!input) return;
        input.style.height = "auto";
        input.style.height = Math.min(116, input.scrollHeight) + "px";
      };
      if (input) {
        resize();
        input.addEventListener("input", () => {
          draft.text = input.value;
          resize();
        });
        input.addEventListener("keydown", (e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
            e.preventDefault();
            send();
          }
        });
        setTimeout(() => { try { input.focus({ preventScroll: true }); } catch (e) {} }, 60);
      }
      if (supp) supp.addEventListener("input", () => { draft.supplement = supp.value; });

      root.querySelectorAll("[data-ce]").forEach((btn) => {
        btn.addEventListener("click", () => {
          draft.emotion = draft.emotion === btn.dataset.ce ? null : btn.dataset.ce;
          root.querySelectorAll("[data-ce]").forEach((b) => b.classList.toggle("on", b.dataset.ce === draft.emotion));
          U.haptic();
        });
      });
      root.querySelectorAll("[data-ci]").forEach((btn) => {
        btn.addEventListener("click", () => {
          draft.intent = draft.intent === btn.dataset.ci ? null : btn.dataset.ci;
          root.querySelectorAll("[data-ci]").forEach((b) => b.classList.toggle("on", b.dataset.ci === draft.intent));
          U.haptic();
        });
      });

      const toggle = root.querySelector('[data-act="toggle-extras"]');
      if (toggle) toggle.addEventListener("click", () => {
        draft.open = !draft.open;
        const ex = root.querySelector(".composer-extras");
        if (ex) ex.classList.toggle("hidden", !draft.open);
        toggle.classList.toggle("on", draft.open);
        toggle.innerHTML = U.icon(draft.open ? "close" : "plus", 19);
        if (draft.open && supp) setTimeout(() => supp.focus({ preventScroll: true }), 80);
        U.haptic();
      });

      const clearQuote = root.querySelector('[data-act="clear-quote"]');
      if (clearQuote) clearQuote.addEventListener("click", () => M.store.setQuote(null));

      root.querySelectorAll("[data-clear]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const k = btn.dataset.clear;
          draft[k] = k === "supplement" ? "" : null;
          M.rerender();
        });
      });

      const sendBtn = root.querySelector('[data-act="send"]');
      if (sendBtn) sendBtn.addEventListener("click", send);

      const moreBtn = root.querySelector('[data-act="chat-more"]');
      if (moreBtn) moreBtn.addEventListener("click", openChatSettings);

      root.querySelectorAll("[data-more]").forEach((btn) => {
        btn.addEventListener("click", (e) => { e.stopPropagation(); openMessageActions(btn.dataset.more); });
      });
      root.querySelectorAll(".bubble[data-mid]").forEach((bubble) => {
        bindLongPress(bubble, () => openMessageActions(bubble.dataset.mid));
      });
      root.querySelectorAll("[data-reedit]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const m = M.store.findMessage(btn.dataset.reedit);
          if (!m) return;
          draft.text = m.text || "";
          draft.emotion = m.emotion || null;
          draft.intent = m.intent || null;
          draft.supplement = m.supplement || "";
          draft.open = true;
          M.go("chat");
        });
      });

      function send() {
        const textEl = root.querySelector("#chatInput");
        const suppEl = root.querySelector("#chatSupplement");
        const text = (textEl ? textEl.value : draft.text).trim();
        const supplement = (suppEl ? suppEl.value : draft.supplement).trim();
        if (!text) { U.toast("先说点什么吧"); if (textEl) textEl.focus(); return; }
        const st = M.store.state;
        const snap = { emotion: draft.emotion, intent: draft.intent };
        draft = { text: "", supplement: "", emotion: null, intent: null, open: false };
        let created;
        M.store.update((s) => {
          created = {
            id: D.uid("m"), from: "me", text, time: Date.now(),
            emotion: snap.emotion, intent: snap.intent, mood: st.partner.mood,
            supplement: supplement || null,
            replyTo: s.chat.quote || null, recalled: false
          };
          s.chat.messages.push(created);
          s.chat.quote = null;
        });
        U.haptic(10);
        M._chatJump = true;
        setTimeout(() => {
          const sc = document.getElementById("chatScroll");
          if (sc) sc.scrollTop = sc.scrollHeight;
        }, 30);
        U.toast("已发送给 " + st.partner.name, {
          action: "撤回", duration: 4500,
          onAction: () => recall(created.id)
        });
        scheduleReply(created);
      }

      function scheduleReply(msg) {
        const st = M.store.state;
        st.chat.typing = true;
        if (M.rerender) M.rerender();
        const delay = U.rand(900, 2100);
        const timer = setTimeout(() => {
          const s = M.store.state;
          s.chat.typing = false;
          let pool = D.TA_REPLIES[msg.intent] || D.FALLBACK_REPLIES;
          if ((msg.emotion === "委屈" || msg.emotion === "低落") && msg.intent !== "求安慰") {
            pool = D.TA_REPLIES["求安慰"].concat(pool);
          }
          const r = U.pick(pool);
          const supplement = r.sup || (Math.random() < 0.22 ? U.pick(D.SUPPLEMENTS) : null);
          const reply = {
            id: D.uid("m"), from: "ta", text: r.text, time: Date.now(),
            emotion: r.emo, intent: r.intent, mood: r.mood || currentMood(),
            supplement, replyTo: null, recalled: false
          };
          M.store.update((s2) => {
            s2.chat.messages.push(reply);
            s2.partner.mood = reply.mood;
            if (callbackAfterReply) { /* noop */ }
          });
          U.haptic(5);
          const sc = document.getElementById("chatScroll");
          if (sc) sc.scrollTop = sc.scrollHeight;
        }, delay);
        replyTimers.push(timer);
      }
    },

    leave() { /* 保留输入草稿 */ }
  };

  let callbackAfterReply = false;

  function canRecall(msg) {
    const st = M.store.state;
    return msg && msg.from === "me" && !msg.recalled && (Date.now() - msg.time) <= (st.settings.recallWindow || 120) * 1000;
  }

  function recall(id) {
    const msg = M.store.findMessage(id);
    if (!msg) return;
    if (!canRecall(msg)) { U.toast("超过撤回时限了"); return; }
    M.store.recallMessage(id);
    U.haptic(14);
    U.toast("已撤回");
    const st = M.store.state;
    if (st.settings.recallRefill && Math.random() < 0.62) {
      const timer = setTimeout(() => {
        const s = M.store.state;
        const reply = {
          id: D.uid("m"), from: "ta", text: U.pick(D.RECALL_REPLIES), time: Date.now(),
          emotion: "好奇", intent: "试探", mood: U.pick(["雀跃", "认真", "想你"]),
          supplement: null, replyTo: null, recalled: false
        };
        M.store.update((s2) => { s2.chat.messages.push(reply); s2.partner.mood = reply.mood; });
      }, 1500);
      replyTimers.push(timer);
    }
  }

  function openMessageActions(id) {
    const st = M.store.state;
    const msg = M.store.findMessage(id);
    if (!msg) return;
    const actions = [];
    if (canRecall(msg)) {
      actions.push({ label: "撤回这条消息", icon: "undo", onClick: () => recall(id) });
    }
    actions.push({ label: "引用", icon: "quote", onClick: () => { M.store.setQuote(id); U.toast("已引用，写下你想接的话"); } });
    actions.push({ label: "复制文字", icon: "copy", onClick: () => U.copy(msg.text) });
    actions.push({ label: "删除", icon: "trash", danger: true, onClick: () => {
      U.confirm({ title: "删除这条消息？", sub: "只会在本机删除，无法恢复。", yes: "删除", danger: true, onYes: () => { M.store.deleteMessage(id); U.toast("已删除"); } });
    } });
    U.actionsSheet({
      title: msg.from === "me" ? "我发送的消息" : "TA 发送的消息",
      sub: U.fmtDate(msg.time) + (msg.mood ? " · TA 的心情：" + msg.mood : ""),
      actions
    });
  }

  function openChatSettings() {
    const st = M.store.state;
    const opts = [30, 60, 120, 300];
    const sh = U.sheet({
      title: "聊天设置",
      sub: "撤回、补发与 TA 的资料。",
      body:
        '<div class="sheet-sec"><div class="sheet-sec-title">撤回时限</div><div class="wrap">' +
          opts.map((s) => '<button class="chip ' + ((st.settings.recallWindow || 120) === s ? "on" : "") + '" data-win="' + s + '">' + (s < 60 ? s + " 秒" : (s / 60) + " 分钟") + "</button>").join("") +
        "</div></div>" +
        '<div class="sheet-sec"><div class="row-between"><div><div class="sr-title" style="font-size:13px;font-weight:600">撤回后 TA 补发</div><div class="sr-sub">TA 可能会追问一句，让对话继续。</div></div>' +
          '<button class="toggle ' + (st.settings.recallRefill ? "on" : "") + '" data-refill></button></div></div>' +
        '<div class="divider"></div>' +
        '<div class="sheet-actions">' +
          '<button class="sheet-action" data-edit-ta><span class="sa-ico">' + U.icon("edit", 18) + '</span><span>编辑 TA 的资料</span></button>' +
          '<button class="sheet-action" data-clear-chat><span class="sa-ico">' + U.icon("trash", 18) + '</span><span>清空聊天记录</span></button>' +
          '<button class="sheet-action" data-recall-center><span class="sa-ico">' + U.icon("undo", 18) + '</span><span>打开撤回中心</span></button>' +
        "</div>"
    });
    sh.querySelectorAll("[data-win]").forEach((b) => b.addEventListener("click", () => {
      M.store.setSettings({ recallWindow: Number(b.dataset.win) });
      sh.querySelectorAll("[data-win]").forEach((x) => x.classList.toggle("on", x === b));
      U.toast("撤回时限已更新");
    }));
    sh.querySelector("[data-refill]").addEventListener("click", (e) => {
      const on = !M.store.state.settings.recallRefill;
      M.store.setSettings({ recallRefill: on }, { render: false });
      e.currentTarget.classList.toggle("on", on);
    });
    sh.querySelector("[data-edit-ta]").addEventListener("click", () => { U.closeLayer(); M.go("edit", { who: "ta" }); });
    sh.querySelector("[data-recall-center]").addEventListener("click", () => { U.closeLayer(); M.go("recall"); });
    sh.querySelector("[data-clear-chat]").addEventListener("click", () => {
      U.closeLayer();
      U.confirm({
        title: "清空所有聊天？", sub: "字卡与同频记录不会受影响。", yes: "清空", danger: true,
        onYes: () => { M.store.update((s) => { s.chat.messages = []; }); U.toast("聊天已清空"); }
      });
    });
  }

  function bindLongPress(el, fn) {
    let timer = 0, moved = false, startX = 0, startY = 0;
    el.addEventListener("pointerdown", (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      moved = false; startX = e.clientX; startY = e.clientY;
      timer = setTimeout(() => {
        if (!moved) { U.haptic(12); fn(); }
      }, 520);
    });
    el.addEventListener("pointermove", (e) => {
      if (Math.abs(e.clientX - startX) > 8 || Math.abs(e.clientY - startY) > 8) {
        moved = true; clearTimeout(timer);
      }
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach((ev) => el.addEventListener(ev, () => clearTimeout(timer)));
  }

  M.chatDraft = draft;
  M.pages = M.pages || {};
  M.pages.chat = page;
})();
