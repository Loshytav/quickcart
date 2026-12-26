// QuickCart visit counter. Uses a random number per browser: no names, no IP addresses.
(function () {
  if (location.hostname !== "quickcartzw.store" || navigator.webdriver) return;
  function rnd() { return (Math.random().toString(36).slice(2) + Date.now().toString(36)).slice(0, 24); }
  function store(area, key, make) {
    try { var v = area.getItem(key); if (!v) { v = make(); area.setItem(key, v); } return v; } catch (e) { return make(); }
  }
  try { if (localStorage.getItem("qc_owner")) return; } catch (e) {}

  // Where this visit came from is decided on its first page and kept for the rest of it.
  function origin() {
    var q = new URLSearchParams(location.search), ref = "", ua = navigator.userAgent;
    try { ref = document.referrer ? new URL(document.referrer).hostname : ""; } catch (e) {}
    var src = (q.get("utm_source") || "").toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 30);
    if (/QuickCartApp/.test(ua)) src = "android app";
    if (!src && (q.get("fbclid") || /FBAN|FBAV|FB_IAB/.test(ua) || /facebook\.com$|fb\.me$/.test(ref))) src = "facebook";
    if (!src && (/Instagram/.test(ua) || /instagram\.com$/.test(ref))) src = "instagram";
    if (!src && /(^|\.)google\./.test(ref)) src = "google";
    if (!src && /whatsapp|wa\.me/.test(ref)) src = "whatsapp";
    if (!src) src = ref && ref !== location.hostname ? "other sites" : "direct";
    return JSON.stringify([src, (q.get("utm_campaign") || "").slice(0, 60)]);
  }
  var visitor = store(window.localStorage, "qc_vid", rnd);
  var visit = store(window.sessionStorage, "qc_sid", rnd);
  var from = JSON.parse(store(window.sessionStorage, "qc_src", origin));

  window.qcVisit = function (kind) {
    var body = JSON.stringify({ v: visitor, s: visit, k: kind || "page", p: location.pathname.replace(/\.html$/, "") || "/", src: from[0], c: from[1] || null });
    if (!(navigator.sendBeacon && navigator.sendBeacon("/api/visit", body))) fetch("/api/visit", { method: "POST", body: body, keepalive: true }).catch(function () {});
  };
  window.qcVisit("page");
})();
