/* ============================================================
   Milk · 传讯 — 同频
   ============================================================ */
(function () {
  "use strict";
  const M = window.Milk;
  const U = M.ui;
  const D = M.data;

  let myMood = "平静";
  let result = null;
  let animTimer = 0;

  function moodByName(n) { return D.SYNC_MOODS.find((m) => m.name === n) || D.SYNC_MOODS[1]; }

  function lineFor(score) {
    return (D.SYNC_LINES.find((l) => score >= l.min) || D.SYNC_LINES[D.SYNC_LINES.length - 1]).text;
  }

  function measure() {
    const me = myMood;
    const base = D.SYNC_MOODS.findIndex((m) => m.name === me);
    const near = D.SYNC_MOODS.filter((m) => Math.abs(D.SYNC_MOODS.indexOf(m) - base) <= 2);
    const ta = U.pick(near.length ? near : D.SYNC_MOODS).name;
    const d = Math.abs(D.SYNC_MOODS.findIndex((m) => m.name === me) - D.SYNC_MOODS.findIndex((m) => m.name === ta));
    let score = Math.round(U.clamp(96 - d * 13 + U.rand(-5, 6), 34, 99));
    if (me === ta) score = Math.round(U.clamp(score + 8, 70, 99));
    const rec = { me, ta, score, line: lineFor(score) };
    result = rec;
    M.store.addSync(me, ta, score, rec.line);
    U.haptic(16);
  }

  const page = {
    render() {
      const st = M.store.state;
      if (!result && st.sync.records[0]) {
        const r = st.sync.records[0];
        result = { me: r.me, ta: r.ta, score: r.score, line: r.note };
      }
      const last = result || (st.sync.records[0] ? {
        me: st.sync.records[0].me, ta: st.sync.records[0].ta,
        score: st.sync.records[0].score, line: st.sync.records[0].note
      } : null);
      const score = last ? last.score : 0;
      const taMood = last ? moodByName(last.ta) : null;
      const meMood = moodByName(myMood);
      const offset = 452 - (452 * score / 100);

      return '<div class="page">' +
        '<header class="page-head">' +
          '<button class="back-btn" data-go="apps" aria-label="返回">' + U.icon("back", 20) + "</button>" +
          '<div class="ph-title">同频<span class="ph-sub">我们此刻，在不在一个频率上</span></div>' +
          U.avatar(st.partner, "sm") +
        "</header>" +

        '<section class="sync-card glass">' +
          '<div class="card-title" style="margin-bottom:2px">此刻同频度</div>' +
          '<div class="sync-ring">' +
            '<svg viewBox="0 0 160 160" aria-hidden="true"><defs><linearGradient id="syncGrad" x1="0" y1="0" x2="1" y2="1">' +
              '<stop offset="0%" stop-color="var(--accent)"/><stop offset="100%" stop-color="#ff9ccb"/></linearGradient></defs>' +
              '<circle class="ring-track" cx="80" cy="80" r="72"/>' +
              '<circle class="ring-val" id="ringVal" cx="80" cy="80" r="72" style="stroke-dashoffset:' + (last ? 452 : 452) + '"/>' +
            "</svg>" +
            '<div class="ring-inner"><div class="ring-num" id="ringNum">' + (last ? score : "—") + (last ? "<small>%</small>" : "") + "</div>" +
            '<div class="ring-label">SYNC</div></div>' +
          "</div>" +
          '<div class="sync-pair">' +
            '<div class="sync-person">' + U.avatar(st.profile, "sm") + '<span class="sp-name">我</span><span class="sp-mood">' + meMood.emoji + " " + U.esc(myMood) + "</span></div>" +
            '<span class="sync-heart">' + U.icon("heartFilled", 22) + "</span>" +
            '<div class="sync-person">' + U.avatar(st.partner, "sm") + '<span class="sp-name">' + U.esc(st.partner.name) + '</span><span class="sp-mood" id="taMoodLabel">' + (taMood ? taMood.emoji + " " + U.esc(taMood.name) : "· · ·") + "</span></div>" +
          "</div>" +
          '<div class="sync-result" id="syncResult">' + (last ? U.esc(last.line) : "选一个你现在的心情，然后看看 TA 此刻在哪里。") + "</div>" +
          '<div class="wrap" style="justify-content:center;margin:14px 0 4px" id="moodPick">' +
            D.SYNC_MOODS.map((m) => '<button class="chip ' + (m.name === myMood ? "on" : "") + '" data-mood="' + U.attr(m.name) + '">' + m.emoji + " " + m.name + "</button>").join("") +
          "</div>" +
          '<button class="btn btn-primary btn-block" data-act="measure" style="margin-top:12px">' + U.icon("wind", 17) + (result ? "再测一次" : "测一测此刻同频") + "</button>" +
          '<div class="sync-note">同频度只是一种温柔的巧合，不代表关系的好坏。</div>' +
        "</section>" +

        '<div class="section-head"><h2>同频记录</h2><span class="muted" style="font-size:10.5px">' + st.sync.records.length + " 次</span></div>" +
        (st.sync.records.length ? '<section class="sync-records glass">' +
          st.sync.records.slice(0, 8).map((r) =>
            '<button class="sync-record" data-rec="' + U.attr(r.id) + '" style="width:100%;background:none;text-align:left">' +
              '<span class="sr-date">' + U.esc(r.date) + "</span>" +
              '<span class="sr-bar"><i style="width:' + r.score + '%"></i></span>' +
              '<span class="sr-score">' + r.score + "%</span>" +
            "</button>").join("") + "</section>"
          : U.empty("wind", "还没有记录", "测一次，留下今天的频率")) +

        '<div class="notice" style="margin-top:14px">' + U.icon("info", 14) +
          " 记录只保存在本机。每一次同频都是随机生成的小甜点，不必当真。" +
        "</div>" +
      "</div>";
    },

    mount(root) {
      const st = M.store.state;
      root.querySelectorAll("[data-mood]").forEach((b) => {
        b.addEventListener("click", () => {
          myMood = b.dataset.mood;
          root.querySelectorAll("[data-mood]").forEach((x) => x.classList.toggle("on", x === b));
          const label = root.querySelector("#taMoodLabel");
          if (label) label.textContent = "· · ·";
          U.haptic();
        });
      });

      const btn = root.querySelector('[data-act="measure"]');
      if (btn) btn.addEventListener("click", measure);

      root.querySelectorAll("[data-rec]").forEach((b) => {
        b.addEventListener("click", () => {
          const r = st.sync.records.find((x) => x.id === b.dataset.rec);
          if (!r) return;
          result = { me: r.me, ta: r.ta, score: r.score, line: r.note };
          M.rerender();
        });
      });

      const ring = root.querySelector("#ringVal");
      const num = root.querySelector("#ringNum");
      const taLabel = root.querySelector("#taMoodLabel");
      const res = root.querySelector("#syncResult");
      if (result && ring && num) {
        const target = result.score;
        ring.style.strokeDashoffset = "452";
        let start = null;
        clearInterval(animTimer);
        animTimer = setInterval(() => {
          if (!document.body.contains(root)) { clearInterval(animTimer); return; }
          if (start === null) start = Date.now();
          const t = Math.min(1, (Date.now() - start) / 1100);
          const eased = 1 - Math.pow(1 - t, 3);
          const val = Math.round(target * eased);
          num.innerHTML = val + "<small>%</small>";
          ring.style.strokeDashoffset = String(452 - (452 * val / 100));
          if (t >= 1) clearInterval(animTimer);
        }, 24);
        const tm = moodByName(result.ta);
        if (taLabel) taLabel.textContent = tm.emoji + " " + tm.name;
        if (res) res.textContent = result.line;
      }
    },

    leave() { clearInterval(animTimer); }
  };

  M.pages = M.pages || {};
  M.pages.sync = page;
})();
