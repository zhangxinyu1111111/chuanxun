/* ============================================================
   Milk · 传讯 — 启动 / 路由 / 全局
   ============================================================ */
(function () {
  "use strict";
  const M = window.Milk;
  const U = M.ui;
  const S = M.store;

  const TABS = ["home", "chat", "group", "apps", "settings"];
  const TITLES = {
    home: "Milk · 传讯", chat: "传讯 · Milk", group: "群聊 · Milk", apps: "应用 · Milk",
    settings: "设置 · Milk", edit: "编辑资料 · Milk", ask: "问问他 · Milk", music: "一起听 · Milk",
    sync: "同频 · Milk", recall: "撤回 · Milk", cards: "拼字卡 · Milk", sentence: "自由组句 · Milk"
  };

  let currentRoute = null;
  let currentPage = null;
  let deferredPrompt = null;

  function parseHash() {
    let raw = location.hash || "";
    raw = raw.replace(/^#\/?/, "");
    if (!raw) return { name: "home", params: {} };
    const qi = raw.indexOf("?");
    const name = (qi >= 0 ? raw.slice(0, qi) : raw) || "home";
    const params = {};
    if (qi >= 0) {
      new URLSearchParams(raw.slice(qi + 1)).forEach((v, k) => { params[k] = v; });
    }
    return { name, params };
  }

  function routeURL(name, params) {
    let h = "#/" + name;
    if (params && Object.keys(params).length) h += "?" + new URLSearchParams(params).toString();
    return h;
  }

  function render(opts) {
    opts = opts || {};
    const route = parseHash();
    const name = M.pages[route.name] ? route.name : "home";
    const page = M.pages[name];
    const view = document.getElementById("view");
    const phone = document.getElementById("phone");
    if (!view || !page) return;

    const routeChanged = currentRoute !== name + JSON.stringify(route.params);
    if (routeChanged && currentPage && currentPage.leave) {
      try { currentPage.leave(); } catch (e) {}
    }
    const prevScroll = view.scrollTop;
    M.route = { name, params: route.params };
    currentRoute = name + JSON.stringify(route.params);
    currentPage = page;

    const isTab = TABS.indexOf(name) >= 0;
    phone.classList.toggle("subpage", !isTab);
    view.classList.toggle("chat-mode", name === "chat" || name === "group");
    document.body.classList.toggle("chat-route", name === "chat" || name === "group");

    if (name === "chat") {
      S.markChatSeen();
    }

    try {
      view.innerHTML = page.render();
      page.mount(view);
    } catch (err) {
      console.error(err);
      view.innerHTML = '<div class="page"><div class="empty"><div class="e-ico">' + U.icon("info", 24) +
        '</div><div class="e-title">页面开小差了</div><div class="e-sub">' + U.esc(err.message || String(err)) +
        "</div></div></div>";
    }

    if (routeChanged) {
      view.scrollTop = 0;
      document.title = TITLES[name] || "Milk · 传讯";
    } else {
      view.scrollTop = prevScroll;
    }

    U.$$(".tab").forEach((t) => t.classList.toggle("on", t.dataset.tab === name));
    updateBadge();
  }

  function updateBadge() {
    const badge = document.getElementById("chatBadge");
    if (!badge) return;
    const st = S.state;
    const n = st.chat.messages.filter((m) => m.from === "ta" && !m.recalled && m.time > (st.ui.lastSeenChat || 0)).length;
    if (n > 0 && M.route.name !== "chat") {
      badge.hidden = false;
      badge.textContent = n > 9 ? "9+" : String(n);
    } else {
      badge.hidden = true;
    }
  }

  M.go = (name, params) => {
    U.closeLayer();
    const target = routeURL(name, params);
    if (location.hash === target) { render(); return; }
    location.hash = target;
  };

  M.render = render;
  M.rerender = () => render();

  M.setTheme = (theme) => {
    S.setSettings({ theme });
    M.render();
  };
  M.toggleTheme = () => {
    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    M.setTheme(dark ? "light" : "dark");
  };

  M.promptInstall = async () => {
    if (deferredPrompt) {
      try {
        deferredPrompt.prompt();
        await deferredPrompt.userChoice;
      } catch (e) {}
      deferredPrompt = null;
      return;
    }
    const ua = navigator.userAgent || "";
    const ios = /iPhone|iPad|iPod/i.test(ua);
    const body = '<div class="card-note" style="line-height:1.9">' +
      (ios
        ? "在 Safari 里点底部的「分享」按钮，选择「添加到主屏幕」，之后从桌面图标打开即可。"
        : "在 Chrome / Edge 的右上角菜单里选择「安装应用」或「添加到主屏幕」。") +
      "</div>" +
      '<div class="notice" style="margin-top:12px">' + U.icon("wifi", 14) +
        " 安装后，页面资源会被缓存。手机在 Wi-Fi 与蜂窝网络间切换、甚至短暂断网，也不会突然打不开。" +
      "</div>" +
      '<div class="notice" style="margin-top:8px">' + U.icon("info", 14) +
        " 如果是从本地文件打开的，需要先把整个文件夹部署到 HTTPS 网站（GitHub Pages / Cloudflare Pages 等），安装与离线缓存才会生效。" +
      "</div>";
    U.sheet({ title: "把 Milk 放到主屏幕", sub: "像 App 一样打开，网络切换也不怕。", body });
  };

  function boot() {
    S.init();
    U.navIconInit();
    tickClock();
    setInterval(tickClock, 20000);

    M.route = parseHash();
    if (!location.hash) {
      try { history.replaceState(null, "", "#/home"); } catch (e) { location.hash = "#/home"; }
    }

    // global navigation
    document.addEventListener("click", (e) => {
      const go = e.target.closest("[data-go]");
      if (go) {
        e.preventDefault();
        U.haptic(6);
        M.go(go.dataset.go);
      }
    });

    U.$$(".tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        U.haptic(6);
        M.go(tab.dataset.tab);
      });
    });

    window.addEventListener("hashchange", () => render());

    window.addEventListener("online", () => {
      U.toast("网络已恢复");
      if (M.route && (M.route.name === "settings" || M.route.name === "home")) render();
    });
    window.addEventListener("offline", () => {
      U.toast("已切换到离线模式，本地内容仍可使用");
    });

    // install prompt
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredPrompt = e;
    });
    window.addEventListener("appinstalled", () => {
      deferredPrompt = null;
      U.toast("已安装到主屏幕");
    });

    // service worker
    if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js", { scope: "./" })
          .then((reg) => { reg.update().catch(() => {}); })
          .catch(() => {});
      });
      let refreshed = false;
      const hadController = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (refreshed) return;
        refreshed = true;
        // 第一次安装不刷新；版本更新时自动重载，让新样式立即生效
        if (!hadController) return;
        const el = document.activeElement;
        if (el && (el.tagName === "TEXTAREA" || el.tagName === "INPUT")) {
          U.toast("新版本已就绪，重新打开后生效");
          return;
        }
        location.reload();
      });
    }

    render();

    // keep viewport height correct on mobile keyboards
    if (window.visualViewport) {
      const vv = window.visualViewport;
      const applyH = () => {
        document.documentElement.style.setProperty("--vvh", vv.height + "px");
      };
      vv.addEventListener("resize", applyH);
      applyH();
    }
  }

  function tickClock() {
    const d = new Date();
    const el = document.getElementById("statusTime");
    if (el) el.textContent = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
