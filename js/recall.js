/* ============================================================
   Milk · 传讯 — 撤回中心
   ============================================================ */
(function () {
  "use strict";
  const M = window.Milk;
  const U = M.ui;

  const page = {
    render() {
      const st = M.store.state;
      const hist = st.recall.history;
      const wins = [30, 60, 120, 300];
      return '<div class="page">' +
        '<header class="page-head">' +
          '<button class="back-btn" data-go="apps" aria-label="返回">' + U.icon("back", 20) + "</button>" +
          '<div class="ph-title">撤回<span class="ph-sub">说错的话，可以收回来</span></div>' +
          '<span class="tag">' + hist.length + " 条记录</span>" +
        "</header>" +

        '<section class="glass" style="padding:18px;border-radius:var(--radius);margin-bottom:13px">' +
          '<div class="card-head"><h3>撤回规则</h3><span class="tag accent">仅自己</span></div>' +
          '<div class="card-note" style="margin-bottom:12px">只有自己发出的消息可以撤回；撤回后仍可在本页找回、恢复或重新编辑。</div>' +
          '<div class="chip-label">撤回时限</div>' +
          '<div class="wrap">' + wins.map((s) =>
            '<button class="chip ' + ((st.settings.recallWindow || 120) === s ? "on" : "") + '" data-win="' + s + '">' + (s < 60 ? s + " 秒" : (s / 60) + " 分钟") + "</button>"
          ).join("") + "</div>" +
          '<div class="row-between" style="margin-top:16px">' +
            '<div><div style="font-size:13px;font-weight:600">撤回后 TA 补发</div><div class="sr-sub">TA 可能会追问一句。</div></div>' +
            '<button class="toggle ' + (st.settings.recallRefill ? "on" : "") + '" data-refill></button>' +
          "</div>" +
        "</section>" +

        '<div class="section-head"><h2>撤回记录</h2><span class="muted" style="font-size:10.5px">点一下文字可查看</span></div>' +
        (hist.length ? hist.map((h) =>
          '<div class="recall-item" data-item="' + U.attr(h.id) + '">' +
            '<div class="rc-top">' + U.icon(h.source === "group" ? "users" : "chat", 12) +
              "<span>" + (h.source === "group" ? "群聊" : "传讯") + "</span><span>·</span><span>" +
              U.fmtDate(h.recalledAt) + "</span><span style=\"margin-left:auto\">" + (h.from === "me" ? "我" : "TA") + "</span></div>" +
            '<div class="rc-text blur" data-reveal>' + U.esc(h.text) + "</div>" +
            '<div class="rc-actions">' +
              '<button class="btn btn-soft btn-xs" data-restore="' + U.attr(h.id) + '">' + U.icon("undo", 12) + "恢复</button>" +
              '<button class="btn btn-soft btn-xs" data-reedit="' + U.attr(h.id) + '">' + U.icon("edit", 12) + "重新编辑</button>" +
              '<button class="btn btn-danger btn-xs" data-del="' + U.attr(h.id) + '">' + U.icon("trash", 12) + "删除</button>" +
            "</div>" +
          "</div>").join("")
          : U.empty("undo", "还没有撤回记录", "在传讯里长按自己刚发出的消息即可撤回")) +

        '<div class="notice" style="margin-top:14px">' + U.icon("lock", 14) +
          " 撤回记录也只保存在本机。恢复后会作为一条新消息重新出现在会话里。" +
        "</div>" +
      "</div>";
    },

    mount(root) {
      root.querySelectorAll("[data-win]").forEach((b) => {
        b.addEventListener("click", () => {
          M.store.setSettings({ recallWindow: Number(b.dataset.win) }, { render: false });
          root.querySelectorAll("[data-win]").forEach((x) => x.classList.toggle("on", x === b));
          U.toast("撤回时限已更新");
        });
      });
      const refill = root.querySelector("[data-refill]");
      if (refill) refill.addEventListener("click", () => {
        const on = !M.store.state.settings.recallRefill;
        M.store.setSettings({ recallRefill: on }, { render: false });
        refill.classList.toggle("on", on);
      });

      root.querySelectorAll("[data-reveal]").forEach((el) => {
        el.addEventListener("click", () => el.classList.toggle("blur"));
      });

      root.querySelectorAll("[data-restore]").forEach((b) => {
        b.addEventListener("click", () => {
          const item = M.store.state.recall.history.find((x) => x.id === b.dataset.restore);
          if (!item) return;
          if (item.source === "group") {
            M.store.update((s) => {
              s.group.messages.push({
                id: M.data.uid("g"), from: "me", text: item.text, time: Date.now(),
                emotion: item.emotion || null, mentions: [], recalled: false
              });
              s.recall.history = s.recall.history.filter((x) => x.id !== item.id);
            });
            U.toast("已恢复到群聊");
            M.go("group");
            return;
          }
          const msg = M.store.restoreRecall(item.id);
          if (msg) { U.toast("已恢复"); M.go("chat"); }
          else U.toast("这条消息已经不在会话里了");
        });
      });

      root.querySelectorAll("[data-reedit]").forEach((b) => {
        b.addEventListener("click", () => {
          const item = M.store.state.recall.history.find((x) => x.id === b.dataset.reedit);
          if (!item) return;
          if (item.source === "group") {
            M.pendingGroup = item.text;
            M.go("group");
          } else {
            M.pendingChat = item.text;
            M.go("chat");
          }
        });
      });

      root.querySelectorAll("[data-del]").forEach((b) => {
        b.addEventListener("click", () => {
          const item = M.store.state.recall.history.find((x) => x.id === b.dataset.del);
          if (!item) return;
          U.confirm({
            title: "删除这条撤回记录？", sub: "删除后无法找回。", yes: "删除", danger: true,
            onYes: () => { M.store.removeRecall(item.id); U.toast("已删除"); }
          });
        });
      });
    }
  };

  M.pages = M.pages || {};
  M.pages.recall = page;
})();
