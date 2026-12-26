// QuickCart shared product engagement helper (likes, comments, popularity).
// Exposes window.qcEngage with:
//   popularity(client, productIds) -> { [productId]: {like_count, comment_count, whatsapp_click_count, popularity_score} }
//   myLikes(client, accountId, productIds) -> Set of productIds the account has liked
//   toggleLike(client, accountId, productId, isLiked) -> {error}
//   comments(client, productId) -> [{id, account_id, body, created_at, qc_accounts:{name,surname}}]
//   addComment(client, accountId, productId, body) -> {error}
//   likeBtnHtml(productId, count, liked) -> small like-button markup
//   trending(client, limit) -> top products by popularity_score, each joined with qc_products(*) and qc_stores(name,slug)
(function () {
  async function popularity(client, productIds) {
    if (!productIds || !productIds.length) return {};
    var { data } = await client.from("qc_product_popularity").select("*").in("product_id", productIds);
    var out = {};
    (data || []).forEach(function (row) { out[row.product_id] = row; });
    return out;
  }

  async function myLikes(client, accountId, productIds) {
    if (!accountId || !productIds || !productIds.length) return new Set();
    var { data } = await client.from("qc_product_likes").select("product_id").eq("account_id", accountId).in("product_id", productIds);
    return new Set((data || []).map(function (r) { return r.product_id; }));
  }

  async function toggleLike(client, accountId, productId, isLiked) {
    if (isLiked) {
      return await client.from("qc_product_likes").delete().eq("account_id", accountId).eq("product_id", productId);
    }
    return await client.from("qc_product_likes").insert({ account_id: accountId, product_id: productId });
  }

  async function comments(client, productId) {
    var { data } = await client.from("qc_product_comments").select("*, qc_accounts(name,surname)").eq("product_id", productId).order("created_at", { ascending: true });
    return data || [];
  }

  async function addComment(client, accountId, productId, body) {
    return await client.from("qc_product_comments").insert({ account_id: accountId, product_id: productId, body: body });
  }

  function likeBtnHtml(productId, count, liked) {
    return '<button type="button" class="qc-like-btn' + (liked ? " on" : "") + '" data-product="' + productId + '" data-liked="' + (liked ? "1" : "0") + '">'
      + (liked ? "❤️" : "🤍") + ' <span class="qc-like-count">' + (count || 0) + "</span></button>";
  }

  async function trending(client, limit) {
    var { data: pop } = await client.from("qc_product_popularity").select("*").order("popularity_score", { ascending: false }).limit(limit || 8);
    pop = (pop || []).filter(function (r) { return r.popularity_score > 0; });
    if (!pop.length) return [];
    var ids = pop.map(function (r) { return r.product_id; });
    var { data: products } = await client.from("qc_products").select("*, qc_stores(name,slug,delivery)").in("id", ids).eq("in_stock", true);
    var byId = {};
    (products || []).forEach(function (p) { byId[p.id] = p; });
    return pop.map(function (r) { return byId[r.product_id]; }).filter(Boolean);
  }

  window.qcEngage = {
    popularity: popularity,
    myLikes: myLikes,
    toggleLike: toggleLike,
    comments: comments,
    addComment: addComment,
    likeBtnHtml: likeBtnHtml,
    trending: trending
  };
})();
