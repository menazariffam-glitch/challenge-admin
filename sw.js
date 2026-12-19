/* Challenge Admin service worker.
   Lives in /challenge/admin/ and is registered with scope "./" (= /challenge/admin/),
   so it only ever controls this folder. It does not touch /challenge/sw.js,
   Challenge.html, or anything outside its own scope. */
var CACHE = "challenge-admin-v1";
var SHELL = [
  "./index.html",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  "./apple-touch-icon.png"
];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return Promise.all(SHELL.map(function (u) {
        return c.add(new Request(u, { cache: "reload" })).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k.indexOf("challenge-admin-") === 0 && k !== CACHE) return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var r = e.request;
  if (r.method !== "GET") return;
  var u;
  try { u = new URL(r.url); } catch (err) { return; }
  if (u.origin !== self.location.origin) return;

  var scopePath = new URL(self.registration.scope).pathname;
  if (u.pathname.indexOf(scopePath) !== 0) return;

  if (r.mode === "navigate") {
    e.respondWith(
      fetch(new Request(r, { cache: "reload" })).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put("./index.html", copy); });
        }
        return res;
      }).catch(function () {
        return caches.match("./index.html").then(function (hit) {
          if (hit) return hit;
          return new Response(
            "<!DOCTYPE html><meta charset=utf-8><title>Offline</title>" +
            "<body style=\"background:#05070A;color:#EEF2F6;font:600 15px system-ui;padding:24px;text-align:center\">" +
            "\u0645\u0641\u064a\u0634 \u0646\u062a \u062f\u0644\u0648\u0642\u062a\u064a\u060c \u062c\u0631\u0651\u0628 \u062a\u0627\u0646\u064a</body>",
            { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } }
          );
        });
      })
    );
    return;
  }

  e.respondWith(
    caches.match(r, { ignoreSearch: true }).then(function (hit) {
      var net = fetch(r).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(r, copy); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    })
  );
});
