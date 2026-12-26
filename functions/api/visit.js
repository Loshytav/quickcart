// Counts a page view. Adds the country Cloudflare sees; the IP address is never stored.
const API = "https://eaaiccgguqkylgsufdjf.supabase.co/rest/v1/rpc/qc_log_visit";
const KEY = "sb_publishable_0Nj5DiAJoUoRSnCGvnuOZQ_34tknJ4w";
const ROBOT = /bot|crawl|spider|externalhit|webindexer|headless|preview|lighthouse|dataprovider|python|curl|scan/i;

export async function onRequestPost({ request, waitUntil }) {
  const done = new Response(null, { status: 204 });
  try {
    const ua = request.headers.get("user-agent") || "";
    const cf = request.cf || {};
    // Visits from company data centres (including Meta's and Google's link checkers) aren't people.
    const org = String(cf.asOrganization || "");
    if (!ua || ROBOT.test(ua) || /amazon|google cloud|google llc|microsoft|meta platforms|facebook|apple inc|ovh|hetzner|digitalocean|scaleway|hostroyale|dataprovider|linode|akamai/i.test(org)) return done;
    const b = JSON.parse((await request.text()).slice(0, 1000));
    const s = (v) => (v == null ? null : String(v));
    waitUntil(fetch(API, {
      method: "POST",
      headers: { apikey: KEY, "content-type": "application/json" },
      body: JSON.stringify({ p_visitor: s(b.v), p_visit: s(b.s), p_kind: s(b.k), p_path: s(b.p), p_source: s(b.src), p_campaign: s(b.c), p_country: s(cf.country), p_device: /Mobi|Android/i.test(ua) ? "phone" : "computer" }),
    }));
  } catch (e) {}
  return done;
}
