/* Milk · 传讯 — Service Worker
   目标：手机在 Wi-Fi / 蜂窝网络之间切换、或短暂断网时，站点仍能打开。
   策略：应用外壳与静态资源 cache-first，网络只做后台更新。
   本站没有任何外部请求，首屏所需文件全部在本地缓存。 */

const VERSION = "milk-v2.0.5";
const CACHE = "milk-shell-" + VERSION;

const ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./css/style.css",
  "./js/data.js",
  "./js/store.js",
  "./js/ui.js",
  "./js/audio.js",
  "./js/home.js",
  "./js/chat.js",
  "./js/group.js",
  "./js/ask.js",
  "./js/music.js",
  "./js/sync.js",
  "./js/recall.js",
  "./js/cards.js",
  "./js/settings.js",
  "./js/apps.js",
  "./js/app.js",
  "./assets/icon-32.png",
  "./assets/icon-64.png",
  "./assets/icon-180.png",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/icon-maskable-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      // 单个资源失败不影响整体安装
      Promise.all(ASSETS.map((url) =>
        cache.add(url).catch(() => fetch(url).then((r) => {
          if (r && r.ok) return cache.put(url, r);
        }).catch(() => null))
      ))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.indexOf("milk-shell-") === 0 && k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;

  // 页面导航：先给缓存，保证换网/断网也能立刻打开；后台顺手更新
  if (req.mode === "navigate") {
    event.respondWith(
      caches.match("./index.html").then((cached) => {
        const network = fetch(req).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put("./index.html", copy)).catch(() => {});
          }
          return res;
        }).catch(() => cached || caches.match("./"));
        return cached || network;
      })
    );
    return;
  }

  // 静态资源：cache-first，并后台更新
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) {
        fetch(req).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
          }
        }).catch(() => {});
        return cached;
      }
      return fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => caches.match("./index.html"));
    })
  );
});

// 允许页面通过 postMessage 主动清理旧缓存
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});
