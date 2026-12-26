import { SITE, read, clip, abs, apply, missing, productLd } from "./_seo.js";

export async function onRequestGet({ request, next }) {
  const res = await next();
  if (!(res.headers.get("content-type") || "").includes("text/html")) return res;
  const slug = new URL(request.url).searchParams.get("slug");
  if (!slug) return missing(res, "Store");
  let store, products;
  try {
    [store] = await read("qc_stores?select=id,slug,name,description,city,location,country,logo_url,cover_url,whatsapp_number,status,has_shop,shop_address,shop_lat,shop_lng&slug=eq." + encodeURIComponent(slug));
    if (store) products = await read("qc_products?select=name,description,price,currency,images,in_stock&order=in_stock.desc,created_at.desc&limit=20&store_id=eq." + encodeURIComponent(store.id));
  } catch (e) { return new Response(res.body, res); } // never block the page for SEO
  if (!store) return missing(res, "Store");

  const place = store.city || store.location || "Zimbabwe";
  const url = SITE + "/store?slug=" + encodeURIComponent(store.slug);
  const names = products.slice(0, 3).map((p) => p.name).join(", ");
  const photo = store.cover_url || (products.find((p) => p.images && p.images[0]) || { images: [] }).images[0] || store.logo_url;
  const ld = { "@context": "https://schema.org", "@type": "Store", name: store.name, url,
    address: { "@type": "PostalAddress", addressLocality: place, addressCountry: store.country || "ZW" } };
  if (store.has_shop && store.shop_address) ld.address.streetAddress = store.shop_address;
  if (store.has_shop && store.shop_lat != null) ld.geo = { "@type": "GeoCoordinates", latitude: store.shop_lat, longitude: store.shop_lng };
  if (store.description) ld.description = clip(store.description, 300);
  if (photo) ld.image = abs(photo);
  if (store.whatsapp_number) ld.telephone = "+" + String(store.whatsapp_number).replace(/\D/g, "");
  if (products.length) ld.hasOfferCatalog = { "@type": "OfferCatalog", name: "Products from " + store.name, itemListElement: products.map((p) => productLd(p, store.name)) };

  return apply(res, {
    title: clip(store.name + " in " + place, 48) + " | QuickCart",
    description: clip((store.description ? store.description + " " : "") + (names ? "Shop " + names + ". " : "") + "Message them on WhatsApp.", 158),
    url, image: photo ? abs(photo) : SITE + "/img/og.jpg", bigImage: !photo, ld,
    noindex: store.status !== "active", heading: ["#storeName", store.name],
  });
}
