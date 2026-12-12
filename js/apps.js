/* ============================================================
   Milk · 传讯 — 应用总览
   ============================================================ */
(function () {
  "use strict";
  const M = window.Milk;
  const U = M.ui;

  const page = {
    render() {
      const st = M.store.state;
      const groups = [
        {
          name: "陪伴",
          items: [
            { route: "ask", icon: "question", name: "问问他", desc: "把问题递过去，听 TA 认真回答。", badge: st.ask.history.length + " 次" },
            { route: "music", icon: "music", name: "一起听", desc: "实时合成的晚风歌单，选一首一起听。", badge: "5 首" },
            { route: "sync", icon: "wind", name: "同频", desc: "测一测此刻你们在不在一个频率。", badge: st.sync.records.length + " 条" }
          ]
        },
        {
          name: "表达",
          items: [
            { route: "cards", icon: "card", name: "拼字卡", desc: "一个字一个字，把想说的拼完整。", badge: st.cards.saved.length + " 张" },
            { route: "sentence", icon: "text", name: "自由组句", desc: "称呼、时间、动作、语气，自由组合。", badge: "自由" },
            { route: "recall", icon: "undo", name: "撤回", desc: "说错的话收回来，还能重新编辑。", badge: st.recall.history.length + " 条" }
          ]
        },
        {
          name: "连接",
          items: [
            { route: "chat", icon: "chat", name: "传讯", desc: "单聊、补充、情绪、意图与 TA 的心情。", badge: st.chat.messages.length + " 条" },
            { route: "group", icon: "users", name: "群聊", desc: "群里的每个人都能 @ 任何人。", badge: st.group.members.length + " 人" },
            { route: "home", icon: "home", name: "个人主页", desc: "头像、名字、签名与今天的情话。", badge: "主页" }
          ]
        }
      ];

      return '<div class="page">' +
        '<header class="page-head">' +
          '<div class="ph-title">应用<span class="ph-sub">每一个功能，都有自己的房间</span></div>' +
          '<span class="tag accent">' + (navigator.onLine ? "在线" : "离线可用") + "</span>" +
        "</header>" +

        '<section class="apps-hero glass">' +
          '<h2>所有功能</h2>' +
          '<p>不堆在一起，也不藏在二级菜单里。想用哪一个，就直接推门进去。</p>' +
          '<div class="ah-badges"><span class="chip sm">液态玻璃</span><span class="chip sm">离线缓存</span><span class="chip sm">本机存储</span><span class="chip sm">无外部请求</span></div>' +
        "</section>" +

        groups.map((g) =>
          '<div class="apps-section"><h3>' + g.name + '</h3><div class="apps-grid">' +
            g.items.map((it) =>
              '<button class="app-tile glass" data-go="' + it.route + '"><span class="ai">' + U.icon(it.icon, 21) + "</span>" +
                '<span><span class="an">' + it.name + '</span><span class="ad">' + it.desc + '</span></span>' +
                '<span class="tag" style="position:absolute;top:12px;right:12px">' + it.badge + "</span>" +
              "</button>").join("") +
          "</div></div>").join("") +

        '<div class="notice" style="margin-top:4px">' + U.icon("glass", 14) +
          " 所有页面的玻璃浓度、模糊与主题，都可以在「设置」里实时调整。" +
        "</div>" +
      "</div>";
    },

    mount() {}
  };

  M.pages = M.pages || {};
  M.pages.apps = page;
})();
