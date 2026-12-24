import { SITE, read, clip, apply, missing, productLd } from "./_seo.js";

export async function onRequestGet({ request, next }) {
  const res = await next();
  if (!(res.headers.get("content-type") || "").includes("text/html")) return res;
  const slug = new URL(request.url).searchParams.get("slug");
  if (!slug) return missing(res, "Category");
  let cat, products;
  try {
    [cat] = await read("qc_categories?select=id,slug,name,kind&slug=eq." + encodeURIComponent(slug));
    if (cat) products = await read("qc_products?select=name,description,price,currency,images,in_stock,qc_stores(name)&in_stock=is.true&order=created_at.desc&limit=20&category_id=eq." + encodeURIComponent(cat.id));
  } catch (e) { return new Response(res.body, res); }
  if (!cat) return missing(res, "Category");
  const url = SITE + "/category?slug=" + encodeURIComponent(cat.slug);
  return apply(res, {
    title: cat.name + " in Zimbabwe | QuickCart",
    description: clip("Find " + cat.name.toLowerCase() + " from local sellers in Bulawayo, Harare and across Zimbabwe. Compare, read reviews and chat on WhatsApp. Free to use.", 158),
    url, image: SITE + "/img/og.jpg", bigImage: true,
    noindex: products.length === 0, // an empty category has nothing to rank; it turns on with its first listing
    ld: products.length ? { "@context": "https://schema.org", "@type": "ItemList", name: cat.name, itemListElement: products.map((p, i) => ({ "@type": "ListItem", position: i + 1, item: productLd(p, (p.qc_stores || {}).name) })) } : null,
    heading: ["#catName", cat.name],
  });
}
