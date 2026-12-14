// QuickCart shared header + footer, injected into every page.
// Usage: <div id="qc-header"></div> ... <div id="qc-footer"></div>, then include this script.
(function () {
  var path = location.pathname.split("/").pop() || "index.html";

  function nav(href, label) {
    var active = path === href ? " active" : "";
    return '<a class="' + active.trim() + '" href="' + href + '">' + label + "</a>";
  }

  var header =
    '<header class="qc-top"><div class="qc-top-in">' +
    '<a class="qc-brand" href="index.html"><img src="img/logo-mark.png" alt="">' +
    '<span class="q">Quick</span><span class="c">Cart</span></a>' +
    '<nav class="qc-nav" aria-label="Main">' +
    nav("categories.html", "Categories") +
    nav("stores.html", "Stores") +
    nav("feed.html", "Feed") +
    nav("about.html", "About") +
    nav("donate.html", "Donate") +
    nav("report.html", "Report a scam") +
    "</nav>" +
    '<div class="qc-actions">' +
    '<a class="qc-btn ghost" href="messages.html">💬 Messages</a>' +
    '<a class="qc-btn ghost" href="seller-login.html" id="qc-login-link">Seller login</a>' +
    '<a class="qc-btn primary" href="seller-register.html" id="qc-cta-link">Sell on QuickCart</a>' +
    "</div></div></header>";

  var footer =
    '<footer class="qc-foot"><div class="qc-foot-in">' +
    '<div><div class="qc-foot-brand"><img src="img/logo-mark.png" alt="">QuickCart</div>' +
    '<p class="tag">A simple platform for every local business, great or small, to connect with customers in Zimbabwe — starting in Bulawayo.</p></div>' +
    '<div><h4>Marketplace</h4>' +
    '<a href="categories.html">Browse categories</a>' +
    '<a href="stores.html">Browse stores</a>' +
    '<a href="seller-register.html">Become a seller</a>' +
    '<a href="seller-login.html">Seller login</a></div>' +
    '<div><h4>QuickCart</h4>' +
    '<a href="about.html">About us</a>' +
    '<a href="donate.html">Support QuickCart</a>' +
    '<a href="report.html">Report a scam</a>' +
    '<a href="privacy.html">Privacy Policy</a>' +
    '<a href="terms.html">Terms of Service</a>' +
    '<a href="admin.html" id="qc-admin-link" style="display:none">Admin</a></div>' +
    '<div><h4>Leona\'s Kitchen</h4>' +
    '<a href="store.html?slug=leonas-kitchen">Visit the spice shop</a>' +
    '<p class="tag">QuickCart\'s founding store — Bulawayo CBD spice delivery.</p></div>' +
    '</div><div class="qc-foot-bottom">© <span id="qc-year"></span> QuickCart — Bulawayo, Zimbabwe</div></footer>';

  document.addEventListener("DOMContentLoaded", function () {
    var h = document.getElementById("qc-header");
    var f = document.getElementById("qc-footer");
    if (h) h.outerHTML = header;
    if (f) f.outerHTML = footer;
    var y = document.getElementById("qc-year");
    if (y) y.textContent = new Date().getFullYear();

    // Load the support-chat bubble site-wide (skips itself if already present, e.g. on admin.html).
    if (!document.getElementById("qc-support-bubble") && !window.qcNoSupportWidget) {
      var supportScript = document.createElement("script");
      supportScript.src = "js/support.js";
      document.body.appendChild(supportScript);
    }

    // Load the ads config/loader site-wide. It no-ops until a publisher ID is set in js/ads.js.
    if (!window.qcNoAds) {
      var adsScript = document.createElement("script");
      adsScript.src = "js/ads.js";
      document.body.appendChild(adsScript);
    }

    // Reveal the Admin footer link only for recognized admin accounts, and swap the
    // header's "Seller login" button for "My profile" once someone is signed in.
    var adminLink = document.getElementById("qc-admin-link");
    var loginLink = document.getElementById("qc-login-link");
    if (window.qc && window.qc.client) {
      var ADMIN_USERNAMES = ["lotuence", "admin", "loshy"];
      (function wait(cb){ if (window.qc.client) cb(); else setTimeout(function(){wait(cb)}, 80); })(async function(){
        try {
          var { data: { user } } = await window.qc.client.auth.getUser();
          if (!user) return;
          if (loginLink) { loginLink.textContent = "My profile"; loginLink.href = "profile.html"; }
          var { data: seller } = await window.qc.client.from("qc_accounts").select("username").eq("id", user.id).maybeSingle();
          if (adminLink && seller && ADMIN_USERNAMES.indexOf((seller.username || "").toLowerCase()) !== -1) {
            adminLink.style.display = "";
          }
        } catch (e) {}
      });
    }
  });
})();
