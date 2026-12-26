// QuickCart shared "Report" modal, Facebook-style: pick a category, optionally add
// details, submit. Exposes window.qcReport with:
//   openModal(client, { targetType: 'post'|'profile'|'store', targetId, storeId, title }) -> void
// Writes to qc_reports with target_type set and the matching id column populated.
(function () {
  var CATEGORIES = [
    "Scam or fraud — took payment, never delivered",
    "Fake, stolen, or counterfeit products",
    "Abusive, threatening, or harassing messages",
    "Spam or misleading content",
    "Impersonating another business or person",
    "Inappropriate or offensive content",
    "Other"
  ];

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }

  function openModal(client, opts) {
    opts = opts || {};
    var existing = document.getElementById("qcReportModal");
    if (existing) existing.remove();

    var wrap = document.createElement("div");
    wrap.id = "qcReportModal";
    wrap.className = "qc-modal-overlay";
    wrap.innerHTML =
      '<div class="modal-box" style="max-width:420px">'
      + '<h3 style="margin:0 0 4px">' + esc(opts.title || "Report") + "</h3>"
      + '<p class="qc-note" style="margin:0 0 14px">Tell us what\'s wrong. Reports go to the QuickCart admin team for review.</p>'
      + '<div class="qc-field"><label>Category *</label><select class="qc-select" id="qcReportReason">'
      + '<option value="">Choose a reason</option>'
      + CATEGORIES.map(function (c) { return '<option>' + c + '</option>'; }).join("")
      + "</select></div>"
      + '<div class="qc-field"><label>Details (optional)</label><textarea class="qc-textarea" id="qcReportDetails" placeholder="Anything else that would help us review this"></textarea></div>'
      + '<div style="display:flex;gap:10px;margin-top:16px">'
      + '<button class="qc-btn ghost" id="qcReportCancel" style="flex:1;justify-content:center">Cancel</button>'
      + '<button class="qc-btn coral" id="qcReportSubmit" style="flex:1;justify-content:center">Submit report</button>'
      + "</div>"
      + '<p class="qc-note" id="qcReportMsg" style="margin-top:10px"></p>'
      + "</div>";
    document.body.appendChild(wrap);

    document.getElementById("qcReportCancel").onclick = function () { wrap.remove(); };
    wrap.addEventListener("click", function (e) { if (e.target === wrap) wrap.remove(); });

    document.getElementById("qcReportSubmit").onclick = async function () {
      var reason = document.getElementById("qcReportReason").value;
      var msg = document.getElementById("qcReportMsg");
      if (!reason) { msg.textContent = "Please choose a category."; return; }
      msg.textContent = "Submitting…";

      var { data: { user } } = await client.auth.getUser();
      if (!user) { msg.textContent = "Please log in first to file a report."; return; }

      var payload = {
        reporter_id: user.id,
        reason: reason,
        details: document.getElementById("qcReportDetails").value.trim() || null,
        target_type: opts.targetType || "store",
        store_id: opts.storeId || null,
        post_id: opts.targetType === "post" ? opts.targetId : null,
        reported_account_id: opts.targetType === "profile" ? opts.targetId : null
      };
      var { error } = await client.from("qc_reports").insert(payload);
      if (error) { msg.textContent = "Something went wrong — please try again."; return; }
      wrap.innerHTML = '<div class="modal-box" style="max-width:420px"><h3 style="margin:0 0 8px">Report received</h3><p class="qc-note">Thank you — our admin team will review this and take action if needed.</p><button class="qc-btn primary" id="qcReportDone" style="margin-top:14px">Done</button></div>';
      document.getElementById("qcReportDone").onclick = function () { wrap.remove(); };
    };
  }

  window.qcReport = { openModal: openModal, CATEGORIES: CATEGORIES };
})();
