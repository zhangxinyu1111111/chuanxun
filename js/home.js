/* ============================================================
   Milk · 传讯 — 主页 / 资料编辑
   ============================================================ */
(function () {
  "use strict";
  const M = window.Milk;
  const U = M.ui;
  const D = M.data;

  function quoteOfDay(st) {
    const idx = ((st.profile.quoteIndex || 0) + Math.floor(Date.now() / 86400000)) % D.QUOTES.length;
    return D.QUOTES[idx];
  }

  const home = {
    render() {
      const st = M.store.state;
      const p = st.profile;
      const ta = st.partner;
      const quote = quoteOfDay(st);
      const recent = st.chat.messages.slice(-3).reverse();
      const moodEmoji = D.MOOD_EMOJI[p.mood] || "☁️";
      const taEmoji = D.MOOD_EMOJI[ta.mood] || "💭";
      const msgCount = st.chat.messages.length;
      const cardCount = st.cards.saved.length;
      const syncCount = st.sync.records.length;
      const offline = !navigator.onLine;

      const quick = [
        { route: "ask", icon: "question", name: "问问他", sub: "把心事递过去" },
        { route: "music", icon: "music", name: "一起听", sub: "同一副耳机" },
        { route: "sync", icon: "wind", name: "同频", sub: "此刻的心跳" },
        { route: "cards", icon: "card", name: "拼字卡", sub: "一个字一个字" },
        { route: "sentence", icon: "text", name: "自由组句", sub: "把想说的拼好" },
        { route: "group", icon: "users", name: "群聊", sub: "大家都在" }
      ];

      const recentHTML = recent.length ? recent.map((m) => {
        const who = m.from === "me" ? p : ta;
        const name = m.from === "me" ? "我" : ta.name;
        const text = m.recalled ? "撤回了一条消息" : m.text;
        return '<div class="recent-item" data-go="chat">' +
          U.avatar(who, "sm") +
          '<div class="ri-main"><div class="ri-name">' + U.esc(name) +
          (m.emotion ? '<span class="tag">' + U.esc(m.emotion) + "</span>" : "") +
          '</div><div class="ri-text">' + U.esc(text) + '</div></div>' +
          '<span class="ri-time">' + U.fmtTime(m.time) + "</span></div>";
      }).join("") : U.empty("chat", "还没有传讯", "去和 TA 说第一句话吧");

      return '<div class="page home-page">' +
        '<header class="topbar">' +
          '<div class="brand"><span class="brand-dot"></span>Milk<span class="brand-sub">传讯</span></div>' +
          '<div class="top-actions">' +
            '<button class="icon-btn" data-act="theme" aria-label="切换主题">' + U.icon(document.documentElement.getAttribute("data-theme") === "dark" ? "sun" : "moon", 19) + "</button>" +
            '<button class="icon-btn" data-go="settings" aria-label="设置">' + U.icon("sliders", 19) + "</button>" +
          "</div>" +
        "</header>" +
        (offline ? '<div class="offline-banner">' + U.icon("wifiOff", 15) + "<span>当前处于离线状态，已缓存的内容仍可使用。</span></div>" : "") +

        '<section class="hero glass">' +
          (p.cover ? '<div class="hero-cover"><img src="' + U.attr(p.cover) + '" alt=""></div>' : "") +
          '<div class="hero-avatar-wrap">' +
            '<button data-act="edit" aria-label="编辑资料" style="border:0;background:none;padding:0">' + U.avatar(p, "xl") + "</button>" +
            '<button class="hero-avatar-btn" data-act="edit" aria-label="更换头像">' + U.icon("camera", 15) + "</button>" +
          "</div>" +
          '<h1>' + U.esc(p.name || "未命名") + "</h1>" +
          '<div class="signature">' + U.esc(p.signature || "写下你的个性签名…") + "</div>" +
          '<div class="idline">' + U.esc(p.id || "MILK") + " · " + U.esc(p.city || "在人间") + "</div>" +
          '<div class="wrap" style="justify-content:center;margin-top:10px">' +
            '<span class="chip accent">' + moodEmoji + " 心情 · " + U.esc(p.mood || "平静") + "</span>" +
            '<span class="chip soft"><span class="pulse-dot"></span>在线</span>' +
          "</div>" +
          '<div class="hero-actions">' +
            '<button class="btn btn-primary" data-act="edit">' + U.icon("edit", 16) + "编辑资料</button>" +
            '<button class="btn btn-ghost" data-act="share">' + U.icon("share", 16) + "分享主页</button>" +
          "</div>" +
          '<div class="hero-stats">' +
            '<div class="hero-stat"><b>' + msgCount + '</b><span>传讯</span></div>' +
            '<div class="hero-stat"><b>' + cardCount + '</b><span>字卡</span></div>' +
            '<div class="hero-stat"><b>' + syncCount + '</b><span>同频记录</span></div>' +
          "</div>" +
        "</section>" +

        '<section class="quote-card glass">' +
          '<div class="quote-mark">“</div>' +
          '<p id="quoteText">' + U.esc(quote) + "</p>" +
          '<div class="quote-foot"><span class="muted">今日情话 · ' + U.esc(p.name) + " × " + U.esc(ta.name) + "</span>" +
            '<button class="chip sm" data-act="quote">换一句 ' + U.icon("refresh", 12) + "</button></div>" +
        "</section>" +

        '<section class="ta-strip glass" data-go="chat">' +
          U.avatar(ta, "sm") +
          '<div class="ta-main"><div class="ta-name">' + U.esc(ta.name) + '<span class="tag accent">TA</span></div>' +
            '<div class="ta-status">' + (D.MOOD_EMOJI[ta.mood] || "💭") + " " + U.esc(ta.status || "在想你") + "</div></div>" +
          '<div class="ta-right">' + U.esc(ta.mood) + U.icon("chevronRight", 15) + "</div>" +
        "</section>" +

        '<div class="section-head"><h2>随便逛逛</h2><button class="link" data-go="apps">全部应用 ' + U.icon("chevronRight", 13) + "</button></div>" +
        '<div class="quick-grid">' + quick.map((q) =>
          '<button class="quick-card glass" data-go="' + q.route + '">' +
            '<span class="qc-ico">' + U.icon(q.icon, 19) + "</span>" +
            '<span><span class="qc-name">' + q.name + '</span><span class="qc-sub">' + q.sub + "</span></span>" +
          "</button>").join("") + "</div>" +

        '<div class="section-head"><h2>最近传讯</h2><button class="link" data-go="chat">打开 ' + U.icon("chevronRight", 13) + "</button></div>" +
        '<section class="recent-card glass">' + recentHTML + "</section>" +
      "</div>";
    },

    mount(root) {
      const st = M.store.state;
      const qbtn = root.querySelector('[data-act="quote"]');
      if (qbtn) qbtn.addEventListener("click", () => {
        U.haptic();
        M.store.update((s) => { s.profile.quoteIndex = ((s.profile.quoteIndex || 0) + 1); });
      });
      const share = root.querySelector('[data-act="share"]');
      if (share) share.addEventListener("click", () => {
        U.haptic();
        const p = st.profile;
        const text = p.name + " 的主页｜" + (p.signature || "") + "\n—— 来自 Milk 传讯";
        if (navigator.share) {
          navigator.share({ title: "Milk 传讯", text, url: location.href }).catch(() => {});
        } else {
          U.copy(text + "\n" + location.href);
        }
      });
      const theme = root.querySelector('[data-act="theme"]');
      if (theme) theme.addEventListener("click", () => M.toggleTheme());
    }
  };

  /* ---------------- profile editor ---------------- */
  let draft = null;

  function ensureDraft() {
    const st = M.store.state;
    if (!draft) {
      const want = (M.route && M.route.params && M.route.params.who) === "ta" ? "ta" : "me";
      draft = {
        who: want,
        me: Object.assign({}, st.profile),
        ta: Object.assign({}, st.partner)
      };
    }
    return draft;
  }

  const edit = {
    leave() { draft = null; },

    render() {
      const d = ensureDraft();
      const who = d.who;
      const p = d[who];
      const isMe = who === "me";
      const moodList = D.EMOTIONS.concat(D.MOODS.filter((m) => D.EMOTIONS.indexOf(m) < 0));
      const cover = p.cover;

      return '<div class="page">' +
        '<header class="page-head">' +
          '<button class="back-btn" data-go="home" aria-label="返回">' + U.icon("back", 20) + "</button>" +
          '<div class="ph-title">编辑资料<span class="ph-sub">头像、名字、个性签名，都由你决定</span></div>' +
          '<button class="btn btn-primary btn-sm" data-act="save">保存</button>' +
        "</header>" +

        '<div class="seg" style="margin-bottom:16px">' +
          '<button data-who="me" class="' + (isMe ? "on" : "") + '">我</button>' +
          '<button data-who="ta" class="' + (!isMe ? "on" : "") + '">' + U.esc(d.ta.name || "TA") + "</button>" +
        "</div>" +

        '<section class="glass" style="padding:18px;border-radius:26px;margin-bottom:13px">' +
          '<div class="avatar-editor">' +
            U.avatar(p, "lg", 'id="editAvatar"') +
            '<div class="ae-actions">' +
              '<button class="btn btn-soft btn-sm" data-act="pick-avatar">' + U.icon("camera", 15) + "更换头像</button>" +
              '<button class="btn btn-soft btn-sm" data-act="pick-cover">' + U.icon("image", 15) + (cover ? "更换封面" : "设置封面") + "</button>" +
              (p.avatar ? '<button class="btn btn-soft btn-xs" data-act="clear-avatar" style="color:var(--muted)">移除头像</button>' : "") +
            "</div>" +
          "</div>" +
        "</section>" +

        '<section class="form-card glass">' +
          '<div class="field"><label>名字</label><input class="input" id="f-name" maxlength="16" placeholder="怎么称呼你" value="' + U.attr(p.name) + '"></div>' +
          '<div class="field"><label>个性签名</label><textarea class="input" id="f-sign" maxlength="80" placeholder="写一句只属于你的话…">' + U.esc(p.signature) + "</textarea></div>" +
          '<div class="field"><label>当前心情</label>' +
            '<div class="wrap" id="moodWrap">' + moodList.map((m) =>
              '<button class="chip ' + (p.mood === m ? "on" : "") + '" data-mood="' + U.attr(m) + '">' + (D.MOOD_EMOJI[m] || "") + " " + U.esc(m) + "</button>"
            ).join("") + "</div>" +
          "</div>" +
          '<div class="field"><label>所在城市 / 状态</label><input class="input" id="f-city" maxlength="20" placeholder="在人间" value="' + U.attr(p.city || "") + '"></div>' +
          '<div class="field"><label>专属编号</label><input class="input" id="f-id" maxlength="20" placeholder="MILK-0000" value="' + U.attr(p.id || "") + '"></div>' +
          (cover ? '<button class="btn btn-soft btn-block btn-sm" data-act="clear-cover">移除封面</button>' : "") +
        "</section>" +

        '<div class="notice" style="margin-top:14px">' + U.icon("shield", 14) +
          " 所有资料只保存在这台设备的浏览器里。清理浏览器数据前，记得在设置里导出备份。" +
        "</div>" +
        '<div style="display:flex;gap:8px;margin-top:14px">' +
          '<button class="btn btn-soft grow" data-go="home">取消</button>' +
          '<button class="btn btn-primary grow" data-act="save">保存资料</button>' +
        "</div>" +
      "</div>";
    },

    mount(root) {
      const d = ensureDraft();

      const collect = () => {
        const p = d[d.who];
        const name = root.querySelector("#f-name");
        const sign = root.querySelector("#f-sign");
        const city = root.querySelector("#f-city");
        const id = root.querySelector("#f-id");
        if (name) p.name = name.value.trim();
        if (sign) p.signature = sign.value.trim();
        if (city) p.city = city.value.trim();
        if (id) p.id = id.value.trim();
        return p;
      };

      root.querySelectorAll("[data-who]").forEach((btn) => {
        btn.addEventListener("click", () => {
          collect();
          d.who = btn.dataset.who;
          U.haptic();
          M.rerender();
        });
      });

      root.querySelectorAll("[data-mood]").forEach((btn) => {
        btn.addEventListener("click", () => {
          collect();
          d[d.who].mood = btn.dataset.mood;
          root.querySelectorAll("[data-mood]").forEach((b) => b.classList.toggle("on", b === btn));
          U.haptic();
        });
      });

      const pickAvatar = root.querySelector('[data-act="pick-avatar"]');
      if (pickAvatar) pickAvatar.addEventListener("click", () => {
        U.pickImage((data) => {
          collect();
          d[d.who].avatar = data;
          const holder = root.querySelector("#editAvatar");
          if (holder) holder.outerHTML = U.avatar(d[d.who], "lg", 'id="editAvatar"');
        }, { max: 512, quality: .85 });
      });

      const clearAvatar = root.querySelector('[data-act="clear-avatar"]');
      if (clearAvatar) clearAvatar.addEventListener("click", () => {
        collect();
        d[d.who].avatar = null;
        M.rerender();
      });

      const pickCover = root.querySelector('[data-act="pick-cover"]');
      if (pickCover) pickCover.addEventListener("click", () => {
        U.pickImage((data) => {
          collect();
          d[d.who].cover = data;
          M.rerender();
        }, { cover: true, max: 960, quality: .82 });
      });

      const clearCover = root.querySelector('[data-act="clear-cover"]');
      if (clearCover) clearCover.addEventListener("click", () => {
        collect();
        d[d.who].cover = null;
        M.rerender();
      });

      const save = () => {
        collect();
        const p = d[d.who];
        if (!p.name) { U.toast("名字不能为空"); return; }
        M.store.saveProfile({
          name: p.name, signature: p.signature, mood: p.mood,
          city: p.city, id: p.id, avatar: p.avatar, cover: p.cover
        }, d.who);
        U.haptic(12);
        U.toast("资料已保存");
        draft = null;
        M.go("home");
      };
      root.querySelectorAll('[data-act="save"]').forEach((b) => b.addEventListener("click", save));
    }
  };

  M.pages = M.pages || {};
  M.pages.home = home;
  M.pages.edit = edit;
})();
