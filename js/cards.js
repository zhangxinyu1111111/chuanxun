/* ============================================================
   Milk · 传讯 — 拼字卡 / 自由组句
   ============================================================ */
(function () {
  "use strict";
  const M = window.Milk;
  const U = M.ui;
  const D = M.data;

  /* ================= 拼字卡 ================= */
  let tiles = [];
  let tilesPack = null;

  function ensureTiles(pack) {
    if (tilesPack !== pack || !tiles.length) {
      tilesPack = pack;
      tiles = D.CARD_PACKS[pack].chars.slice();
    }
    return tiles;
  }

  function cardText() {
    return M.store.state.cards.slots.join("");
  }

  function sendToChat(text, emotion, intent) {
    if (!text) { U.toast("先拼一句话吧"); return; }
    const mood = M.store.state.partner.mood;
    M.store.update((s) => {
      s.chat.messages.push({
        id: D.uid("m"), from: "me", text, time: Date.now(),
        emotion: emotion || "期待", intent: intent || "分享", mood,
        supplement: "用字卡拼出来的", replyTo: null, recalled: false
      });
      s.cards.slots = [];
    });
    U.toast("已放进传讯");
    M.go("chat");
  }

  const cards = {
    render() {
      const st = M.store.state;
      const pack = st.cards.pack || "daily";
      const packData = D.CARD_PACKS[pack] || D.CARD_PACKS.daily;
      const ts = ensureTiles(pack);
      const text = cardText();

      return '<div class="page">' +
        '<header class="page-head">' +
          '<button class="back-btn" data-go="apps" aria-label="返回">' + U.icon("back", 20) + "</button>" +
          '<div class="ph-title">拼字卡<span class="ph-sub">把想说的话，一个字一个字拼出来</span></div>' +
          '<button class="icon-btn sm plain" data-go="chat" aria-label="去传讯">' + U.icon("send", 18) + "</button>" +
        "</header>" +

        '<div class="chip-row" style="margin-bottom:10px">' +
          Object.keys(D.CARD_PACKS).map((k) =>
            '<button class="chip ' + (k === pack ? "on" : "") + '" data-pack="' + k + '">' + D.CARD_PACKS[k].name + "</button>").join("") +
        "</div>" +

        '<section class="card-stage glass">' +
          '<div class="card-slots" id="slots">' + renderSlots(st) + "</div>" +
          '<div class="preview-card" id="previewCard" style="' + (text ? "" : "color:var(--faint);font-size:12.5px") + '">' +
            (text ? U.esc(text) : "拼好的句子会出现在这里") + "</div>" +
          '<div class="card-toolbar">' +
            '<button class="btn btn-soft btn-sm" data-act="backspace">' + U.icon("back", 14) + "退格</button>" +
            '<button class="btn btn-soft btn-sm" data-act="shuffle">' + U.icon("shuffle", 14) + "打乱</button>" +
            '<button class="btn btn-soft btn-sm" data-act="clear">' + U.icon("trash", 14) + "清空</button>" +
          "</div>" +
        "</section>" +

        '<div class="section-head"><h2>字库 · ' + packData.name + '</h2><span class="muted" style="font-size:10.5px">点字加入</span></div>' +
        '<section class="glass" style="padding:12px;border-radius:var(--radius)">' +
          '<div class="card-tiles">' + ts.map((ch, i) =>
            '<button class="tile-btn" data-tile="' + i + '">' + U.esc(ch) + "</button>").join("") +
          "</div>" +
          '<div class="chip-row" style="margin-top:11px">' + D.CARD_PRESETS.map((p) =>
            '<button class="chip sm" data-preset="' + U.attr(p) + '">' + U.esc(p) + "</button>").join("") + "</div>" +
        "</section>" +

        '<div class="row" style="gap:8px;margin-top:13px">' +
          '<button class="btn btn-soft grow" data-act="save">' + U.icon("heart", 15) + "存为字卡</button>" +
          '<button class="btn btn-primary grow" data-act="send">' + U.icon("send", 15) + "发送到传讯</button>" +
        "</div>" +

        '<div class="section-head"><h2>我的字卡</h2><span class="muted" style="font-size:10.5px">' + st.cards.saved.length + " 张</span></div>" +
        (st.cards.saved.length ? '<section class="mini-list glass">' +
          st.cards.saved.map((c) =>
            '<div class="mini-item"><div class="mi-main"><div class="mi-text">' + U.esc(c.text) + '</div><div class="mi-time">' + U.fmtDate(c.time) + "</div></div>" +
              '<button class="icon-btn sm plain" data-saved-send="' + U.attr(c.id) + '" aria-label="发送">' + U.icon("send", 16) + "</button>" +
              '<button class="icon-btn sm plain" data-saved-del="' + U.attr(c.id) + '" aria-label="删除">' + U.icon("trash", 16) + "</button>" +
            "</div>").join("") + "</section>"
          : U.empty("card", "还没有收藏字卡", "拼一句喜欢的，存起来")) +

        '<div class="notice" style="margin-top:14px">' + U.icon("info", 14) +
          " 字卡以单字为单位，最多拼 14 个字。拼好的句子可以发送到传讯，也会带上情绪与意图。" +
        "</div>" +
      "</div>";
    },

    mount(root) {
      const st = M.store.state;
      const pack = st.cards.pack || "daily";
      ensureTiles(pack);

      const updateUI = () => {
        const s = M.store.state.cards.slots;
        const slots = root.querySelector("#slots");
        const prev = root.querySelector("#previewCard");
        if (slots) slots.innerHTML = renderSlots(M.store.state);
        const text = cardText();
        if (prev) {
          prev.textContent = text || "拼好的句子会出现在这里";
          prev.style.color = text ? "" : "var(--faint)";
          prev.style.fontSize = text ? "" : "12.5px";
        }
      };

      root.querySelectorAll("[data-tile]").forEach((b) => {
        b.addEventListener("click", () => {
          const s = M.store.state.cards;
          if (s.slots.length >= 14) { U.toast("最多拼 14 个字"); return; }
          s.slots.push(tiles[Number(b.dataset.tile)]);
          M.store.save();
          U.haptic(4);
          updateUI();
        });
      });

      const slotsEl = root.querySelector("#slots");
      if (slotsEl) slotsEl.addEventListener("click", (e) => {
        const slot = e.target.closest("[data-slot]");
        if (!slot) return;
        const s = M.store.state.cards;
        s.slots.splice(Number(slot.dataset.slot), 1);
        M.store.save();
        U.haptic(4);
        updateUI();
      });

      root.querySelectorAll("[data-pack]").forEach((b) => {
        b.addEventListener("click", () => {
          tilesPack = null;
          M.store.update((s) => { s.cards.pack = b.dataset.pack; s.cards.slots = []; });
          U.haptic();
        });
      });

      const backspace = root.querySelector('[data-act="backspace"]');
      if (backspace) backspace.addEventListener("click", () => {
        M.store.state.cards.slots.pop(); M.store.save(); updateUI(); U.haptic();
      });
      const clear = root.querySelector('[data-act="clear"]');
      if (clear) clear.addEventListener("click", () => {
        M.store.state.cards.slots = []; M.store.save(); updateUI(); U.haptic();
      });
      const shuffle = root.querySelector('[data-act="shuffle"]');
      if (shuffle) shuffle.addEventListener("click", () => {
        tiles = tiles.slice().sort(() => Math.random() - 0.5);
        M.rerender();
        U.haptic();
      });

      root.querySelectorAll("[data-preset]").forEach((b) => {
        b.addEventListener("click", () => {
          M.store.state.cards.slots = b.dataset.preset.split("").slice(0, 14);
          M.store.save();
          updateUI();
          U.haptic();
        });
      });

      const save = root.querySelector('[data-act="save"]');
      if (save) save.addEventListener("click", () => {
        const text = cardText();
        if (!text) { U.toast("先拼一句话吧"); return; }
        M.store.saveCard(text);
        U.toast("已存为字卡");
      });

      const send = root.querySelector('[data-act="send"]');
      if (send) send.addEventListener("click", () => {
        const emotion = pack === "coquette" ? "撒娇" : pack === "sorry" ? "道歉" : pack === "miss" ? "期待" : "平静";
        sendToChat(cardText(), emotion, pack === "sorry" ? "道歉" : "分享");
      });

      root.querySelectorAll("[data-saved-send]").forEach((b) => {
        b.addEventListener("click", () => {
          const c = M.store.state.cards.saved.find((x) => x.id === b.dataset.savedSend);
          if (c) sendToChat(c.text, "温柔", "分享");
        });
      });
      root.querySelectorAll("[data-saved-del]").forEach((b) => {
        b.addEventListener("click", () => {
          const c = M.store.state.cards.saved.find((x) => x.id === b.dataset.savedDel);
          if (!c) return;
          U.confirm({ title: "删除这张字卡？", sub: c.text, yes: "删除", danger: true, onYes: () => M.store.removeCard(c.id) });
        });
      });
    },

    leave() {}
  };

  function renderSlots(st) {
    const slots = st.cards.slots || [];
    if (!slots.length) {
      return '<span class="card-slot placeholder">点下面的字</span><span class="card-slot placeholder">组成一句话</span><span class="card-slot placeholder">→</span>';
    }
    return slots.map((ch, i) => '<button class="card-slot" data-slot="' + i + '">' + U.esc(ch) + "</button>").join("");
  }

  /* ================= 自由组句 ================= */
  function tokensFor(group, st) {
    const custom = (st.sentence.custom || []).filter((c) => c.group === group.id).map((c) => ({ text: c.text, custom: c.id }));
    return group.tokens.map((t) => ({ text: t })).concat(custom);
  }

  function assemble(st) {
    const picks = st.sentence.picks || {};
    const vals = D.SENTENCE_GROUPS.map((g) => {
      const list = tokensFor(g, st);
      return (list[picks[g.id] || 0] || list[0] || { text: "" }).text;
    });
    return vals[0] + "，" + vals[1] + vals[2] + "，" + vals[3];
  }

  const sentence = {
    render() {
      const st = M.store.state;
      const picked = assemble(st);

      return '<div class="page">' +
        '<header class="page-head">' +
          '<button class="back-btn" data-go="apps" aria-label="返回">' + U.icon("back", 20) + "</button>" +
          '<div class="ph-title">自由组句<span class="ph-sub">把想说的拆开，再重新组合</span></div>' +
          '<button class="icon-btn sm plain" data-go="chat" aria-label="去传讯">' + U.icon("send", 18) + "</button>" +
        "</header>" +

        '<section class="glass" style="padding:18px;border-radius:var(--radius);margin-bottom:13px">' +
          '<div class="card-title" style="margin-bottom:8px">预览</div>' +
          '<textarea class="sentence-preview" id="sentenceText" maxlength="80" style="width:100%;resize:none;outline:none">' + U.esc(st.sentence.text || picked) + "</textarea>" +
          '<div class="card-toolbar" style="margin-top:12px">' +
            '<button class="btn btn-soft btn-sm" data-act="random">' + U.icon("shuffle", 14) + "换一组</button>" +
            '<button class="btn btn-soft btn-sm" data-act="reset">' + U.icon("refresh", 14) + "重置</button>" +
          "</div>" +
        "</section>" +

        D.SENTENCE_GROUPS.map((g) =>
          '<div class="token-group"><div class="token-group-title">' + U.esc(g.name) + "</div>" +
            '<div class="token-row">' + tokensFor(g, st).map((t, i) =>
              '<button class="token ' + (((st.sentence.picks || {})[g.id] || 0) === i ? "on" : "") + '" data-group="' + g.id + '" data-index="' + i + '">' + U.esc(t.text) +
              (t.custom ? ' <span data-del-custom="' + t.custom + '" style="opacity:.5">×</span>' : "") + "</button>"
            ).join("") +
            '<button class="token" style="color:var(--accent)" data-add="' + g.id + '">＋ 自定义</button>' +
            "</div></div>").join("") +

        '<div class="row" style="gap:8px;margin-top:6px">' +
          '<button class="btn btn-soft grow" data-act="copy">' + U.icon("copy", 15) + "复制</button>" +
          '<button class="btn btn-soft grow" data-act="save">' + U.icon("heart", 15) + "存字卡</button>" +
          '<button class="btn btn-primary grow" data-act="send">' + U.icon("send", 15) + "发送</button>" +
        "</div>" +

        '<div class="section-head"><h2>最近拼好的</h2><span class="muted" style="font-size:10.5px">' + st.cards.saved.length + " 张字卡</span></div>" +
        (st.cards.saved.length ? '<section class="mini-list glass">' +
          st.cards.saved.slice(0, 6).map((c) =>
            '<div class="mini-item"><div class="mi-main"><div class="mi-text">' + U.esc(c.text) + '</div><div class="mi-time">' + U.fmtDate(c.time) + "</div></div>" +
              '<button class="icon-btn sm plain" data-use="' + U.attr(c.id) + '" aria-label="使用">' + U.icon("arrowUp", 15) + "</button>" +
            "</div>").join("") + "</section>"
          : U.empty("text", "还没有组合过句子", "从上面的词里各挑一个试试")) +

        '<div class="notice" style="margin-top:14px">' + U.icon("info", 14) +
          " 每一组选一个词，就能拼成一句话。也可以添加自己的词，下次还在。" +
        "</div>" +
      "</div>";
    },

    mount(root) {
      const st = M.store.state;
      const textEl = root.querySelector("#sentenceText");
      const refreshPreview = () => {
        const val = assemble(M.store.state);
        if (textEl) { textEl.value = val; M.store.state.sentence.text = val; M.store.save(); }
      };

      if (textEl) {
        textEl.addEventListener("input", () => {
          M.store.state.sentence.text = textEl.value;
          M.store.save();
          textEl.style.height = "auto";
          textEl.style.height = textEl.scrollHeight + "px";
        });
        textEl.style.height = "auto";
        textEl.style.height = textEl.scrollHeight + "px";
      }

      root.querySelectorAll("[data-group]").forEach((b) => {
        b.addEventListener("click", (e) => {
          if (e.target.closest("[data-del-custom]")) return;
          const s = M.store.state.sentence;
          s.picks[b.dataset.group] = Number(b.dataset.index);
          M.store.save();
          root.querySelectorAll('[data-group="' + b.dataset.group + '"]').forEach((x) => x.classList.toggle("on", x === b));
          refreshPreview();
          U.haptic(4);
        });
      });

      root.querySelectorAll("[data-del-custom]").forEach((b) => {
        b.addEventListener("click", (e) => {
          e.stopPropagation();
          const id = b.dataset.delCustom;
          M.store.update((s) => {
            s.sentence.custom = (s.sentence.custom || []).filter((c) => c.id !== id);
            s.sentence.picks = {};
            s.sentence.text = "";
          });
        });
      });

      root.querySelectorAll("[data-add]").forEach((b) => {
        b.addEventListener("click", () => {
          const groupId = b.dataset.add;
          const g = D.SENTENCE_GROUPS.find((x) => x.id === groupId);
          const sh = U.sheet({
            title: "添加自己的词",
            sub: "它会出现在「" + (g ? g.name : "自定义") + "」里，下次打开也还在。",
            body: '<input class="input" id="customToken" maxlength="12" placeholder="比如：在楼下等你">' +
              '<div class="row" style="gap:8px;margin-top:12px"><button class="btn btn-soft grow" data-cancel>取消</button>' +
              '<button class="btn btn-primary grow" data-ok>添加</button></div>'
          });
          const add = () => {
            const v = sh.querySelector("#customToken").value.trim();
            if (!v) { U.toast("先写一个词"); return; }
            M.store.update((s) => {
              s.sentence.custom = s.sentence.custom || [];
              s.sentence.custom.push({ id: D.uid("tk"), group: groupId, text: v });
              s.sentence.text = "";
            });
            U.closeLayer();
            U.toast("已添加");
          };
          sh.querySelector("[data-ok]").addEventListener("click", add);
          sh.querySelector("[data-cancel]").addEventListener("click", U.closeLayer);
          const inp = sh.querySelector("#customToken");
          inp.addEventListener("keydown", (e) => { if (e.key === "Enter") add(); });
          setTimeout(() => inp.focus(), 50);
        });
      });

      const random = root.querySelector('[data-act="random"]');
      if (random) random.addEventListener("click", () => {
        const s = M.store.state;
        const picks = {};
        D.SENTENCE_GROUPS.forEach((g) => {
          const list = tokensFor(g, s);
          picks[g.id] = Math.floor(Math.random() * list.length);
        });
        M.store.update((st2) => {
          st2.sentence.picks = picks;
          st2.sentence.text = assemble(st2);
        });
        U.haptic();
      });

      const reset = root.querySelector('[data-act="reset"]');
      if (reset) reset.addEventListener("click", () => {
        M.store.update((s) => {
          s.sentence.picks = {};
          s.sentence.text = "";
        });
        U.haptic();
      });

      const copy = root.querySelector('[data-act="copy"]');
      if (copy) copy.addEventListener("click", () => {
        U.copy((textEl && textEl.value) || M.store.state.sentence.text || assemble(M.store.state));
      });

      const save = root.querySelector('[data-act="save"]');
      if (save) save.addEventListener("click", () => {
        const v = (textEl && textEl.value || "").trim();
        if (!v) { U.toast("先写一句话"); return; }
        M.store.saveCard(v);
        U.toast("已存为字卡");
      });

      const send = root.querySelector('[data-act="send"]');
      if (send) send.addEventListener("click", () => {
        const v = (textEl && textEl.value || "").trim();
        if (!v) { U.toast("先写一句话"); return; }
        const mood = M.store.state.partner.mood;
        M.store.update((s) => {
          s.chat.messages.push({
            id: D.uid("m"), from: "me", text: v, time: Date.now(),
            emotion: "期待", intent: "邀约", mood,
            supplement: "自由组句", replyTo: null, recalled: false
          });
        });
        U.toast("已放进传讯");
        M.go("chat");
      });

      root.querySelectorAll("[data-use]").forEach((b) => {
        b.addEventListener("click", () => {
          const c = M.store.state.cards.saved.find((x) => x.id === b.dataset.use);
          if (!c || !textEl) return;
          textEl.value = c.text;
          M.store.state.sentence.text = c.text;
          M.store.save();
          U.toast("已放进预览");
        });
      });
    },

    leave() {}
  };

  M.pages = M.pages || {};
  M.pages.cards = cards;
  M.pages.sentence = sentence;
})();
