/* ============================================================
   Milk · 传讯 — 设置
   ============================================================ */
(function () {
  "use strict";
  const M = window.Milk;
  const U = M.ui;

  const ACCENTS = ["#6b76ff", "#ff7aa2", "#4fc3a8", "#f0a63c", "#9b7bff", "#4a9bff"];
  const isStandalone = () => window.matchMedia && window.matchMedia("(display-mode: standalone)").matches;

  const page = {
    render() {
      const st = M.store.state;
      const s = st.settings;
      const online = navigator.onLine;
      const controlled = !!(navigator.serviceWorker && navigator.serviceWorker.controller);
      const secure = window.isSecureContext;

      return '<div class="page">' +
        '<header class="page-head">' +
          '<div class="ph-title">设置<span class="ph-sub">把这座小屋调成你喜欢的样子</span></div>' +
          '<span class="status-line ' + (online ? "" : "off") + '"><span class="dot"></span>' + (online ? "在线" : "离线") + "</span>" +
        "</header>" +

        '<div class="card-title" style="margin:0 3px 9px">液态玻璃</div>' +
        '<section class="glass" style="padding:16px;border-radius:var(--radius);margin-bottom:13px">' +
          '<div class="row-between" style="margin-bottom:12px">' +
            '<div><div style="font-size:13.5px;font-weight:700">玻璃浓度</div><div class="sr-sub">越低越通透，越高越柔和</div></div>' +
            '<span class="tag accent" id="glassVal">' + s.glass + "%</span>" +
          "</div>" +
          '<input class="slider" type="range" min="0" max="100" value="' + s.glass + '" id="glassRange" style="--pct:' + s.glass + '%">' +
          '<div class="slider-meta"><span>通透</span><span>柔雾</span></div>' +
          '<div class="row-between" style="margin:16px 0 8px">' +
            '<div><div style="font-size:13.5px;font-weight:700">模糊强度</div><div class="sr-sub">背景越复杂，越需要一点模糊</div></div>' +
            '<span class="tag" id="blurVal">' + s.blur + "px</span>" +
          "</div>" +
          '<input class="slider" type="range" min="0" max="40" value="' + s.blur + '" id="blurRange" style="--pct:' + Math.round(s.blur / 40 * 100) + '%">' +
          '<div class="glass" style="margin-top:14px;padding:13px 15px;border-radius:16px">' +
            '<div style="font-size:12px;font-weight:700">液态玻璃预览</div>' +
            '<div class="faint" style="font-size:10.5px;margin-top:2px">光会从边缘流过去，像一层薄薄的玻璃。</div>' +
          "</div>" +
        "</section>" +

        '<div class="card-title" style="margin:0 3px 9px">外观</div>' +
        '<section class="glass" style="padding:4px 16px;border-radius:var(--radius);margin-bottom:13px">' +
          '<div class="set-row"><div class="sr-main"><div class="sr-title">主题</div><div class="sr-sub">浅色、深色，或跟随系统</div></div></div>' +
          '<div class="seg" style="margin:0 0 14px">' +
            ["light", "dark", "auto"].map((t) =>
              '<button data-theme="' + t + '" class="' + (s.theme === t ? "on" : "") + '">' + ({ light: "浅色", dark: "深色", auto: "跟随系统" })[t] + "</button>").join("") +
          "</div>" +
          '<div class="set-row" style="border-top:1px solid var(--line)"><div class="sr-main"><div class="sr-title">强调色</div><div class="sr-sub">按钮、链接与同频的光</div></div></div>' +
          '<div class="color-swatches" style="padding-bottom:15px">' + ACCENTS.map((c) =>
            '<button class="swatch ' + (s.accent.toLowerCase() === c ? "on" : "") + '" data-accent="' + c + '" style="background:linear-gradient(140deg,' + c + ',' + c + '99)" aria-label="强调色"></button>'
          ).join("") + "</div>" +
          '<div class="set-row" style="border-top:1px solid var(--line)"><div class="sr-main"><div class="sr-title">字体大小</div><div class="sr-sub">调大一点，看着更舒服</div></div></div>' +
          '<div class="seg" style="margin:0 0 14px">' +
            [{ v: 0.94, n: "小" }, { v: 1, n: "标准" }, { v: 1.07, n: "大" }].map((x) =>
              '<button data-font="' + x.v + '" class="' + (Number(s.fontScale) === x.v ? "on" : "") + '">' + x.n + "</button>").join("") +
          "</div>" +
          '<div class="set-row" style="border-top:1px solid var(--line)"><div class="sr-main"><div class="sr-title">减少动效</div><div class="sr-sub">关闭漂浮、弹跳和旋转</div></div>' +
            '<button class="toggle ' + (s.reduceMotion ? "on" : "") + '" data-toggle="reduceMotion"></button></div>' +
          '<div class="set-row"><div class="sr-main"><div class="sr-title">触感反馈</div><div class="sr-sub">点击时的轻微震动（若设备支持）</div></div>' +
            '<button class="toggle ' + (s.haptics ? "on" : "") + '" data-toggle="haptics"></button></div>' +
        "</section>" +

        '<div class="card-title" style="margin:0 3px 9px">网络与安装</div>' +
        '<section class="glass" style="padding:16px;border-radius:var(--radius);margin-bottom:13px">' +
          '<div class="row-between"><div class="row"><span class="set-ico">' + U.icon(online ? "wifi" : "wifiOff", 17) + "</span>" +
            '<div><div class="sr-title">' + (online ? "网络连接正常" : "当前离线") + "</div>" +
            '<div class="sr-sub">' + (controlled ? "离线缓存已启用" : (secure ? "正在等待缓存启用" : "离线缓存需要 HTTPS 环境")) + "</div></div></div>" +
            '<span class="tag ' + (controlled ? "accent" : "") + '">' + (isStandalone() ? "已安装" : "浏览器") + "</span></div>" +
          '<div class="divider"></div>' +
          '<div class="card-note" style="margin-bottom:10px">手机在 Wi-Fi 和蜂窝网络之间切换时，页面会优先使用本地缓存，不会因为断网或换网突然打不开。想在任何地方都能打开，请把站点部署到 HTTPS 并「添加到主屏幕」。</div>' +
          '<div class="row" style="gap:8px">' +
            '<button class="btn btn-soft grow btn-sm" data-act="install">' + U.icon("install", 15) + "安装到主屏</button>" +
            '<button class="btn btn-soft grow btn-sm" data-act="update">' + U.icon("refresh", 15) + "检查更新</button>" +
          "</div>" +
          '<div class="kv" style="margin-top:6px"><span class="k">当前地址</span><span class="v" style="max-width:60%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + U.esc(location.host || "本地文件") + "</span></div>" +
        "</section>" +

        '<div class="card-title" style="margin:0 3px 9px">数据</div>' +
        '<section class="glass" style="padding:4px 16px;border-radius:var(--radius);margin-bottom:13px">' +
          '<button class="set-row" data-act="export" style="width:100%;text-align:left">' +
            '<span class="set-ico">' + U.icon("download", 17) + '</span><span class="sr-main"><span class="sr-title">导出备份</span><span class="sr-sub">把资料、传讯、字卡打包成 JSON</span></span>' +
            '<span class="sr-right">' + U.icon("chevronRight", 15) + "</span></button>" +
          '<button class="set-row" data-act="import" style="width:100%;text-align:left">' +
            '<span class="set-ico">' + U.icon("upload", 17) + '</span><span class="sr-main"><span class="sr-title">导入备份</span><span class="sr-sub">从之前的 JSON 恢复这台设备</span></span>' +
            '<span class="sr-right">' + U.icon("chevronRight", 15) + "</span></button>" +
          '<button class="set-row" data-act="reset" style="width:100%;text-align:left">' +
            '<span class="set-ico" style="color:var(--danger)">' + U.icon("trash", 17) + '</span><span class="sr-main"><span class="sr-title" style="color:var(--danger)">清空所有数据</span><span class="sr-sub">恢复到最初的样子，无法撤销</span></span>' +
            '<span class="sr-right">' + U.icon("chevronRight", 15) + "</span></button>" +
        "</section>" +

        '<div class="card-title" style="margin:0 3px 9px">关于</div>' +
        '<section class="glass" style="padding:18px;border-radius:var(--radius)">' +
          '<div class="row" style="align-items:flex-start">' +
            '<img src="./assets/icon-64.png" width="44" height="44" alt="" style="border-radius:13px;box-shadow:0 8px 18px -10px rgba(30,40,90,.5)">' +
            '<div class="grow"><div style="font-size:15px;font-weight:800;letter-spacing:-.02em">Milk · 传讯</div>' +
            '<div class="faint" style="font-size:10.5px;margin-top:2px">v2.0 · Liquid Glass Edition</div></div>' +
          "</div>" +
          '<div class="divider"></div>' +
          '<div class="card-note">这是一座只属于你和 TA 的小屋。所有消息、字卡、心情都只保存在本机浏览器里，不会上传到任何服务器。内容由预置字卡与随机逻辑生成，仅供温柔消遣，不构成任何真实承诺。</div>' +
          '<div class="kv"><span class="k">数据存储</span><span class="v">本机 localStorage</span></div>' +
          '<div class="kv"><span class="k">音乐来源</span><span class="v">浏览器实时合成</span></div>' +
          '<div class="kv"><span class="k">外部请求</span><span class="v">无</span></div>' +
        "</section>" +

        '<div class="center faint" style="font-size:9.5px;letter-spacing:.22em;padding:26px 0 6px">MILK · MADE FOR TWO</div>' +
      "</div>";
    },

    mount(root) {
      const st = M.store.state;

      // theme
      root.querySelectorAll("[data-theme]").forEach((b) => {
        b.addEventListener("click", () => {
          M.setTheme(b.dataset.theme);
          U.haptic();
        });
      });

      // accent
      root.querySelectorAll("[data-accent]").forEach((b) => {
        b.addEventListener("click", () => {
          M.store.setSettings({ accent: b.dataset.accent });
          U.haptic();
        });
      });

      // font
      root.querySelectorAll("[data-font]").forEach((b) => {
        b.addEventListener("click", () => {
          M.store.setSettings({ fontScale: Number(b.dataset.font) });
          U.haptic();
        });
      });

      // toggles
      root.querySelectorAll("[data-toggle]").forEach((b) => {
        b.addEventListener("click", () => {
          const key = b.dataset.toggle;
          const on = !M.store.state.settings[key];
          M.store.setSettings({ [key]: on }, { render: false });
          b.classList.toggle("on", on);
          U.haptic();
        });
      });

      // glass sliders
      const glass = root.querySelector("#glassRange");
      if (glass) {
        glass.addEventListener("input", () => {
          const v = Number(glass.value);
          M.store.setSettings({ glass: v }, { render: false });
          glass.style.setProperty("--pct", v + "%");
          const label = root.querySelector("#glassVal");
          if (label) label.textContent = v + "%";
        });
      }
      const blur = root.querySelector("#blurRange");
      if (blur) {
        blur.addEventListener("input", () => {
          const v = Number(blur.value);
          M.store.setSettings({ blur: v }, { render: false });
          blur.style.setProperty("--pct", Math.round(v / 40 * 100) + "%");
          const label = root.querySelector("#blurVal");
          if (label) label.textContent = v + "px";
        });
      }

      // install
      const install = root.querySelector('[data-act="install"]');
      if (install) install.addEventListener("click", () => M.promptInstall());

      // update
      const update = root.querySelector('[data-act="update"]');
      if (update) update.addEventListener("click", async () => {
        U.toast("正在检查更新…");
        try {
          if ("serviceWorker" in navigator) {
            const reg = await navigator.serviceWorker.getRegistration();
            if (reg) await reg.update();
            U.toast("已检查更新");
          } else U.toast("当前环境不支持离线缓存");
        } catch (e) { U.toast("检查更新失败"); }
      });

      // export
      const exp = root.querySelector('[data-act="export"]');
      if (exp) exp.addEventListener("click", () => {
        const d = new Date();
        const name = "milk-backup-" + d.getFullYear() + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0") + ".json";
        U.download(name, M.store.exportJSON());
        U.toast("备份已导出");
      });

      // import
      const imp = root.querySelector('[data-act="import"]');
      if (imp) imp.addEventListener("click", () => {
        const input = document.createElement("input");
        input.type = "file";
        input.accept = "application/json,.json";
        input.onchange = () => {
          const f = input.files && input.files[0];
          if (!f) return;
          const reader = new FileReader();
          reader.onload = () => {
            try {
              M.store.importJSON(String(reader.result));
              U.toast("备份已恢复");
              M.go("home");
            } catch (e) { U.toast("备份文件无法识别"); }
          };
          reader.readAsText(f);
        };
        input.click();
      });

      // reset
      const reset = root.querySelector('[data-act="reset"]');
      if (reset) reset.addEventListener("click", () => {
        U.confirm({
          title: "清空所有数据？",
          sub: "资料、传讯、群聊、字卡、同频记录都会被删除，且无法恢复。建议先导出备份。",
          yes: "全部清空", danger: true,
          onYes: () => {
            M.store.reset();
            U.toast("已恢复到最初的样子");
            M.go("home");
          }
        });
      });
    }
  };

  M.pages = M.pages || {};
  M.pages.settings = page;
})();
