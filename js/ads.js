// QuickCart ads config — Google AdSense integration.
//
// Publisher ID is set below. Two modes are supported:
//  1) Auto ads (default, active now): Google automatically places ads across
//     the site with no per-slot IDs needed — just the one loader script.
//  2) Manual ad units: once you create specific ad units in your AdSense
//     dashboard (Ads > By ad unit > Display ads), copy each unit's
//     data-ad-slot number into the matching .qc-ad-slot element's
//     data-ad-slot="..." attribute in the HTML, and manual slots will be
//     used instead of relying purely on auto ads.
window.QC_ADSENSE_CLIENT = "ca-pub-6690631833633580";

(function () {
  if (!window.QC_ADSENSE_CLIENT) return; // not configured yet — ad slots stay blank, no errors

  // Load the AdSense script once per page. Including ?client=... in the script URL
  // (Google's standard auto-ads snippet) already enables Auto ads for this publisher
  // ID — no separate enable_page_level_ads push is needed (and pushing one errors
  // with "Only one enable_page_level_ads allowed per page").
  var s = document.createElement("script");
  s.async = true;
  s.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + window.QC_ADSENSE_CLIENT;
  s.crossOrigin = "anonymous";
  document.head.appendChild(s);

  // Activate any manual ad slot placeholders that have a real data-ad-slot ID set.
  // Slots left with an empty data-ad-slot (the default right now) are skipped —
  // Auto ads above already covers the page without needing these.
  // Exposed globally so pages that render content dynamically (e.g. the feed) can call this
  // again after adding new .qc-ad-slot elements to the DOM.
  window.qcActivateAdSlots = function () {
    document.querySelectorAll(".qc-ad-slot:not([data-qc-ad-done])").forEach(function (slot) {
      if (!slot.dataset.adSlot) return; // no manual slot ID configured — leave it to Auto ads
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

  document.addEventListener("DOMContentLoaded", window.qcActivateAdSlots);
})();
