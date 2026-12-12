/* ============================================================
   Milk · 传讯 — 一起听（Web Audio 实时合成）
   ============================================================ */
(function () {
  "use strict";
  const M = window.Milk;
  const U = M.ui;
  const D = M.data;

  let raf = 0;
  let progressTimer = 0;
  let bars = [];

  function trackAt(i) { return D.TRACKS[i] || D.TRACKS[0]; }

  const page = {
    render() {
      const st = M.store.state;
      const idx = st.music.current || 0;
      const t = trackAt(idx);
      const playing = M.audio.playing && M.audio.index === idx;
      const liked = st.music.likes.indexOf(t.id) >= 0;

      return '<div class="page">' +
        '<header class="page-head">' +
          '<button class="back-btn" data-go="apps" aria-label="返回">' + U.icon("back", 20) + "</button>" +
          '<div class="ph-title">一起听<span class="ph-sub">同一副耳机，同一段晚风</span></div>' +
          '<button class="icon-btn sm plain" data-act="ta-listen" aria-label="TA 是否一起听">' + U.icon("users", 18) + "</button>" +
        "</header>" +

        '<section class="music-player glass">' +
          '<div class="album ' + (playing ? "playing" : "") + '" id="album" style="--cover:' + t.cover + '">' +
            '<div class="vinyl"></div><span class="note-badge">' + U.icon("music", 11) + " MILK RADIO</span>" +
          "</div>" +
          '<div class="track-title" id="trackTitle">' + U.esc(t.title) + "</div>" +
          '<div class="track-artist">' + U.esc(t.artist) + " · " + t.bpm + " BPM</div>" +
          '<div class="player-bar" style="margin-top:16px">' +
            '<div class="pbar"><i id="pbar"></i></div>' +
            '<div class="player-times"><span id="pTime">00:00</span><span id="pLen">' + U.fmtClock((30 / t.bpm) * t.pattern.length) + "</span></div>" +
          "</div>" +
          '<div class="player-controls">' +
            '<button class="pc-btn" data-act="prev" aria-label="上一首">' + U.icon("prev", 20) + "</button>" +
            '<button class="pc-play" data-act="toggle" aria-label="播放/暂停" id="playBtn">' + U.icon(playing ? "pause" : "play", 26) + "</button>" +
            '<button class="pc-btn" data-act="next" aria-label="下一首">' + U.icon("next", 20) + "</button>" +
          "</div>" +
          '<div class="visualizer" id="viz">' + Array.from({ length: 18 }).map(() => "<span></span>").join("") + "</div>" +
          '<div class="playing-row">' + U.avatar(st.partner, "sm") +
            '<div class="pr-main"><div class="pr-t">' + (st.music.taListening ? U.esc(st.partner.name) + " 也在听" : U.esc(st.partner.name) + " 正在忙") + "</div>" +
            '<div class="pr-s">' + (st.music.taListening ? "「" + U.esc(t.title) + "」 · 和你在同一个频率" : "点右上角，邀请 TA 一起听") + "</div></div>" +
            '<button class="track-like ' + (liked ? "on" : "") + '" data-act="like" aria-label="喜欢">' + U.icon(liked ? "heartFilled" : "heart", 19) + "</button>" +
          "</div>" +
        "</section>" +

        '<div class="row" style="gap:10px;padding:14px 4px 2px">' + U.icon("volume", 17) +
          '<input class="slider" type="range" min="0" max="100" value="' + Math.round((st.music.volume || .7) * 100) + '" id="vol" style="--pct:' + Math.round((st.music.volume || .7) * 100) + '%">' +
          '<span class="faint" style="font-size:10px;width:28px;text-align:right">' + Math.round((st.music.volume || .7) * 100) + "%</span>" +
        "</div>" +

        '<div class="section-head"><h2>歌单</h2><span class="muted" style="font-size:10.5px">全部为实时合成 · 无需联网</span></div>' +
        '<div class="track-list glass">' +
          D.TRACKS.map((x, i) =>
            '<div class="track-item ' + (i === idx ? "on" : "") + '" data-track="' + i + '" role="button" tabindex="0">' +
              '<span class="track-index">' + (i === idx && playing ? U.icon("volume", 13) : String(i + 1).padStart(2, "0")) + "</span>" +
              '<span class="track-cover" style="--cover:' + x.cover + '"></span>' +
              '<span class="track-main"><span class="tt">' + U.esc(x.title) + '</span><span class="ts">' + U.esc(x.artist) + " · " + x.bpm + " BPM</span></span>" +
              '<button class="track-like ' + (st.music.likes.indexOf(x.id) >= 0 ? "on" : "") + '" data-like="' + i + '" aria-label="喜欢">' +
                U.icon(st.music.likes.indexOf(x.id) >= 0 ? "heartFilled" : "heart", 17) + "</button>" +
            "</div>").join("") +
        "</div>" +

        '<div class="notice" style="margin-top:14px">' + U.icon("info", 14) +
          " 这段旋律由你的浏览器实时合成，没有版权音乐、没有外部请求。断网、切蜂窝网络都不会打断正在播放的片段。" +
        "</div>" +
      "</div>";
    },

    mount(root) {
      const st = M.store.state;
      const idx = st.music.current || 0;
      bars = U.$$("#viz span", root);
      M.audio.setVolume(st.music.volume || .7);

      const syncStore = () => {
        M.store.state.music.current = M.audio.index;
        M.store.state.music.playing = M.audio.playing;
        M.store.save();
      };

      const play = (i) => {
        try {
          M.audio.play(i);
        } catch (e) { U.toast("当前浏览器不支持音频合成"); return; }
        st.music.current = i;
        syncStore();
        M.rerender();
      };

      const toggle = root.querySelector('[data-act="toggle"]');
      if (toggle) toggle.addEventListener("click", () => {
        U.haptic(8);
        if (M.audio.playing && M.audio.index === (M.store.state.music.current || 0)) {
          M.audio.pause();
        } else {
          play(M.store.state.music.current || 0);
          return;
        }
        refresh();
      });

      const prev = root.querySelector('[data-act="prev"]');
      if (prev) prev.addEventListener("click", () => {
        const n = ((M.store.state.music.current || 0) - 1 + D.TRACKS.length) % D.TRACKS.length;
        play(n);
      });
      const next = root.querySelector('[data-act="next"]');
      if (next) next.addEventListener("click", () => {
        const n = ((M.store.state.music.current || 0) + 1) % D.TRACKS.length;
        play(n);
      });

      root.querySelectorAll("[data-track]").forEach((el) => {
        el.addEventListener("click", (e) => {
          if (e.target.closest("[data-like]")) return;
          play(Number(el.dataset.track));
        });
        el.addEventListener("keydown", (e) => { if (e.key === "Enter") play(Number(el.dataset.track)); });
      });

      root.querySelectorAll("[data-like]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const t = D.TRACKS[Number(btn.dataset.like)];
          U.haptic(6);
          const on = M.store.state.music.likes.indexOf(t.id) < 0;
          M.store.state.music.likes = on
            ? M.store.state.music.likes.concat(t.id)
            : M.store.state.music.likes.filter((x) => x !== t.id);
          M.store.save();
          btn.classList.toggle("on", on);
          btn.innerHTML = U.icon(on ? "heartFilled" : "heart", 17);
          const topLike = root.querySelector('[data-act="like"]');
          if (topLike && Number(btn.dataset.like) === idx) {
            topLike.classList.toggle("on", on);
            topLike.innerHTML = U.icon(on ? "heartFilled" : "heart", 19);
          }
        });
      });

      const like = root.querySelector('[data-act="like"]');
      if (like) like.addEventListener("click", () => {
        const t = trackAt(M.store.state.music.current || 0);
        const on = M.store.state.music.likes.indexOf(t.id) < 0;
        M.store.state.music.likes = on
          ? M.store.state.music.likes.concat(t.id)
          : M.store.state.music.likes.filter((x) => x !== t.id);
        M.store.save();
        like.classList.toggle("on", on);
        like.innerHTML = U.icon(on ? "heartFilled" : "heart", 19);
        U.haptic(6);
      });

      const taListen = root.querySelector('[data-act="ta-listen"]');
      if (taListen) taListen.addEventListener("click", () => {
        M.store.update((s) => { s.music.taListening = !s.music.taListening; });
        U.toast(M.store.state.music.taListening ? "已邀请 " + st.partner.name + " 一起听" : "已关闭一起听");
      });

      const vol = root.querySelector("#vol");
      if (vol) vol.addEventListener("input", () => {
        const v = Number(vol.value) / 100;
        M.audio.setVolume(v);
        M.store.state.music.volume = v;
        M.store.save();
        vol.style.setProperty("--pct", vol.value + "%");
        const label = vol.parentElement.querySelector("span");
        if (label) label.textContent = vol.value + "%";
      });

      function refresh() {
        const playing = M.audio.playing && M.audio.index === (M.store.state.music.current || 0);
        const album = root.querySelector("#album");
        if (album) album.classList.toggle("playing", playing);
        const btn = root.querySelector("#playBtn");
        if (btn) btn.innerHTML = U.icon(playing ? "pause" : "play", 26);
        const pTime = root.querySelector("#pTime");
        const pbar = root.querySelector("#pbar");
        const len = M.audio.playing ? M.audio.loopLength() : (30 / trackAt(M.store.state.music.current).bpm) * trackAt(M.store.state.music.current).pattern.length;
        const pos = M.audio.playing ? M.audio.position() : 0;
        if (pTime) pTime.textContent = U.fmtClock(pos);
        if (pbar) pbar.style.width = Math.min(100, (pos / (len || 1)) * 100) + "%";
        const lenEl = root.querySelector("#pLen");
        if (lenEl) lenEl.textContent = U.fmtClock(len);
      }

      function animate() {
        if (!document.body.contains(root)) return;
        const playing = M.audio.playing && M.audio.index === (M.store.state.music.current || 0);
        const spec = playing ? M.audio.getSpectrum() : null;
        bars.forEach((b, i) => {
          let h;
          if (spec) h = 12 + (spec[(i + 2) % spec.length] / 255) * 88;
          else h = 16 + Math.abs(Math.sin(Date.now() / 700 + i * 0.6)) * 14;
          b.style.height = Math.max(10, Math.min(100, h)) + "%";
          b.style.opacity = playing ? "0.9" : "0.35";
        });
        raf = requestAnimationFrame(animate);
      }

      refresh();
      animate();
      progressTimer = setInterval(refresh, 400);
    },

    leave() {
      cancelAnimationFrame(raf);
      clearInterval(progressTimer);
    }
  };

  M.pages = M.pages || {};
  M.pages.music = page;
})();
