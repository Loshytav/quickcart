// Store colours. A store's theme is a ready-made style name ("citrus") or its own colours: "c:#main" or "c:#main,#accent".
(function () {
  function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function hex(c) { return "#" + c.map(function (v) { return ("0" + Math.max(0, Math.min(255, Math.round(v))).toString(16)).slice(-2); }).join(""); }
  function hsl(c) {
    var r = c[0] / 255, g = c[1] / 255, b = c[2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn, h = 0, s = 0;
    if (d) { s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
    return [h, s, l];
  }
  function fromHsl(h, s, l) {
    var a = s * Math.min(l, 1 - l);
    return hex([0, 8, 4].map(function (n) { var k = (n + h / 30) % 12; return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }));
  }
  function lum(h) { var c = rgb(h).map(function (v) { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; }
  function contrast(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
  function ink(h) { return contrast(h, "#0B1120") >= contrast(h, "#FFFFFF") ? "#0B1120" : "#FFFFFF"; }
  // Same colour, darkened until it can be read as text on the page's light background.
  function readable(h) { var c = hsl(rgb(h)), l = c[2], out = h; while (contrast(out, "#EEF2EA") < 4.6 && l > .05) { l -= .03; out = fromHsl(c[0], c[1], l); } return out; }

  function parse(theme) {
    var m = /^c:(#[0-9a-f]{6})(?:,(#[0-9a-f]{6}))?$/i.exec(theme || "");
    return m ? { main: m[1], accent: m[2] || m[1] } : null;
  }
  function vars(theme) {
    var t = parse(theme); if (!t) return null;
    var c = hsl(rgb(t.main)), s = Math.min(c[1], .75);
    return { "--st": t.main, "--st-ink": ink(t.main), "--st-accent": t.accent, "--st-accent-ink": ink(t.accent), "--st-text": readable(t.main),
      "--st-deep": fromHsl(c[0], s, .2), "--st-deepest": fromHsl(c[0], s * .8, .08) };
  }
  function apply(el, theme) {
    var v = vars(theme);
    ["--st", "--st-ink", "--st-accent", "--st-accent-ink", "--st-text", "--st-deep", "--st-deepest"].forEach(function (k) { if (v) el.style.setProperty(k, v[k]); else el.style.removeProperty(k); });
    el.setAttribute("data-store-theme", v ? "custom" : (theme || "classic"));
  }

  // The strongest colours in a logo, best first. White, black and grey only count when there is nothing else.
  async function fromLogo(src) {
    var img = new Image(); if (!/^blob:|^data:/.test(src)) img.crossOrigin = "anonymous";
    await new Promise(function (ok, bad) { img.onload = ok; img.onerror = function () { bad(new Error("logo")); }; img.src = src; });
    var n = 96, c = document.createElement("canvas"); c.width = c.height = n;
    var g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0, n, n);
    var d = g.getImageData(0, 0, n, n).data, bins = {}, dark = 0, total = 0;
    for (var i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 200) continue;
      total++;
      var px = [d[i], d[i + 1], d[i + 2]], q = hsl(px), chroma = (Math.max.apply(0, px) - Math.min.apply(0, px)) / 255;
      if (q[2] < .16) dark++;
      if (chroma < .16 || q[2] > .93 || q[2] < .08) continue;
      var key = Math.round(q[0] / 20) % 18, b = bins[key] || (bins[key] = { n: 0, w: 0, r: [0, 0, 0] }), w = chroma * chroma;
      b.n++; b.w += w; for (var j = 0; j < 3; j++) b.r[j] += px[j] * w;
    }
    var found = Object.keys(bins).map(function (k) { var b = bins[k]; return { h: hex(b.r.map(function (v) { return v / b.w; })), n: b.n, score: b.w }; })
      .filter(function (x) { return x.n > total * .008; }).sort(function (a, b) { return b.score - a.score; });
    var out = [];
    found.forEach(function (x) { if (out.length < 5 && out.every(function (o) { var z = rgb(o), y = rgb(x.h); return Math.abs(z[0] - y[0]) + Math.abs(z[1] - y[1]) + Math.abs(z[2] - y[2]) > 70; })) out.push(x.h); });
    if (!out.length) out.push(dark > total * .03 ? "#1F2430" : "#5B6472");
    return out;
  }
  window.qcStoreTheme = { parse: parse, vars: vars, apply: apply, fromLogo: fromLogo, ink: ink };
})();
