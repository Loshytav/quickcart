// Full-size photo viewer. Tap a product photo to see all its pictures; swipe or use the arrows to move.
// Any element with data-photos='["url", …]' and data-title opens it.
(function () {
  var box, strip, count, last;
  function build() {
    box = document.createElement("div");
    box.className = "qc-viewer"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.hidden = true;
    box.innerHTML = '<div class="qc-viewer-bar"><b></b><span></span><button type="button" data-do="close" aria-label="Close photos">✕</button></div><div class="qc-viewer-strip" tabindex="0"></div>'
      + '<button type="button" class="qc-viewer-arrow prev" data-do="prev" aria-label="Previous photo">‹</button><button type="button" class="qc-viewer-arrow next" data-do="next" aria-label="Next photo">›</button>';
    document.body.appendChild(box);
    strip = box.querySelector(".qc-viewer-strip"); count = box.querySelector("span");
    strip.addEventListener("scroll", label, { passive: true });
    box.addEventListener("click", function (e) {
      var b = e.target.closest("[data-do]");
      if (b) { if (b.dataset.do === "close") close(); else move(b.dataset.do === "next" ? 1 : -1); }
      else if (e.target.classList.contains("qc-viewer-slide")) close();
    });
    document.addEventListener("keydown", function (e) {
      if (box.hidden) return;
      if (e.key === "Escape") close(); else if (e.key === "ArrowRight") move(1); else if (e.key === "ArrowLeft") move(-1);
      else if (e.key === "Tab") { var f = [].filter.call(box.querySelectorAll("button"), function (x) { return x.offsetParent; }), i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus(); }
    });
  }
  function at() { return Math.round(strip.scrollLeft / (strip.clientWidth || 1)); }
  function label() { var n = strip.children.length; count.textContent = n > 1 ? (at() + 1) + " of " + n : ""; }
  function move(d) { strip.scrollTo({ left: (at() + d) * strip.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }
  function close() { box.hidden = true; document.documentElement.style.overflow = ""; if (last) last.focus(); }
  function open(photos, title) {
    if (!box) build();
    box.querySelector("b").textContent = title || "Photos";
    strip.textContent = "";
    photos.forEach(function (u, i) { var s = document.createElement("div"), img = document.createElement("img"); s.className = "qc-viewer-slide"; img.src = u; img.alt = (title || "Photo") + ", photo " + (i + 1); s.appendChild(img); strip.appendChild(s); });
    box.classList.toggle("one", photos.length < 2);
    last = document.activeElement; box.hidden = false; document.documentElement.style.overflow = "hidden"; strip.scrollLeft = 0; label();
    box.querySelector("[data-do=close]").focus();
  }
  document.addEventListener("click", function (e) {
    var el = e.target.closest("[data-photos]"); if (!el) return;
    try { var p = JSON.parse(el.dataset.photos); if (p.length) { e.preventDefault(); open(p, el.dataset.title); } } catch (x) {}
  });
  window.qcGallery = { open: open };
})();
