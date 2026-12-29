// QuickCart shared header + footer, injected into every page.
// Usage: <div id="qc-header"></div> ... <div id="qc-footer"></div>, then include this script.
(function () {
  // One official address: send the old GitHub address and www to quickcartzw.store.
  if (location.hostname === "loshytav.github.io" || location.hostname === "www.quickcartzw.store") {
    location.replace("https://quickcartzw.store/" + location.pathname.replace(/^\/(quickcart\/)?/, "") + location.search + location.hash);
    return;
  }

  // Inside the Android app the app has its own menu, so the website's is hidden there.
  if (/QuickCartApp/.test(navigator.userAgent)) document.documentElement.classList.add("in-app");

  // Cloudflare serves pages without ".html", so put it back before matching page names.
  var path = location.pathname.split("/").pop() || "index.html";
  if (path.indexOf(".") === -1) path += ".html";

  // Turns what people type (077..., +263 77..., 00263...) into the 263... form WhatsApp links need.
  // Returns "" when the number can't be used.
  window.qcWaNumber = function (raw, country) {
    var n = String(raw || "").replace(/[^0-9]/g, "").replace(/^00/, "");
    if (!country || country === "ZW") {
      if (/^0?7[0-9]{8}$/.test(n)) n = "263" + n.replace(/^0/, "");
      n = n.replace(/^2630/, "263");
      if (/^263/.test(n) && !/^263[0-9]{9}$/.test(n)) return "";
    }
    return /^[1-9][0-9]{9,14}$/.test(n) ? n : "";
  };

  // Google refuses to sign people in inside the Facebook and Instagram apps' own browser,
  // so offer email there instead of a button that fails.
  var googleBtn = document.getElementById("googleBtn");
  if (googleBtn && /FBAN|FBAV|FB_IAB|Instagram|; wv\)/.test(navigator.userAgent)) {
    googleBtn.style.display = "none";
    var orLine = document.querySelector(".qc-auth .divider");
    if (orLine) {
      orLine.style.display = "none";
      if (path === "seller-login.html") {
        var tip = document.createElement("p");
        tip.className = "sub";
        tip.style.margin = "18px 0 0";
        tip.textContent = "Joined with Google? Open quickcartzw.store in Chrome to log in.";
        orLine.parentNode.insertBefore(tip, orLine);
      }
    }
  }

  function nav(href, label) {
    var active = path === href ? " active" : "";
    return '<a class="' + active.trim() + '" href="' + href + '">' + label + "</a>";
  }

  // Line icons (24px, stroke) shared by the header and the mobile tab bar.
  var ICON = {
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 10.2 12 3.5l8.5 6.7V19a1.5 1.5 0 0 1-1.5 1.5h-4.2v-6h-5.6v6H5A1.5 1.5 0 0 1 3.5 19z"/></svg>',
    explore: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.6"/><path d="m15.6 8.4-2.1 5.1-5.1 2.1 2.1-5.1z"/></svg>',
    feed: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/></svg>',
    inbox: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 11.6a8.4 8.4 0 0 1-12.2 7.5L3.5 20.5l1.4-4.6A8.4 8.4 0 1 1 20.5 11.6z"/></svg>',
    me: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8.2" r="4.2"/><path d="M4 20.5a8 8 0 0 1 16 0"/></svg>',
    wa: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.2a9.8 9.8 0 0 0-8.5 14.7L2.2 21.8l5-1.3A9.8 9.8 0 1 0 12 2.2zm0 1.8a8 8 0 1 1-4.1 14.9l-.3-.2-2.9.8.8-2.8-.2-.3A8 8 0 0 1 12 4z"/><path d="M9.2 7.2c-.2-.4-.4-.4-.6-.4h-.5c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 2 3.1 4.9 4.3 2.4 1 2.9.8 3.4.7.5 0 1.7-.7 1.9-1.4.2-.7.2-1.2.2-1.4-.1-.1-.2-.2-.5-.3l-1.9-.9c-.3-.1-.4-.1-.6.1l-.9 1.1c-.2.2-.3.2-.6.1-.3-.1-1.2-.5-2.3-1.4-.8-.8-1.4-1.7-1.5-2-.2-.3 0-.4.1-.6l.4-.5.3-.5c.1-.2 0-.4 0-.5z"/></svg>',
    flag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4.5M5 4.5c4-2.4 7 2.4 11 0 1-.6 2-.5 3 0v9c-1-.5-2-.6-3 0-4 2.4-7-2.4-11 0"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/></svg>'
  };
  window.qcIcon = ICON;

  // What a store says about delivery, in a few words. Empty when the seller hasn't said.
  window.qcDelivery = function (s) {
    if (!s || !s.delivery) return "";
    if (s.delivery === "free") return "Free delivery";
    if (s.delivery === "none") return "Collection only";
    if (s.delivery === "paid" && s.delivery_fee != null) {
      var n = Number(s.delivery_fee);
      return "Delivery " + (CUR[s.delivery_currency] || (s.delivery_currency || "") + " ") + (n % 1 === 0 ? n.toLocaleString("en-US") : n.toFixed(2));
    }
    return "Delivers, ask for the price";
  };
  window.qcDeliveryPill = function (s) {
    var t = window.qcDelivery(s);
    return t && s.delivery !== "none" ? '<span class="qc-pill ' + (s.delivery === "free" ? "green" : "amber") + '">' + t.replace(/[&<>"]/g, "") + "</span>" : "";
  };

  // Price as shown on cards: "R10", "$4.50", "ZiG 120". Small currency mark,
  // big number, no trailing ".00".
  var CUR = { ZAR: "R", USD: "$", BWP: "P", GBP: "£", EUR: "€", ZWG: "ZiG ", ZWL: "ZWL " };
  window.qcPrice = function (price, currency) {
    if (price == null || price === "") return "Ask price";
    var n = Number(price);
    var num = isNaN(n) ? String(price) : (n % 1 === 0 ? n.toLocaleString("en-US") : n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
    var cur = currency ? (CUR[currency] || currency + " ") : "";
    return "<small>" + cur.trim() + "</small>" + num;
  };

  var header =
    '<header class="qc-top"><div class="qc-top-in">' +
    '<a class="qc-brand" href="index.html" aria-label="QuickCart home"><span class="qc-logo-tile"><img src="img/mark-3d.svg" alt=""></span>' +
    '<span class="wm"><span class="q">Quick</span><span class="c">Cart</span></span></a>' +
    '<nav class="qc-nav" aria-label="Main">' +
    nav("explore.html", "Explore") +
    nav("categories.html", "Categories") +
    nav("stores.html", "Stores") +
    nav("feed.html", "Feed") +
    nav("guides.html", "Guides") +
    nav("about.html", "About") +
    "</nav>" +
    '<form class="qc-search" action="explore.html" method="get" role="search">' + ICON.search +
    '<input name="q" type="search" placeholder="Search spices, shops, services…" aria-label="Search QuickCart" autocomplete="off"></form>' +
    '<a class="qc-icon-btn qc-search-btn" href="explore.html#search" aria-label="Search">' + ICON.search + '</a>' +
    '<button class="qc-burger" id="qc-burger" type="button" aria-label="Menu" aria-expanded="false"><span></span></button>' +
    '<div class="qc-actions" id="qc-actions">' +
    '<a class="qc-btn ghost" href="messages.html" id="qc-messages-link" style="display:none">Messages</a>' +
    '<a class="qc-btn ghost" href="seller-login.html" id="qc-login-link">Log in</a>' +
    '<a class="qc-btn primary" href="signup.html" id="qc-cta-link">Get started</a>' +
    '<button class="qc-btn ghost" id="qc-install-btn" style="display:none" type="button">Install app</button>' +
    "</div></div></header>";

  // Which tab a page belongs to in the mobile tab bar.
  var TAB_OF = {
    "index.html": "home",
    "explore.html": "explore", "categories.html": "explore", "category.html": "explore", "stores.html": "explore", "store.html": "explore",
    "feed.html": "feed",
    "messages.html": "inbox",
    "profile.html": "me", "public-profile.html": "me", "buyer-dashboard.html": "me", "seller-dashboard.html": "me",
    "seller-login.html": "me", "reset-password.html": "me", "signup.html": "me", "seller-register.html": "me", "seller-onboarding.html": "me"
  };
  function tab(key, href, label, id) {
    return '<a href="' + href + '"' + (id ? ' id="' + id + '"' : "") + (TAB_OF[path] === key ? ' class="on" aria-current="page"' : "") + ">" +
      ICON[key] + "<span>" + label + "</span></a>";
  }
  var tabbar =
    '<nav class="qc-tabbar" aria-label="Quick navigation">' +
    tab("home", "index.html", "Home") +
    tab("explore", "explore.html", "Explore") +
    tab("feed", "feed.html", "Feed") +
    tab("inbox", "messages.html", "Inbox", "qc-tab-inbox") +
    tab("me", "seller-login.html", "Me", "qc-tab-me") +
    "</nav>";

  var footer =
    '<footer class="qc-foot"><div class="qc-foot-in">' +
    '<div><div class="qc-foot-brand"><span class="qc-logo-tile"><img src="img/mark-3d.svg" alt=""></span>QuickCart</div>' +
    '<p class="tag">A simple platform for every local business, great or small, to connect with customers in Zimbabwe — starting in Bulawayo.</p></div>' +
    '<div><h4>Marketplace</h4>' +
    '<a href="categories.html">Browse categories</a>' +
    '<a href="stores.html">Browse stores</a>' +
    '<a href="signup.html">Sign up</a>' +
    '<a href="seller-login.html">Log in</a></div>' +
    '<div><h4>QuickCart</h4>' +
    '<a href="about.html">About us</a>' +
    '<a href="guides.html">Guides</a>' +
    '<a href="donate.html">Support QuickCart</a>' +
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
    if (h && !document.querySelector(".qc-tabbar") && !window.qcNoTabbar) document.body.insertAdjacentHTML("beforeend", tabbar);

    // Header gains a shadow once the page scrolls; the tab bar tucks away while
    // scrolling down through content and comes back on any upward scroll.
    var topEl = document.querySelector(".qc-top");
    var tabEl = document.querySelector(".qc-tabbar");
    var lastY = window.scrollY, ticking = false;
    window.addEventListener("scroll", function () {
      if (ticking) return; ticking = true;
      requestAnimationFrame(function () {
        var y = window.scrollY;
        if (topEl) topEl.classList.toggle("scrolled", y > 8);
        if (tabEl && !document.activeElement.matches("input,textarea")) {
          if (y > lastY + 6 && y > 240) tabEl.classList.add("hide");
          else if (y < lastY - 6 || y < 240) tabEl.classList.remove("hide");
        }
        lastY = y; ticking = false;
      });
    }, { passive: true });

    // Hide the tab bar while the on-screen keyboard is likely up.
    if (tabEl) {
      document.addEventListener("focusin", function (e) { if (e.target.matches("input:not([type=checkbox]):not([type=radio]):not([type=file]),textarea,select")) tabEl.classList.add("hide"); });
      document.addEventListener("focusout", function () { setTimeout(function () { if (!document.activeElement || !document.activeElement.matches("input,textarea,select")) tabEl.classList.remove("hide"); }, 120); });
    }

    // Show/hide password eye buttons.
    document.addEventListener("click", function (e) {
      var eye = e.target.closest(".qc-eye"); if (!eye) return;
      var inp = document.getElementById(eye.dataset.for); if (!inp) return;
      var show = inp.type === "password";
      inp.type = show ? "text" : "password";
      eye.setAttribute("aria-label", show ? "Hide password" : "Show password");
      eye.style.color = show ? "var(--greenDeep)" : "";
    });

    // Header search: empty submit just opens Explore.
    var searchForm = document.querySelector(".qc-search");
    if (searchForm) searchForm.addEventListener("submit", function (e) {
      var q = searchForm.querySelector("input").value.trim();
      if (!q) { e.preventDefault(); location.href = "explore.html"; }
    });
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

    // Load the support-chat bubble site-wide (skips itself if already present, e.g. on admin.html).
    if (!document.getElementById("qc-support-bubble") && !window.qcNoSupportWidget) {
      var supportScript = document.createElement("script");
      supportScript.src = "js/support.js";
      document.body.appendChild(supportScript);
    }

    // Ad slots only run on pages that carry the AdSense tag in their <head> (public content pages).
    // Google doesn't allow ads on login, account, message, admin or error pages.
    if (document.querySelector('meta[name="google-adsense-account"]')) {
      var adsScript = document.createElement("script");
      adsScript.src = "js/ads.js?v=2";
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
          var meTab = document.getElementById("qc-tab-me");
          if (meTab) meTab.href = "buyer-dashboard.html";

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
      navigator.serviceWorker.register("sw.js").catch(function () {});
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
        "position:fixed;left:12px;right:12px;bottom:calc(var(--tabbar-h,0px) + 22px + env(safe-area-inset-bottom));z-index:9998;background:#0f1726;" +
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

    // 3D tilt + moving light on cards (mouse/trackpad only). The card leans
    // toward the pointer and a soft specular highlight follows it; on leave it
    // springs back. Delegated, so cards rendered later by page scripts get it too.
    var fine = window.matchMedia && window.matchMedia("(hover:hover) and (pointer:fine)").matches;
    var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (fine && !calm) {
      var tiltEl = null, raf = 0, lastEvt = null;
      var reset = function (el) {
        el.classList.remove("is-tilting");
        el.style.removeProperty("--rx"); el.style.removeProperty("--ry");
      };
      document.addEventListener("pointermove", function (e) {
        var el = e.target.closest && e.target.closest(".qc-card");
        if (el !== tiltEl) { if (tiltEl) reset(tiltEl); tiltEl = el; }
        if (!el) return;
        lastEvt = e;
        if (raf) return;
        raf = requestAnimationFrame(function () {
          raf = 0;
          if (!tiltEl || !lastEvt) return;
          var r = tiltEl.getBoundingClientRect();
          var px = (lastEvt.clientX - r.left) / r.width, py = (lastEvt.clientY - r.top) / r.height;
          var max = r.width > 420 ? 2.5 : 6;
          tiltEl.classList.add("is-tilting");
          tiltEl.style.setProperty("--ry", ((px - .5) * max * 2).toFixed(2) + "deg");
          tiltEl.style.setProperty("--rx", ((.5 - py) * max * 2).toFixed(2) + "deg");
          tiltEl.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
          tiltEl.style.setProperty("--my", (py * 100).toFixed(1) + "%");
        });
      }, { passive: true });
      document.addEventListener("pointerleave", function () { if (tiltEl) { reset(tiltEl); tiltEl = null; } });
    }

    // Button press ripple: any click on a .qc-btn (or inside one) spawns a
    // short-lived .qc-ripple span at the click point. One listener for the
    // whole page rather than one per button, so it keeps working for
    // buttons added later by page scripts (e.g. dashboard/product cards).
    document.addEventListener("click", function (e) {
      var btn = e.target.closest(".qc-btn");
      if (!btn) return;
      var rect = btn.getBoundingClientRect();
      var size = Math.max(rect.width, rect.height) * 1.4;
      var span = document.createElement("span");
      span.className = "qc-ripple";
      span.style.width = span.style.height = size + "px";
      span.style.left = (e.clientX - rect.left - size / 2) + "px";
      span.style.top = (e.clientY - rect.top - size / 2) + "px";
      btn.appendChild(span);
      setTimeout(function () { span.remove(); }, 600);
    });
  });
})();
