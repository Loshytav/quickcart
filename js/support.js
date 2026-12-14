// QuickCart support bubble — async "send a message" help desk, not live chat.
// Injects a floating bubble + panel on every page that loads this script after supabase-client.js.
(function () {
  var css = "" +
  "#qc-support-bubble{position:fixed;bottom:22px;right:22px;width:58px;height:58px;border-radius:50%;" +
  "background:var(--greenDeep,#0FA85C);color:#fff;border:0;box-shadow:0 8px 24px rgba(11,17,32,.35);" +
  "font-size:26px;cursor:pointer;z-index:200;display:none;align-items:center;justify-content:center}" +
  "#qc-support-bubble.show{display:flex}" +
  "#qc-support-bubble .badge{position:absolute;top:-4px;right:-4px;background:var(--coral,#FF6A4D);color:#fff;" +
  "font-size:11px;font-weight:800;border-radius:99px;min-width:18px;height:18px;display:flex;align-items:center;" +
  "justify-content:center;padding:0 4px;font-family:Inter,sans-serif}" +
  "#qc-support-panel{position:fixed;bottom:90px;right:22px;width:340px;max-width:92vw;max-height:70vh;" +
  "background:#fff;border:2px solid var(--ink,#0B1120);border-radius:16px;box-shadow:0 20px 50px rgba(11,17,32,.4);" +
  "display:none;flex-direction:column;z-index:200;overflow:hidden;font-family:Inter,sans-serif}" +
  "#qc-support-panel.show{display:flex}" +
  "#qc-support-panel .sp-head{background:var(--navy,#0B1120);color:#fff;padding:14px 16px;font-weight:700;" +
  "display:flex;justify-content:space-between;align-items:center;font-family:'Space Grotesk',sans-serif}" +
  "#qc-support-panel .sp-head button{background:none;border:0;color:#fff;font-size:18px;cursor:pointer}" +
  "#qc-support-panel .sp-body{flex:1;overflow:auto;padding:14px 16px;display:flex;flex-direction:column;gap:10px;background:#F7F8F4}" +
  "#qc-support-panel .sp-list-item{background:#fff;border:1px solid #e3e6ec;border-radius:10px;padding:10px 12px;cursor:pointer}" +
  "#qc-support-panel .sp-list-item b{display:block;font-size:13.5px}" +
  "#qc-support-panel .sp-list-item span{font-size:12px;color:#6b7280}" +
  "#qc-support-panel .sp-pill{display:inline-block;font-size:10.5px;font-weight:800;text-transform:uppercase;" +
  "padding:2px 7px;border-radius:99px;margin-top:4px}" +
  "#qc-support-panel .sp-pill.pending{background:#FFF2D9;color:#A15C00}" +
  "#qc-support-panel .sp-pill.answered{background:#D9FBE8;color:#0FA85C}" +
  "#qc-support-panel .sp-pill.resolved,#qc-support-panel .sp-pill.closed{background:#E7E9EF;color:#555}" +
  "#qc-support-panel .bubble{max-width:85%;padding:8px 12px;border-radius:12px;font-size:13.5px}" +
  "#qc-support-panel .bubble.mine{align-self:flex-end;background:var(--greenDeep,#0FA85C);color:#fff}" +
  "#qc-support-panel .bubble.theirs{align-self:flex-start;background:#eef1f6}" +
  "#qc-support-panel .sp-foot{border-top:1px solid #e3e6ec;padding:10px 12px;display:flex;gap:8px}" +
  "#qc-support-panel .sp-foot input,#qc-support-panel .sp-foot textarea{flex:1;border:1px solid #cfd4de;border-radius:99px;" +
  "padding:8px 14px;font:inherit;font-size:13px}" +
  "#qc-support-panel .sp-foot button{background:var(--greenDeep,#0FA85C);color:#fff;border:0;border-radius:99px;" +
  "padding:8px 16px;font-weight:700;font-size:13px;cursor:pointer}" +
  "#qc-support-panel .sp-new{padding:10px 16px;border-bottom:1px solid #e3e6ec;background:#fff}" +
  "#qc-support-panel .sp-new input,#qc-support-panel .sp-new textarea{width:100%;border:1px solid #cfd4de;" +
  "border-radius:8px;padding:8px 10px;font:inherit;font-size:13px;margin-bottom:6px}" +
  "#qc-support-panel .sp-new button{width:100%;background:var(--ink,#0B1120);color:#fff;border:0;border-radius:8px;" +
  "padding:8px;font-weight:700;font-size:13px;cursor:pointer}" +
  "#qc-support-panel .sp-empty{color:#6b7280;font-size:13px;text-align:center;padding:20px 10px}" +
  "#qc-support-panel .sp-back{background:none;border:0;color:#0FA85C;font-weight:700;font-size:12.5px;" +
  "cursor:pointer;padding:0;margin-bottom:4px;text-align:left}";
  var style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  var bubble = document.createElement("button");
  bubble.id = "qc-support-bubble";
  bubble.setAttribute("aria-label", "Support chat");
  bubble.innerHTML = "💬<span class='badge' id='qc-support-badge' style='display:none'></span>";
  document.body.appendChild(bubble);

  var panel = document.createElement("div");
  panel.id = "qc-support-panel";
  panel.innerHTML =
    '<div class="sp-head"><span>Support</span><button id="qc-support-close">✕</button></div>' +
    '<div class="sp-body" id="qc-support-body"><div class="sp-empty">Loading…</div></div>';
  document.body.appendChild(panel);

  function wait(cb) { if (window.qc && window.qc.client) cb(); else setTimeout(function () { wait(cb); }, 100); }
  function escapeHtml(s) { return (s || "").replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function timeAgo(iso) {
    var d = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
    if (d < 60) return "just now";
    if (d < 3600) return Math.floor(d / 60) + "m ago";
    if (d < 86400) return Math.floor(d / 3600) + "h ago";
    return Math.floor(d / 86400) + "d ago";
  }

  var client, me, view = "list"; // list | ticket | new

  function renderNew() {
    document.getElementById("qc-support-body").innerHTML =
      '<button class="sp-back" id="sp-back-btn">← Back</button>' +
      '<div class="sp-new" style="border:0;padding:0">' +
      '<input id="sp-new-subject" placeholder="What\'s this about?" maxlength="200">' +
      '<textarea id="sp-new-message" rows="4" placeholder="Describe your question or issue…"></textarea>' +
      '<button id="sp-new-send">Send to QuickCart support</button></div>';
    document.getElementById("sp-back-btn").onclick = function () { view = "list"; loadList(); };
    document.getElementById("sp-new-send").onclick = async function () {
      var subject = document.getElementById("sp-new-subject").value.trim();
      var msg = document.getElementById("sp-new-message").value.trim();
      if (!subject || !msg) return;
      var { data: ticket, error } = await client.from("qc_support_tickets").insert({ account_id: me.id, subject: subject }).select().single();
      if (error || !ticket) { alert("Couldn't send — try again."); return; }
      await client.from("qc_support_messages").insert({ ticket_id: ticket.id, sender_id: me.id, is_admin: false, content: msg });
      openTicket(ticket.id);
    };
  }

  async function loadList() {
    var body = document.getElementById("qc-support-body");
    body.innerHTML = '<div class="sp-empty">Loading…</div>';
    var { data: tickets } = await client.from("qc_support_tickets").select("*").eq("account_id", me.id).order("last_message_at", { ascending: false });
    tickets = tickets || [];
    updateBadge(tickets);
    body.innerHTML =
      '<button class="sp-new" id="sp-start-new" style="cursor:pointer;text-align:center;font-weight:700;color:var(--greenDeep,#0FA85C);border:1px dashed #0FA85C;border-radius:10px;background:#fff">+ New support message</button>' +
      (tickets.length ? tickets.map(function (t) {
        return '<div class="sp-list-item" data-id="' + t.id + '"><b>' + escapeHtml(t.subject) + '</b>' +
          '<span class="sp-pill ' + t.status + '">' + t.status + '</span> <span>' + timeAgo(t.last_message_at) + '</span></div>';
      }).join("") : '<p class="sp-empty">No support messages yet.</p>');
    document.getElementById("sp-start-new").onclick = function () { view = "new"; renderNew(); };
    body.querySelectorAll(".sp-list-item").forEach(function (el) {
      el.onclick = function () { openTicket(el.dataset.id); };
    });
  }

  async function openTicket(id) {
    view = "ticket";
    var body = document.getElementById("qc-support-body");
    body.innerHTML = '<button class="sp-back" id="sp-back-btn">← Back</button><div id="sp-thread"></div>' +
      '<form class="sp-foot" id="sp-reply-form" style="margin:10px -16px -14px;padding:10px 16px;border-top:1px solid #e3e6ec">' +
      '<input id="sp-reply-input" placeholder="Type a reply…" autocomplete="off" required><button type="submit">Send</button></form>';
    document.getElementById("sp-back-btn").onclick = function () { view = "list"; loadList(); };

    var { data: msgs } = await client.from("qc_support_messages").select("*").eq("ticket_id", id).order("created_at");
    document.getElementById("sp-thread").innerHTML = (msgs || []).map(function (m) {
      return '<div class="bubble ' + (m.is_admin ? "theirs" : "mine") + '">' + escapeHtml(m.content) + '</div>';
    }).join("") || '<p class="sp-empty">No messages yet.</p>';

    document.getElementById("sp-reply-form").onsubmit = async function (e) {
      e.preventDefault();
      var input = document.getElementById("sp-reply-input");
      var text = input.value.trim();
      if (!text) return;
      input.value = "";
      await client.from("qc_support_messages").insert({ ticket_id: id, sender_id: me.id, is_admin: false, content: text });
      openTicket(id);
    };
  }

  function updateBadge(tickets) {
    var answered = tickets.filter(function (t) { return t.status === "answered"; }).length;
    var badge = document.getElementById("qc-support-badge");
    if (answered > 0) { badge.textContent = answered; badge.style.display = "flex"; }
    else badge.style.display = "none";
  }

  bubble.addEventListener("click", function () {
    panel.classList.toggle("show");
    if (panel.classList.contains("show")) { view = "list"; loadList(); }
  });
  document.getElementById("qc-support-close").addEventListener("click", function () { panel.classList.remove("show"); });

  wait(async function () {
    client = window.qc.client;
    var { data: { user } } = await client.auth.getUser();
    if (!user) return; // support bubble only for logged-in users
    me = user;
    var { data: existing } = await client.from("qc_accounts").select("id").eq("id", user.id).maybeSingle();
    if (!existing) await client.from("qc_accounts").insert({ id: user.id, name: (user.user_metadata || {}).full_name || "QuickCart user", surname: "", email: user.email, is_seller: false });
    bubble.classList.add("show");
    var { data: tickets } = await client.from("qc_support_tickets").select("status").eq("account_id", user.id);
    updateBadge(tickets || []);
  });
})();
