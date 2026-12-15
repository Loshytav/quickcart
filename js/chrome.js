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
    '<button class="qc-burger" id="qc-burger" type="button" aria-label="Menu" aria-expanded="false"><span></span></button>' +
    '<nav class="qc-nav" aria-label="Main">' +
    nav("explore.html", "Explore") +
    nav("categories.html", "Categories") +
    nav("stores.html", "Stores") +
    nav("feed.html", "Feed") +
    nav("about.html", "About") +
    nav("report.html", "Report a scam") +
    "</nav>" +
    '<div class="qc-actions" id="qc-actions">' +
    '<a class="qc-btn ghost" href="messages.html" id="qc-messages-link" style="display:none">💬 Messages</a>' +
    '<a class="qc-btn ghost" href="seller-login.html" id="qc-login-link">Log in</a>' +
    '<a class="qc-btn primary" href="signup.html" id="qc-cta-link">Get started</a>' +
    '<button class="qc-btn ghost" id="qc-install-btn" style="display:none" type="button">📲 Install app</button>' +
    '<button class="qc-theme-toggle" id="qc-theme-toggle" type="button" aria-label="Toggle dark mode">' +
    '<svg class="moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z"/></svg>' +
    '<svg class="sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>' +
    "</button>" +
    "</div></div></header>";

  var footer =
    '<footer class="qc-foot"><div class="qc-foot-in">' +
    '<div><div class="qc-foot-brand"><img src="img/logo-mark.png" alt="">QuickCart</div>' +
    '<p class="tag">A simple platform for every local business, great or small, to connect with customers in Zimbabwe — starting in Bulawayo.</p></div>' +
    '<div><h4>Marketplace</h4>' +
    '<a href="categories.html">Browse categories</a>' +
    '<a href="stores.html">Browse stores</a>' +
    '<a href="signup.html">Sign up</a>' +
    '<a href="seller-login.html">Log in</a></div>' +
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

    // Mobile hamburger: toggles the slide-down nav/actions panel (see brand.css
    // @media max-width:1180px). No-op visually above that breakpoint.
    var burger = document.getElementById("qc-burger");
    var topBar = document.querySelector(".qc-top");
    if (burger && topBar) {
      burger.addEventListener("click", function () {
        var isOpen = topBar.classList.toggle("menu-open");
        burger.classList.toggle("on", isOpen);
        burger.setAttribute("aria-expanded", isOpen ? "true" : "false");
      });
      // Close the menu after tapping a link inside it, and if the viewport
      // is resized past the mobile breakpoint while it's open.
      topBar.addEventListener("click", function (e) {
        if (e.target.closest("a") && topBar.classList.contains("menu-open")) {
          topBar.classList.remove("menu-open");
          burger.classList.remove("on");
          burger.setAttribute("aria-expanded", "false");
        }
      });
      window.addEventListener("resize", function () {
        if (window.innerWidth > 1180 && topBar.classList.contains("menu-open")) {
          topBar.classList.remove("menu-open");
          burger.classList.remove("on");
          burger.setAttribute("aria-expanded", "false");
        }
      });
    }

    // Light/dark theme toggle. The actual <html data-theme="..."> attribute is set as
    // early as possible by a tiny inline script in <head> (js/theme-init.js content,
    // inlined per-page) to avoid a flash of the wrong theme; this just wires the button.
    var themeToggle = document.getElementById("qc-theme-toggle");
    if (themeToggle) {
      themeToggle.addEventListener("click", function () {
        var root = document.documentElement;
        var current = root.getAttribute("data-theme") ||
          (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
        var next = current === "dark" ? "light" : "dark";
        root.setAttribute("data-theme", next);
        try { localStorage.setItem("qc_theme", next); } catch (e) {}
      });
    }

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
    // header's logged-out Log in/Get started buttons for Messages/My profile/
    // Sell-on-QuickCart-or-Seller-dashboard once someone is signed in.
    var adminLink = document.getElementById("qc-admin-link");
    var loginLink = document.getElementById("qc-login-link");
    var ctaLink = document.getElementById("qc-cta-link");
    var messagesLink = document.getElementById("qc-messages-link");
    if (window.qc && window.qc.client) {
      var ADMIN_USERNAMES = ["lotuence", "admin", "loshy"];
      (function wait(cb){ if (window.qc.client) cb(); else setTimeout(function(){wait(cb)}, 80); })(async function(){
        try {
          var { data: { user } } = await window.qc.client.auth.getUser();
          if (!user) return;

          if (messagesLink) messagesLink.style.display = "";
          if (loginLink) { loginLink.textContent = "My profile"; loginLink.href = "profile.html"; }

          var { data: seller } = await window.qc.client.from("qc_accounts").select("username").eq("id", user.id).maybeSingle();

          // A seller is someone who owns a store row, not the (effectively unused) is_seller
          // flag — this matches the check seller-dashboard.html and buyer-dashboard.html use.
          // On the seller dashboard itself, the button switches the other way (to the buyer
          // dashboard) instead of just pointing at the page you're already on.
          if (ctaLink) {
            if (path === "seller-dashboard.html") {
              ctaLink.textContent = "Buyer dashboard";
              ctaLink.href = "buyer-dashboard.html";
            } else {
              var { count: storeCount } = await window.qc.client.from("qc_stores").select("*", { count: "exact", head: true }).eq("seller_id", user.id);
              if (storeCount > 0) {
                ctaLink.textContent = "Seller dashboard";
                ctaLink.href = "seller-dashboard.html";
              } else {
                ctaLink.textContent = "Sell on QuickCart";
                ctaLink.href = "seller-register.html";
              }
            }
          }

          if (adminLink && seller && ADMIN_USERNAMES.indexOf((seller.username || "").toLowerCase()) !== -1) {
            adminLink.style.display = "";
          }
        } catch (e) {}
      });
    }

    // --- PWA: service worker + install prompt (Chrome/Edge/Android + iOS Safari) ---
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/quickcart/sw.js").catch(function () {});
    }

    var installBtn = document.getElementById("qc-install-btn");
    var deferredInstallPrompt = null;

    // Chrome/Edge/Android: browser fires this when install criteria are met (manifest +
    // service worker + HTTPS). We intercept it so we can show our own button instead of
    // waiting for the browser's address-bar icon.
    window.addEventListener("beforeinstallprompt", function (e) {
      e.preventDefault();
      deferredInstallPrompt = e;
      if (installBtn) installBtn.style.display = "";
    });

    if (installBtn) {
      installBtn.addEventListener("click", async function () {
        if (!deferredInstallPrompt) return;
        deferredInstallPrompt.prompt();
        await deferredInstallPrompt.userChoice;
        deferredInstallPrompt = null;
        installBtn.style.display = "none";
      });
    }

    window.addEventListener("appinstalled", function () {
      if (installBtn) installBtn.style.display = "none";
      deferredInstallPrompt = null;
    });

    // iOS Safari has no beforeinstallprompt — show a one-time dismissible banner
    // explaining the manual Share > Add to Home Screen steps instead.
    (function iosInstallBanner() {
      var isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
      var isStandalone = window.navigator.standalone === true ||
        window.matchMedia("(display-mode: standalone)").matches;
      var dismissed = false;
      try { dismissed = localStorage.getItem("qc_ios_install_dismissed") === "1"; } catch (e) {}
      if (!isIos || isStandalone || dismissed) return;

      var banner = document.createElement("div");
      banner.id = "qc-ios-install-banner";
      banner.style.cssText =
        "position:fixed;left:12px;right:12px;bottom:12px;z-index:9998;background:#0f1726;" +
        "border:1px solid rgba(255,255,255,.12);border-radius:14px;padding:12px 14px;" +
        "color:#eef2f7;font-size:14px;line-height:1.4;display:flex;gap:10px;align-items:center;" +
        "box-shadow:0 10px 30px rgba(0,0,0,.35);font-family:inherit";
      banner.innerHTML =
        '<img src="img/icon-192.png" alt="" style="width:36px;height:36px;border-radius:9px;flex:none">' +
        '<div style="flex:1">Install QuickCart: tap <strong>Share</strong> ' +
        '<span aria-hidden="true">⬆️</span>, then <strong>Add to Home Screen</strong>.</div>' +
        '<button type="button" id="qc-ios-install-dismiss" aria-label="Dismiss" ' +
        'style="background:none;border:none;color:#9aa6b2;font-size:18px;line-height:1;cursor:pointer;flex:none">✕</button>';
      document.body.appendChild(banner);
      var dismissBtn = document.getElementById("qc-ios-install-dismiss");
      if (dismissBtn) {
        dismissBtn.addEventListener("click", function () {
          banner.remove();
          try { localStorage.setItem("qc_ios_install_dismissed", "1"); } catch (e) {}
        });
      }
    })();

    // Scroll-reveal: sections marked .qc-reveal fade/slide in once when they enter
    // view. One quiet, consistent entrance pattern — not per-card animation.
    if ("IntersectionObserver" in window) {
      var revealEls = document.querySelectorAll(".qc-reveal");
      if (revealEls.length) {
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add("in");
              io.unobserve(entry.target);
            }
          });
        }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
        revealEls.forEach(function (el) { io.observe(el); });
      }
    } else {
      document.querySelectorAll(".qc-reveal").forEach(function (el) { el.classList.add("in"); });
    }
  });
})();
