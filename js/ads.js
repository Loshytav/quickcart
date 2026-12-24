// QuickCart ad slots (Google AdSense).
// The AdSense script itself is in the <head> of each public content page; Auto ads are
// switched on in the AdSense account. To use a manual ad unit, put its number in the
// matching .qc-ad-slot element's data-ad-slot="...". Empty slots stay hidden.
window.QC_ADSENSE_CLIENT = "ca-pub-6690631833633580";

(function () {
  // Global so pages that add content later (e.g. the feed) can call it again.
  window.qcActivateAdSlots = function () {
    document.querySelectorAll(".qc-ad-slot:not([data-qc-ad-done])").forEach(function (slot) {
      if (!slot.dataset.adSlot) return;
      slot.setAttribute("data-qc-ad-done", "1");
      var ins = document.createElement("ins");
      ins.className = "adsbygoogle";
      ins.style.display = "block";
      ins.setAttribute("data-ad-client", window.QC_ADSENSE_CLIENT);
      ins.setAttribute("data-ad-slot", slot.dataset.adSlot);
      ins.setAttribute("data-ad-format", slot.dataset.adFormat || "auto");
      ins.setAttribute("data-full-width-responsive", "true");
      slot.appendChild(ins);
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    });
  };
  // This file is added after the page has loaded, so run now.
  window.qcActivateAdSlots();
})();
