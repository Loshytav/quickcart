// Shared helpers for the server-side SEO functions. All reads use the public key and public rows.
export const SITE = "https://quickcartzw.store";
const API = "https://eaaiccgguqkylgsufdjf.supabase.co/rest/v1/";
const KEY = "sb_publishable_0Nj5DiAJoUoRSnCGvnuOZQ_34tknJ4w";

export async function read(query) {
  const r = await fetch(API + query, { headers: { apikey: KEY }, cf: { cacheTtl: 120, cacheEverything: true } });
  if (!r.ok) throw new Error("read failed " + r.status);
  return r.json();
}
export const xml = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[c]));
export function clip(t, n) {
  t = String(t || "").replace(/\s+/g, " ").trim();
  return t.length <= n ? t : t.slice(0, n - 1).replace(/\s+\S*$/, "") + "…";
}
export function abs(u) { try { return new URL(u, SITE + "/").href; } catch (e) { return SITE + "/img/og.jpg"; } }

// Rewrites the page's head tags. "seo" = { title, description, url, image, bigImage, ld, noindex, heading: [selector, text] }
export function apply(res, seo) {
  const set = (attr, value) => ({ element(e) { e.setAttribute(attr, value); } });
  let rw = new HTMLRewriter()
    .on("title", { element(e) { e.setInnerContent(seo.title); } })
    .on('meta[name="description"]', set("content", seo.description))
    .on('meta[property="og:title"]', set("content", seo.title))
    .on('meta[property="og:description"]', set("content", seo.description))
    .on('meta[property="og:url"]', set("content", seo.url))
    .on('link[rel="canonical"]', set("href", seo.url))
    .on('meta[property="og:image"]', set("content", seo.image))
    .on('meta[name="twitter:card"]', set("content", seo.bigImage ? "summary_large_image" : "summary"));
  if (!seo.bigImage) rw = rw.on('meta[property="og:image:width"],meta[property="og:image:height"]', { element(e) { e.remove(); } });
  if (seo.heading) rw = rw.on(seo.heading[0], { element(e) { e.setInnerContent(seo.heading[1]); } });
  rw = rw.on("head", { element(e) {
    if (seo.noindex) e.append('<meta name="robots" content="noindex">', { html: true });
    if (seo.ld) e.append('<script type="application/ld+json">' + JSON.stringify(seo.ld).replace(/</g, "\\u003c") + "</script>", { html: true });
  } });
  return rw.transform(res);
}
export function missing(res, what) {
  const out = apply(res, { title: what + " not found — QuickCart", description: "This page isn't on QuickCart any more.", url: SITE + "/explore", image: SITE + "/img/og.jpg", bigImage: true, noindex: true });
  return new Response(out.body, { status: 404, headers: out.headers });
}
export function productLd(p, storeName) {
  const ld = { "@type": "Product", name: p.name };
  if (p.description) ld.description = clip(p.description, 300);
  if (p.images && p.images[0]) ld.image = abs(p.images[0]);
  if (Number(p.price) > 0 && /^[A-Z]{3}$/.test(p.currency || "")) {
    ld.offers = { "@type": "Offer", price: Number(p.price), priceCurrency: p.currency, availability: "https://schema.org/" + (p.in_stock ? "InStock" : "OutOfStock") };
    if (storeName) ld.offers.seller = { "@type": "Organization", name: storeName };
  }
  return ld;
}
