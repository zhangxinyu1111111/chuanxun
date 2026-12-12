/* ============================================================
   Milk · 传讯 — 群聊（全员可 @）
   ============================================================ */
(function () {
  "use strict";
  const M = window.Milk;
  const U = M.ui;
  const D = M.data;

  let draft = { text: "" };
  let timers = [];

  function member(id) {
    return M.store.state.group.members.find((m) => m.id === id) || { name: "未知", color: ["#999", "#bbb"] };
  }

  function parseMentions(text) {
    const members = M.store.state.group.members;
    const ids = [];
    members.forEach((m) => {
      if (m.name && text.indexOf("@" + m.name) >= 0) ids.push(m.id);
    });
    if (text.indexOf("@所有人") >= 0) {
      members.forEach((m) => { if (m.id !== "me" && ids.indexOf(m.id) < 0) ids.push(m.id); });
    }
    return ids;
  }

  function renderMsg(m, st) {
    if (m.recalled) {
      const who = m.from === "me" ? "你" : member(m.from).name;
      return '<div class="recalled"><span>' + U.icon("undo", 12) + U.esc(who) + " 撤回了一条消息" +
        (m.from === "me" ? ' · <button data-reedit-g="' + m.id + '">重新编辑</button>' : "") + "</span></div>";
    }
    const isMe = m.from === "me";
    const person = isMe ? st.profile : member(m.from);
    const mm = member(m.from);
    return '<div class="msg g-msg ' + (isMe ? "me" : "") + '" data-gid="' + m.id + '">' +
      U.avatar(person) +
      '<div class="msg-body">' +
        '<div class="g-name">' + (isMe ? "我" : U.esc(mm.name)) +
          (mm.tag ? '<span class="tag">' + U.esc(mm.tag) + "</span>" : "") +
          (m.emotion ? '<span class="tag accent">' + U.esc(m.emotion) + "</span>" : "") + "</div>" +
        '<div class="bubble" data-gid="' + m.id + '">' + U.mentionHTML(m.text) + "</div>" +
        '<div class="msg-foot">' + U.fmtTime(m.time) + "</div>" +
      "</div>" +
      '<button class="msg-more" data-moreg="' + m.id + '" aria-label="消息操作">' + U.icon("more", 15) + "</button>" +
    "</div>";
  }

  const page = {
    render() {
      if (M.pendingGroup) { draft.text = M.pendingGroup; M.pendingGroup = null; }
      const st = M.store.state;
      const g = st.group;
      const members = g.members;
      let out = "";
      let lastDay = "";
      g.messages.forEach((m) => {
        const day = new Date(m.time).toDateString();
        if (day !== lastDay) { out += '<div class="date-sep"><span>' + U.dayLabel(m.time) + "</span></div>"; lastDay = day; }
        out += renderMsg(m, st);
      });
      if (g.typing) {
        const p = member(g.typing);
        out += '<div class="group-typing">' + U.avatar(p, "xs") + "<span>" + U.esc(p.name) + " 正在输入…</span></div>";
      }

      return '<div class="page group-page">' +
        '<header class="group-head">' +
          '<div class="avatar-stack">' + members.slice(0, 4).map((m) => U.avatar(m, "sm")).join("") + "</div>" +
          '<div class="ch-main" style="flex:1;min-width:0"><div class="ch-name" style="font-size:16px;font-weight:800;letter-spacing:-.02em">' + U.esc(g.name) +
            '<span class="tag">' + members.length + ' 人</span></div>' +
            '<div class="ch-sub"><span class="pulse-dot"></span>每个人都可以 @ 任何人</div></div>' +
          '<button class="icon-btn sm plain" data-act="group-settings" aria-label="群设置">' + U.icon("sliders", 19) + "</button>" +
        "</header>" +
        '<div class="member-bar">' +
          members.map((m) => '<button class="member-pill" data-at="' + U.attr(m.id) + '">' + U.avatar(m) + "<span>" + U.esc(m.name) + "</span></button>").join("") +
          '<button class="member-pill" data-at-all style="color:var(--accent)">' + U.icon("at", 12) + "<span>所有人</span></button>" +
        "</div>" +
        '<div class="chat-scroll" id="groupScroll">' + out +
          '<div class="date-sep" style="margin-bottom:4px"><span>群聊里，每个成员都能互相 @</span></div>' +
        "</div>" +
        '<div class="composer-dock">' +
          '<div class="composer glass">' +
            '<div class="composer-row">' +
              '<button class="round-btn" data-act="group-at" aria-label="提及成员">' + U.icon("at", 18) + "</button>" +
              '<textarea id="groupInput" rows="1" placeholder="说点什么，或 @ 一个成员…">' + U.esc(draft.text) + "</textarea>" +
              '<button class="send-btn" data-act="group-send" aria-label="发送">' + U.icon("send", 19) + "</button>" +
            "</div>" +
          "</div>" +
        "</div>" +
      "</div>";
    },

    mount(root) {
      const scroll = root.querySelector("#groupScroll");
      if (scroll) requestAnimationFrame(() => { scroll.scrollTop = scroll.scrollHeight; });

      const input = root.querySelector("#groupInput");
      const resize = () => {
        if (!input) return;
        input.style.height = "auto";
        input.style.height = Math.min(112, input.scrollHeight) + "px";
      };
      if (input) {
        resize();
        input.addEventListener("input", () => { draft.text = input.value; resize(); });
        input.addEventListener("keydown", (e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); }
        });
        setTimeout(() => { try { input.focus({ preventScroll: true }); } catch (e) {} }, 60);
      }

      const insertMention = (name) => {
        const el = root.querySelector("#groupInput");
        if (!el) return;
        const token = "@" + name + " ";
        const start = el.selectionStart == null ? el.value.length : el.selectionStart;
        const end = el.selectionEnd == null ? el.value.length : el.selectionEnd;
        el.value = el.value.slice(0, start) + token + el.value.slice(end);
        draft.text = el.value;
        el.focus();
        const pos = start + token.length;
        try { el.setSelectionRange(pos, pos); } catch (e) {}
      };

      root.querySelectorAll("[data-at]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const m = member(btn.dataset.at);
          insertMention(m.name);
          U.haptic();
        });
      });
      const all = root.querySelector("[data-at-all]");
      if (all) all.addEventListener("click", () => { insertMention("所有人"); U.haptic(); });

      const atBtn = root.querySelector('[data-act="group-at"]');
      if (atBtn) atBtn.addEventListener("click", () => {
        const st = M.store.state;
        const sh = U.sheet({
          title: "提及谁？",
          sub: "群里的每一位成员都可以被 @，也可以 @所有人。",
          body: '<div class="at-picker">' +
            st.group.members.map((m) => '<button class="at-person" data-pick="' + U.attr(m.id) + '">' + U.avatar(m, "sm") + "<span>" + U.esc(m.name) + "</span></button>").join("") +
            '<button class="at-person" data-pick-all><span class="avatar sm" style="--av-a:#ffcf6e;--av-b:#ff8e9e">' + U.icon("at", 15) + "</span><span>所有人</span></button>" +
          "</div>"
        });
        sh.querySelectorAll("[data-pick]").forEach((b) => b.addEventListener("click", () => {
          U.closeLayer();
          insertMention(member(b.dataset.pick).name);
        }));
        const pa = sh.querySelector("[data-pick-all]");
        if (pa) pa.addEventListener("click", () => { U.closeLayer(); insertMention("所有人"); });
      });

      const more = root.querySelector('[data-act="group-settings"]');
      if (more) more.addEventListener("click", openSettings);

      root.querySelectorAll("[data-moreg]").forEach((btn) => {
        btn.addEventListener("click", (e) => { e.stopPropagation(); openMessageActions(btn.dataset.moreg); });
      });
      root.querySelectorAll(".bubble[data-gid]").forEach((b) => {
        bindLongPress(b, () => openMessageActions(b.dataset.gid));
      });
      root.querySelectorAll("[data-reedit-g]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const m = M.store.state.group.messages.find((x) => x.id === btn.dataset.reeditG);
          if (!m) return;
          draft.text = m.text || "";
          M.go("group");
        });
      });

      const sendBtn = root.querySelector('[data-act="group-send"]');
      if (sendBtn) sendBtn.addEventListener("click", send);

      function send() {
        const el = root.querySelector("#groupInput");
        const text = (el ? el.value : draft.text).trim();
        if (!text) { U.toast("说点什么吧"); return; }
        const mentions = parseMentions(text);
        draft = { text: "" };
        let created;
        M.store.update((s) => {
          created = { id: D.uid("g"), from: "me", text, time: Date.now(), emotion: null, mentions, recalled: false };
          s.group.messages.push(created);
        });
        U.haptic(9);
        setTimeout(() => { const sc = document.getElementById("groupScroll"); if (sc) sc.scrollTop = sc.scrollHeight; }, 20);
        simulate(created, mentions);
      }
    },

    leave() {}
  };

  function simulate(mine, mentionIds) {
    const st = M.store.state;
    const members = st.group.members.filter((m) => m.id !== "me");
    let responders = mentionIds.filter((id) => id !== "me").map((id) => members.find((m) => m.id === id)).filter(Boolean);
    if (mentionIds.indexOf("me") >= 0 && !responders.length) responders = [];
    if (!responders.length) {
      const shuffled = members.slice().sort(() => Math.random() - 0.5);
      responders = shuffled.slice(0, Math.random() < 0.45 ? 2 : 1);
    }
    responders = responders.slice(0, 2);
    responders.forEach((m, i) => {
      const delay = 900 + i * 900 + U.rand(0, 700);
      const timer = setTimeout(() => {
        const s = M.store.state;
        s.group.typing = m.id;
        if (M.rerender) M.rerender();
        const t2 = setTimeout(() => {
          const s2 = M.store.state;
          s2.group.typing = null;
          let text = U.pick(D.GROUP_REPLIES).text;
          let mentions = [];
          const others = s2.group.members.filter((x) => x.id !== m.id);
          const roll = Math.random();
          if (roll < 0.42) {
            const target = U.pick(others);
            const base = U.pick(D.GROUP_MENTION_REPLIES);
            text = "@" + target.name + " " + base.text;
            mentions = [target.id];
          } else if (roll < 0.56) {
            text = "@" + (s2.profile.name || "你") + " " + text;
            mentions = ["me"];
          }
          s2.group.messages.push({
            id: D.uid("g"), from: m.id, text, time: Date.now(),
            emotion: U.pick(["开心", "平静", "期待", "温柔"]), mentions, recalled: false
          });
          M.store.update(() => {});
          const sc = document.getElementById("groupScroll");
          if (sc) sc.scrollTop = sc.scrollHeight;
        }, U.rand(700, 1500));
        timers.push(t2);
      }, delay);
      timers.push(timer);
    });
  }

  function canRecall(m) {
    return m && m.from === "me" && !m.recalled &&
      (Date.now() - m.time) <= (M.store.state.settings.recallWindow || 120) * 1000;
  }

  function openMessageActions(id) {
    const st = M.store.state;
    const m = st.group.messages.find((x) => x.id === id);
    if (!m) return;
    const actions = [];
    if (canRecall(m)) {
      actions.push({ label: "撤回这条消息", icon: "undo", onClick: () => {
        M.store.recallGroupMessage(id);
        U.toast("已撤回");
      }});
    }
    if (m.from !== "me") {
      actions.push({ label: "回复并 @" + member(m.from).name, icon: "at", onClick: () => {
        draft.text = (draft.text ? draft.text + " " : "") + "@" + member(m.from).name + " ";
        M.rerender();
      }});
    }
    actions.push({ label: "复制文字", icon: "copy", onClick: () => U.copy(m.text) });
    actions.push({ label: "删除", icon: "trash", danger: true, onClick: () => {
      U.confirm({ title: "删除这条群聊消息？", yes: "删除", danger: true, onYes: () => {
        M.store.update((s) => { s.group.messages = s.group.messages.filter((x) => x.id !== id); });
      }});
    }});
    U.actionsSheet({ title: m.from === "me" ? "我发送的消息" : member(m.from).name, sub: U.fmtDate(m.time), actions });
  }

  function openSettings() {
    const st = M.store.state;
    const sh = U.sheet({
      title: "群聊设置",
      sub: "群里的每个成员都可以 @ 任何人，包括你。",
      body:
        '<div class="sheet-sec"><div class="sheet-sec-title">群名称</div><input class="input" id="gName" maxlength="16" value="' + U.attr(st.group.name) + '"></div>' +
        '<div class="sheet-sec"><div class="sheet-sec-title">成员 · ' + st.group.members.length + '</div>' +
          st.group.members.map((m) => '<div class="row-between" style="padding:8px 0">' +
            '<div class="row">' + U.avatar(m, "sm") + '<div><div style="font-size:13px;font-weight:600">' + U.esc(m.name) + (m.tag ? ' <span class="tag">' + U.esc(m.tag) + "</span>" : "") + "</div>" +
            '<div class="faint" style="font-size:10px">' + (m.id === "me" ? "群主 · 你" : "可被 @ · 也可 @ 人") + "</div></div></div>" +
            (m.id === "me" ? "" : '<button class="icon-btn sm plain" data-manage="' + U.attr(m.id) + '">' + U.icon("more", 16) + "</button>") +
          "</div>").join("") +
        "</div>" +
        '<div class="divider"></div>' +
        '<div class="sheet-actions">' +
          '<button class="sheet-action" data-add-member><span class="sa-ico">' + U.icon("plus", 18) + '</span><span>添加新成员</span></button>' +
          '<button class="sheet-action" data-group-demo><span class="sa-ico">' + U.icon("at", 18) + '</span><span>让成员互相 @ 一下</span></button>' +
          '<button class="sheet-action" data-save-name><span class="sa-ico">' + U.icon("check", 18) + '</span><span>保存群名称</span></button>' +
        "</div>"
    });
    sh.querySelector("[data-save-name]").addEventListener("click", () => {
      const name = sh.querySelector("#gName").value.trim();
      if (!name) { U.toast("群名称不能为空"); return; }
      M.store.update((s) => { s.group.name = name; });
      U.toast("群名称已保存");
    });
    sh.querySelectorAll("[data-manage]").forEach((b) => b.addEventListener("click", () => manageMember(b.dataset.manage)));
    sh.querySelector("[data-add-member]").addEventListener("click", addMember);
    sh.querySelector("[data-group-demo]").addEventListener("click", () => {
      U.closeLayer();
      const st2 = M.store.state;
      const m = U.pick(st2.group.members.filter((x) => x.id !== "me"));
      if (!m) return;
      const target = U.pick(st2.group.members.filter((x) => x.id !== m.id));
      st2.group.typing = m.id;
      M.rerender();
      setTimeout(() => {
        const s2 = M.store.state;
        s2.group.typing = null;
        s2.group.messages.push({
          id: D.uid("g"), from: m.id, text: "@" + target.name + " " + U.pick(D.GROUP_REPLIES).text,
          time: Date.now(), emotion: "期待", mentions: [target.id], recalled: false
        });
        M.store.update(() => {});
        U.toast(m.name + " @ 了 " + target.name);
      }, 1100);
    });
  }

  function addMember() {
    const sh = U.sheet({
      title: "添加成员",
      sub: "新成员同样可以 @ 群里的任何人。",
      body: '<div class="field"><label>昵称</label><input class="input" id="newName" maxlength="12" placeholder="比如：晚晚" autofocus></div>' +
        '<div class="row" style="gap:12px"><button class="btn btn-soft grow" data-cancel>取消</button><button class="btn btn-primary grow" data-add>添加</button></div>'
    });
    const add = () => {
      const name = sh.querySelector("#newName").value.trim();
      if (!name) { U.toast("先起个名字"); return; }
      const pal = U.paletteFor(name);
      M.store.addGroupMember({ name, color: pal });
      U.closeLayer();
      U.toast("已加入群聊");
    };
    sh.querySelector("[data-add]").addEventListener("click", add);
    sh.querySelector("[data-cancel]").addEventListener("click", U.closeLayer);
    sh.querySelector("#newName").addEventListener("keydown", (e) => { if (e.key === "Enter") add(); });
    setTimeout(() => { const i = sh.querySelector("#newName"); if (i) i.focus(); }, 50);
  }

  function manageMember(id) {
    const m = member(id);
    const sh = U.sheet({
      title: "管理成员",
      sub: "修改昵称、头像，或移出群聊。",
      body: '<div class="avatar-editor"><span id="gmAvatar">' + U.avatar(m, "lg") + "</span>" +
        '<div class="ae-actions"><button class="btn btn-soft btn-sm" data-av>' + U.icon("camera", 15) + "换头像</button>" +
        '<button class="btn btn-danger btn-sm" data-remove>移出群聊</button></div></div>' +
        '<div class="field"><label>昵称</label><input class="input" id="gmName" maxlength="12" value="' + U.attr(m.name) + '"></div>' +
        '<button class="btn btn-primary btn-block" data-save>保存</button>'
    });
    sh.querySelector("[data-av]").addEventListener("click", () => {
      U.pickImage((data) => {
        M.store.updateGroupMember(id, { avatar: data });
        const holder = sh.querySelector("#gmAvatar");
        if (holder) holder.innerHTML = U.avatar(Object.assign({}, member(id), { avatar: data }), "lg");
      }, { max: 320, quality: .82 });
    });
    sh.querySelector("[data-save]").addEventListener("click", () => {
      const name = sh.querySelector("#gmName").value.trim();
      if (!name) { U.toast("昵称不能为空"); return; }
      M.store.updateGroupMember(id, { name });
      U.closeLayer();
      U.toast("已保存");
    });
    sh.querySelector("[data-remove]").addEventListener("click", () => {
      U.closeLayer();
      U.confirm({ title: "把 " + m.name + " 移出群聊？", yes: "移出", danger: true, onYes: () => {
        M.store.removeGroupMember(id);
        U.toast("已移出群聊");
      }});
    });
  }

  function bindLongPress(el, fn) {
    let timer = 0, moved = false, sx = 0, sy = 0;
    el.addEventListener("pointerdown", (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      moved = false; sx = e.clientX; sy = e.clientY;
      timer = setTimeout(() => { if (!moved) { U.haptic(12); fn(); } }, 520);
    });
    el.addEventListener("pointermove", (e) => {
      if (Math.abs(e.clientX - sx) > 8 || Math.abs(e.clientY - sy) > 8) { moved = true; clearTimeout(timer); }
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach((ev) => el.addEventListener(ev, () => clearTimeout(timer)));
  }

  M.pages = M.pages || {};
  M.pages.group = page;
})();
