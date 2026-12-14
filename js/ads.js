// QuickCart ads config — Google AdSense integration.
//
// HOW TO ACTIVATE: once your AdSense account is approved and you have a
// publisher ID (looks like "ca-pub-1234567890123456"), paste it below and
// push. Every ad slot on the site will start serving automatically —
// nothing else needs to change.
window.QC_ADSENSE_CLIENT = ""; // e.g. "ca-pub-1234567890123456"

(function () {
  if (!window.QC_ADSENSE_CLIENT) return; // not configured yet — ad slots stay blank, no errors

  // Load the AdSense script once per page.
  var s = document.createElement("script");
  s.async = true;
  s.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + window.QC_ADSENSE_CLIENT;
  s.crossOrigin = "anonymous";
  document.head.appendChild(s);

  // Activate any ad slot placeholders currently in the page that haven't been filled yet.
  // Exposed globally so pages that render content dynamically (e.g. the feed) can call this
  // again after adding new .qc-ad-slot elements to the DOM.
  window.qcActivateAdSlots = function () {
    document.querySelectorAll(".qc-ad-slot:not([data-qc-ad-done])").forEach(function (slot) {
      slot.setAttribute("data-qc-ad-done", "1");
      var ins = document.createElement("ins");
      ins.className = "adsbygoogle";
      ins.style.display = "block";
      ins.setAttribute("data-ad-client", window.QC_ADSENSE_CLIENT);
      ins.setAttribute("data-ad-slot", slot.dataset.adSlot || "");
      ins.setAttribute("data-ad-format", slot.dataset.adFormat || "auto");
      ins.setAttribute("data-full-width-responsive", "true");
      slot.appendChild(ins);
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    });
  };

  document.addEventListener("DOMContentLoaded", window.qcActivateAdSlots);
})();
