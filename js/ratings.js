// QuickCart shared ratings/trust helper.
// Exposes window.qcRatings with:
//   summary(accountId) -> { avg_stars, rating_count } | null
//   starsHtml(avg, count, opts) -> compact star+count markup for cards
//   badgeHtml(avg, count) -> pill badge for headers/profiles
//   myRating(client, raterId, rateeId, direction) -> existing rating row or null
//   submit(client, {rater_id, ratee_id, store_id, direction, stars, comment}) -> {error}
//   openModal(opts) -> shows a lightweight rating modal, opts.onSubmit(stars, comment)
(function () {
  function starsHtml(avg, count, opts) {
    opts = opts || {};
    if (!count) return opts.emptyText !== false ? '<span class="qc-rating-badge qc-rating-empty">No ratings yet</span>' : "";
    var full = Math.round(avg);
    var stars = "";
    for (var i = 1; i <= 5; i++) stars += i <= full ? "★" : "☆";
    return '<span class="qc-stars" title="' + avg + ' out of 5 (' + count + ' rating' + (count === 1 ? "" : "s") + ')">'
      + '<span class="qc-stars-glyphs">' + stars + "</span>"
      + '<span class="qc-stars-num">' + avg + '</span>'
      + '<span class="qc-stars-count">(' + count + ")</span>"
      + "</span>";
  }

  function badgeHtml(avg, count) {
    if (!count) return '<span class="qc-rating-badge">New — no ratings yet</span>';
    var tier = avg >= 4.5 ? "trust-high" : avg >= 3.5 ? "trust-mid" : "trust-low";
    return '<span class="qc-rating-badge ' + tier + '">★ ' + avg + ' · ' + count + " rating" + (count === 1 ? "" : "s") + "</span>";
  }

  async function summary(client, accountId) {
    if (!accountId) return null;
    var { data } = await client.from("qc_rating_summary").select("*").eq("account_id", accountId).maybeSingle();
    return data || { avg_stars: null, rating_count: 0 };
  }

  async function myRating(client, raterId, rateeId, direction) {
    if (!raterId || !rateeId) return null;
    var { data } = await client.from("qc_ratings").select("*")
      .eq("rater_id", raterId).eq("ratee_id", rateeId).eq("direction", direction).maybeSingle();
    return data || null;
  }

  async function submit(client, payload) {
    return await client.from("qc_ratings").upsert(payload, { onConflict: "rater_id,ratee_id,direction" });
  }

  function openModal(opts) {
    opts = opts || {};
    var existing = document.getElementById("qcRatingModal");
    if (existing) existing.remove();

    var wrap = document.createElement("div");
    wrap.id = "qcRatingModal";
    wrap.className = "qc-modal-overlay";
    wrap.innerHTML =
      '<div class="modal-box" style="max-width:380px">'
      + '<h3 style="margin:0 0 4px">' + (opts.title || "Leave a rating") + "</h3>"
      + '<p class="qc-note" style="margin:0 0 16px">' + (opts.subtitle || "") + "</p>"
      + '<div class="qc-star-picker" id="qcStarPicker">'
      + [1, 2, 3, 4, 5].map(function (n) { return '<button type="button" class="qc-star-pick" data-star="' + n + '">☆</button>'; }).join("")
      + "</div>"
      + '<textarea class="qc-textarea" id="qcRatingComment" placeholder="Optional comment — how did it go?" style="margin-top:12px;width:100%;min-height:72px"></textarea>'
      + '<div style="display:flex;gap:10px;margin-top:16px">'
      + '<button class="qc-btn ghost" id="qcRatingCancel" style="flex:1;justify-content:center">Cancel</button>'
      + '<button class="qc-btn primary" id="qcRatingSave" style="flex:1;justify-content:center">Submit rating</button>'
      + "</div>"
      + '<p class="qc-note" id="qcRatingMsg" style="margin-top:10px"></p>'
      + "</div>";
    document.body.appendChild(wrap);

    var picked = opts.initialStars || 0;
    var picker = document.getElementById("qcStarPicker");
    function render() {
      Array.prototype.forEach.call(picker.children, function (btn, i) {
        btn.textContent = i < picked ? "★" : "☆";
        btn.classList.toggle("on", i < picked);
      });
    }
    render();
    if (opts.initialComment) document.getElementById("qcRatingComment").value = opts.initialComment;

    picker.addEventListener("click", function (e) {
      var btn = e.target.closest(".qc-star-pick");
      if (!btn) return;
      picked = parseInt(btn.dataset.star, 10);
      render();
    });

    function close() { wrap.remove(); }
    document.getElementById("qcRatingCancel").addEventListener("click", close);
    wrap.addEventListener("click", function (e) { if (e.target === wrap) close(); });

    document.getElementById("qcRatingSave").addEventListener("click", async function () {
      var msg = document.getElementById("qcRatingMsg");
      if (!picked) { msg.textContent = "Please pick a star rating."; return; }
      msg.textContent = "Saving…";
      var comment = document.getElementById("qcRatingComment").value.trim();
      try {
        await opts.onSubmit(picked, comment);
        close();
        if (opts.onDone) opts.onDone();
      } catch (err) {
        msg.textContent = (err && err.message) || "Couldn't save your rating.";
      }
    });
  }

  window.qcRatings = { starsHtml: starsHtml, badgeHtml: badgeHtml, summary: summary, myRating: myRating, submit: submit, openModal: openModal };
})();
