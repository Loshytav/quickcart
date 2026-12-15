// QuickCart shared follow helper.
// Exposes window.qcFollows with:
//   counts(client, accountId) -> { follower_count, following_count }
//   isFollowing(client, followerId, followeeId) -> boolean
//   toggle(client, followerId, followeeId, currentlyFollowing) -> { error }
//   followBtnHtml(followeeId, following) -> button markup for a profile header
(function () {
  async function counts(client, accountId) {
    if (!accountId) return { follower_count: 0, following_count: 0 };
    var { data } = await client.from("qc_follow_counts").select("*").eq("account_id", accountId).maybeSingle();
    return data || { follower_count: 0, following_count: 0 };
  }

  async function isFollowing(client, followerId, followeeId) {
    if (!followerId || !followeeId) return false;
    var { data } = await client.from("qc_follows").select("id").eq("follower_id", followerId).eq("followee_id", followeeId).maybeSingle();
    return !!data;
  }

  async function toggle(client, followerId, followeeId, currentlyFollowing) {
    if (currentlyFollowing) {
      return await client.from("qc_follows").delete().eq("follower_id", followerId).eq("followee_id", followeeId);
    }
    return await client.from("qc_follows").insert({ follower_id: followerId, followee_id: followeeId });
  }

  function followBtnHtml(followeeId, following) {
    return '<button type="button" class="qc-btn ' + (following ? "ghost" : "primary") + '" id="qcFollowBtn" data-followee="' + followeeId + '" data-following="' + (following ? "1" : "0") + '">'
      + (following ? "Following" : "+ Follow") + "</button>";
  }

  window.qcFollows = { counts, isFollowing, toggle, followBtnHtml };
})();
