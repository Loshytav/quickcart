import { SITE, read, xml } from "./_seo.js";

export async function onRequestGet() {
  const urls = ["/", "/explore", "/categories", "/stores", "/feed", "/about", "/guides", "/guide-product-photos", "/guide-product-descriptions", "/guide-setting-prices", "/guide-whatsapp-orders", "/guide-delivery", "/guide-buy-safely", "/guide-buying-a-used-car", "/seller-register", "/signup", "/report", "/donate", "/privacy", "/terms", "/delete-account"].map((p) => [SITE + p]);
  try {
    const [stores, cats, prods] = await Promise.all([
      read("qc_stores?select=slug,created_at&status=eq.active&order=created_at.desc&limit=5000"),
      read("qc_categories?select=id,slug"),
      read("qc_products?select=category_id&in_stock=is.true&limit=5000"),
    ]);
    const used = new Set(prods.map((p) => p.category_id));
    cats.filter((c) => used.has(c.id)).forEach((c) => urls.push([SITE + "/category?slug=" + encodeURIComponent(c.slug)]));
    stores.forEach((s) => urls.push([SITE + "/store?slug=" + encodeURIComponent(s.slug)]));
  } catch (e) { /* still serve the fixed pages */ }
  const body = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map(([u]) => "<url><loc>" + xml(u) + "</loc></url>").join("\n") + "\n</urlset>\n";
  return new Response(body, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=600" } });
}
