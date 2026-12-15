// QuickCart support bubble — AI shopping assistant first, with automatic
// hand-off into the human support-ticket inbox (admin.html) when the AI
// can't help. Injects a floating bubble + panel on every page that loads
// this script after supabase-client.js.
(function () {
  var FN_URL = "https://eaaiccgguqkylgsufdjf.functions.supabase.co/ai-assistant";
  var FN_ANON_KEY = "sb_publishable_0Nj5DiAJoUoRSnCGvnuOZQ_34tknJ4w";

  var css = "" +
  "#qc-support-bubble{position:fixed;bottom:22px;right:22px;width:58px;height:58px;border-radius:50%;" +
  "background:var(--greenDeep,#0FA85C);color:#fff;border:0;box-shadow:0 8px 24px rgba(11,17,32,.35);" +
  "font-size:26px;cursor:pointer;z-index:200;display:none;align-items:center;justify-content:center;transition:transform .2s}" +
  "#qc-support-bubble.show{display:flex}" +
  "#qc-support-bubble:hover{transform:translateY(-3px)}" +
  "#qc-support-bubble .badge{position:absolute;top:-4px;right:-4px;background:var(--coral,#FF6A4D);color:#fff;" +
  "font-size:11px;font-weight:800;border-radius:99px;min-width:18px;height:18px;display:flex;align-items:center;" +
  "justify-content:center;padding:0 4px;font-family:Inter,sans-serif}" +
  "#qc-support-panel{position:fixed;bottom:90px;right:22px;width:360px;max-width:92vw;max-height:72vh;" +
  "background:var(--surface,#fff);border:1px solid var(--border-soft,#e3e6ec);border-radius:18px;box-shadow:0 20px 50px rgba(11,17,32,.4);" +
  "display:none;flex-direction:column;z-index:200;overflow:hidden;font-family:Inter,sans-serif}" +
  "#qc-support-panel.show{display:flex}" +
  "#qc-support-panel .sp-head{background:var(--navy,#0B1120);color:#fff;padding:14px 16px;font-weight:700;" +
  "display:flex;justify-content:space-between;align-items:center;font-family:'Space Grotesk',sans-serif}" +
  "#qc-support-panel .sp-head .sp-tabs{display:flex;gap:6px;font-size:12px}" +
  "#qc-support-panel .sp-head .sp-tab{background:rgba(255,255,255,.1);border:0;color:#C7CEDD;border-radius:99px;padding:5px 10px;cursor:pointer;font-weight:700}" +
  "#qc-support-panel .sp-head .sp-tab.on{background:var(--greenDeep,#0FA85C);color:#fff}" +
  "#qc-support-panel .sp-head button.close{background:none;border:0;color:#fff;font-size:18px;cursor:pointer}" +
  "#qc-support-panel .sp-body{flex:1;overflow:auto;padding:14px 16px;display:flex;flex-direction:column;gap:10px;background:var(--surface-sunken,#F7F8F4)}" +
  "#qc-support-panel .sp-list-item{background:var(--surface,#fff);border:1px solid var(--border-soft,#e3e6ec);border-radius:10px;padding:10px 12px;cursor:pointer}" +
  "#qc-support-panel .sp-list-item b{display:block;font-size:13.5px;color:var(--text,#111)}" +
  "#qc-support-panel .sp-list-item span{font-size:12px;color:var(--text-muted,#6b7280)}" +
  "#qc-support-panel .sp-pill{display:inline-block;font-size:10.5px;font-weight:800;text-transform:uppercase;" +
  "padding:2px 7px;border-radius:99px;margin-top:4px}" +
  "#qc-support-panel .sp-pill.pending{background:#FFF2D9;color:#A15C00}" +
  "#qc-support-panel .sp-pill.answered{background:#D9FBE8;color:#0FA85C}" +
  "#qc-support-panel .sp-pill.resolved,#qc-support-panel .sp-pill.closed{background:#E7E9EF;color:#555}" +
  "#qc-support-panel .bubble{max-width:85%;padding:8px 12px;border-radius:12px;font-size:13.5px;white-space:pre-wrap}" +
  "#qc-support-panel .bubble.mine{align-self:flex-end;background:var(--greenDeep,#0FA85C);color:#fff}" +
  "#qc-support-panel .bubble.theirs{align-self:flex-start;background:var(--surface-sunken,#eef1f6);color:var(--text,#111)}" +
  "#qc-support-panel .bubble.ai{align-self:flex-start;background:var(--greenPale,#E3F7EC);color:var(--text,#111);border:1px solid rgba(15,168,92,.25)}" +
  "#qc-support-panel .bubble.sys{align-self:center;background:none;color:var(--text-muted,#6b7280);font-size:12px;font-style:italic}" +
  "#qc-support-panel .typing{align-self:flex-start;color:var(--text-muted,#6b7280);font-size:13px;padding:4px 12px}" +
  "#qc-support-panel .sp-foot{border-top:1px solid var(--border-soft,#e3e6ec);padding:10px 12px;display:flex;gap:8px}" +
  "#qc-support-panel .sp-foot input,#qc-support-panel .sp-foot textarea{flex:1;border:1px solid var(--border-soft,#cfd4de);border-radius:99px;" +
  "padding:8px 14px;font:inherit;font-size:13px;background:var(--surface,#fff);color:var(--text,#111)}" +
  "#qc-support-panel .sp-foot button{background:var(--greenDeep,#0FA85C);color:#fff;border:0;border-radius:99px;" +
  "padding:8px 16px;font-weight:700;font-size:13px;cursor:pointer}" +
  "#qc-support-panel .sp-new{padding:10px 16px;border-bottom:1px solid var(--border-soft,#e3e6ec);background:var(--surface,#fff)}" +
  "#qc-support-panel .sp-new input,#qc-support-panel .sp-new textarea{width:100%;border:1px solid var(--border-soft,#cfd4de);" +
  "border-radius:8px;padding:8px 10px;font:inherit;font-size:13px;margin-bottom:6px;background:var(--surface,#fff);color:var(--text,#111)}" +
  "#qc-support-panel .sp-new button{width:100%;background:var(--navy,#0B1120);color:#fff;border:0;border-radius:8px;" +
  "padding:8px;font-weight:700;font-size:13px;cursor:pointer}" +
  "#qc-support-panel .sp-empty{color:var(--text-muted,#6b7280);font-size:13px;text-align:center;padding:20px 10px}" +
  "#qc-support-panel .sp-back{background:none;border:0;color:#0FA85C;font-weight:700;font-size:12.5px;" +
  "cursor:pointer;padding:0;margin-bottom:4px;text-align:left}" +
  "#qc-support-panel .sp-escalate{align-self:center;background:var(--coral,#FF6A4D);color:#fff;border:0;border-radius:99px;" +
  "padding:7px 16px;font-size:12.5px;font-weight:700;cursor:pointer;margin-top:4px}";
  var style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  var bubble = document.createElement("button");
  bubble.id = "qc-support-bubble";
  bubble.setAttribute("aria-label", "QuickCart assistant");
  bubble.innerHTML = "💬<span class='badge' id='qc-support-badge' style='display:none'></span>";
  document.body.appendChild(bubble);

  var panel = document.createElement("div");
  panel.id = "qc-support-panel";
  panel.innerHTML =
    '<div class="sp-head"><div class="sp-tabs"><button class="sp-tab on" id="tabAi">✨ Ask AI</button><button class="sp-tab" id="tabTickets">My tickets</button></div><button class="close" id="qc-support-close">✕</button></div>' +
    '<div class="sp-body" id="qc-support-body"><div class="sp-empty">Loading…</div></div>';
  document.body.appendChild(panel);

  function wait(cb) { if (window.qc && window.qc.client) cb(); else setTimeout(function () { wait(cb); }, 100); }
  function escapeHtml(s) { return (s || "").replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  // Turns markdown-style links the AI writes (e.g. "[Leona's Kitchen](/store.html?slug=leonas-kitchen)"
  // or a bare "(/store.html?slug=...)") into real clickable links, after escaping the rest of the text.
  function linkifyAi(s) {
    var escaped = escapeHtml(s || "");
    escaped = escaped.replace(/\[([^\]]+)\]\((\/[a-zA-Z0-9_\-./?=&]+)\)/g, function (_, label, url) {
      return '<a href="' + url + '" style="color:var(--greenDeep,#0FA85C);font-weight:700">' + label + '</a>';
    });
    escaped = escaped.replace(/\((\/[a-zA-Z0-9_\-./?=&]+)\)/g, function (_, url) {
      return '(<a href="' + url + '" style="color:var(--greenDeep,#0FA85C);font-weight:700">view</a>)';
    });
    return escaped;
  }
  function timeAgo(iso) {
    var d = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
    if (d < 60) return "just now";
    if (d < 3600) return Math.floor(d / 60) + "m ago";
    if (d < 86400) return Math.floor(d / 3600) + "h ago";
    return Math.floor(d / 86400) + "d ago";
  }

  var client, me, tab = "ai"; // ai | tickets
  var ticketView = "list"; // list | ticket | new
  var aiHistory = []; // [{role:'user'|'assistant', content}]

  // ---------------- AI assistant tab ----------------
  function renderAi() {
    var body = document.getElementById("qc-support-body");
    body.innerHTML =
      '<div id="aiThread" style="display:flex;flex-direction:column;gap:10px">' +
      (aiHistory.length ? "" : '<div class="bubble ai">Hi! I\'m the QuickCart assistant 👋 Ask me to help you find a product or store, or anything about how QuickCart works.</div>') +
      '</div>' +
      '<form class="sp-foot" id="aiForm" style="margin:10px -16px -14px;padding:10px 16px;border-top:1px solid var(--border-soft,#e3e6ec)">' +
      '<input id="aiInput" placeholder="Ask about products, stores, how it works…" autocomplete="off" required><button type="submit">Send</button></form>';
    renderAiThread();
    document.getElementById("aiForm").addEventListener("submit", onAiSubmit);
  }

  function renderAiThread() {
    var thread = document.getElementById("aiThread");
    if (!thread) return;
    thread.innerHTML = (aiHistory.length ? "" : '<div class="bubble ai">Hi! I\'m the QuickCart assistant 👋 Ask me to help you find a product or store, or anything about how QuickCart works.</div>') +
      aiHistory.map(function (m) {
        if (m.role === "user") return '<div class="bubble mine">' + escapeHtml(m.content) + '</div>';
        if (m.role === "sys") return '<div class="bubble sys">' + escapeHtml(m.content) + '</div>';
        return '<div class="bubble ai">' + linkifyAi(m.content) + '</div>';
      }).join("");
    var body = document.getElementById("qc-support-body");
    if (body) body.scrollTop = 999999;
  }

  async function onAiSubmit(e) {
    e.preventDefault();
    var input = document.getElementById("aiInput");
    var text = input.value.trim();
    if (!text || !FN_URL) return;
    input.value = "";
    aiHistory.push({ role: "user", content: text });
    renderAiThread();

    var thread = document.getElementById("aiThread");
    var typing = document.createElement("div");
    typing.className = "typing";
    typing.textContent = "Thinking…";
    thread.appendChild(typing);
    document.getElementById("qc-support-body").scrollTop = 999999;

    try {
      var resp = await fetch(FN_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + FN_ANON_KEY, "apikey": FN_ANON_KEY },
        body: JSON.stringify({ message: text, history: aiHistory.filter(function (m) { return m.role !== "sys"; }).slice(0, -1) })
      });
      var data = await resp.json();
      typing.remove();

      if (data.reply) {
        aiHistory.push({ role: "assistant", content: data.reply });
      }
      if (data.escalate) {
        aiHistory.push({ role: "sys", content: "I've flagged this for the QuickCart team — tap below to send it to a human." });
        renderAiThread();
        var thread2 = document.getElementById("aiThread");
        var btn = document.createElement("button");
        btn.className = "sp-escalate";
        btn.textContent = me ? "Send this to the QuickCart team" : "Log in to send this to the team";
        btn.onclick = function () { escalateToHuman(); };
        thread2.appendChild(btn);
        document.getElementById("qc-support-body").scrollTop = 999999;
        return;
      }
      renderAiThread();
    } catch (err) {
      typing.remove();
      aiHistory.push({ role: "sys", content: "Couldn't reach the assistant — try again, or switch to My tickets to message the team directly." });
      renderAiThread();
    }
  }

  async function escalateToHuman() {
    if (!me) { alert("Please log in first so the team can reply to you."); location.href = "seller-login.html"; return; }
    var transcript = aiHistory.filter(function (m) { return m.role !== "sys"; })
      .map(function (m) { return (m.role === "user" ? "Visitor: " : "AI: ") + m.content; }).join("\n\n");
    var subjectSeed = (aiHistory.find(function (m) { return m.role === "user"; }) || {}).content || "AI chat escalation";
    var { data: ticket, error } = await client.from("qc_support_tickets")
      .insert({ account_id: me.id, subject: subjectSeed.slice(0, 80) })
      .select().single();
    if (error || !ticket) { alert("Couldn't send to the team — try again."); return; }
    await client.from("qc_support_messages").insert({
      ticket_id: ticket.id, sender_id: me.id, is_admin: false,
      content: "(Escalated from AI chat)\n\n" + transcript
    });
    tab = "tickets"; ticketView = "ticket";
    setTab("tickets");
    openTicket(ticket.id);
  }

  // ---------------- Human tickets tab ----------------
  function renderNew() {
    document.getElementById("qc-support-body").innerHTML =
      '<button class="sp-back" id="sp-back-btn">← Back</button>' +
      '<div class="sp-new" style="border:0;padding:0">' +
      '<input id="sp-new-subject" placeholder="What\'s this about?" maxlength="200">' +
      '<textarea id="sp-new-message" rows="4" placeholder="Describe your question or issue…"></textarea>' +
      '<button id="sp-new-send">Send to QuickCart support</button></div>';
    document.getElementById("sp-back-btn").onclick = function () { ticketView = "list"; loadTicketList(); };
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

  async function loadTicketList() {
    var body = document.getElementById("qc-support-body");
    body.innerHTML = '<div class="sp-empty">Loading…</div>';
    if (!me) { body.innerHTML = '<p class="sp-empty">Log in to view and send support messages.</p>'; return; }
    var { data: tickets } = await client.from("qc_support_tickets").select("*").eq("account_id", me.id).order("last_message_at", { ascending: false });
    tickets = tickets || [];
    updateBadge(tickets);
    body.innerHTML =
      '<button class="sp-new" id="sp-start-new" style="cursor:pointer;text-align:center;font-weight:700;color:var(--greenDeep,#0FA85C);border:1px dashed #0FA85C;border-radius:10px;background:var(--surface,#fff)">+ New support message</button>' +
      (tickets.length ? tickets.map(function (t) {
        return '<div class="sp-list-item" data-id="' + t.id + '"><b>' + escapeHtml(t.subject) + '</b>' +
          '<span class="sp-pill ' + t.status + '">' + t.status + '</span> <span>' + timeAgo(t.last_message_at) + '</span></div>';
      }).join("") : '<p class="sp-empty">No support messages yet.</p>');
    document.getElementById("sp-start-new").onclick = function () { ticketView = "new"; renderNew(); };
    body.querySelectorAll(".sp-list-item").forEach(function (el) {
      el.onclick = function () { openTicket(el.dataset.id); };
    });
  }

  async function openTicket(id) {
    ticketView = "ticket";
    var body = document.getElementById("qc-support-body");
    body.innerHTML = '<button class="sp-back" id="sp-back-btn">← Back</button><div id="sp-thread"></div>' +
      '<form class="sp-foot" id="sp-reply-form" style="margin:10px -16px -14px;padding:10px 16px;border-top:1px solid var(--border-soft,#e3e6ec)">' +
      '<input id="sp-reply-input" placeholder="Type a reply…" autocomplete="off" required><button type="submit">Send</button></form>';
    document.getElementById("sp-back-btn").onclick = function () { ticketView = "list"; loadTicketList(); };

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
    var answered = (tickets || []).filter(function (t) { return t.status === "answered"; }).length;
    var badge = document.getElementById("qc-support-badge");
    if (answered > 0) { badge.textContent = answered; badge.style.display = "flex"; }
    else badge.style.display = "none";
  }

  function setTab(name) {
    tab = name;
    document.getElementById("tabAi").classList.toggle("on", tab === "ai");
    document.getElementById("tabTickets").classList.toggle("on", tab === "tickets");
    if (tab === "ai") renderAi();
    else { ticketView = "list"; loadTicketList(); }
  }

  document.getElementById("tabAi").addEventListener("click", function () { setTab("ai"); });
  document.getElementById("tabTickets").addEventListener("click", function () { setTab("tickets"); });

  bubble.addEventListener("click", function () {
    panel.classList.toggle("show");
    if (panel.classList.contains("show")) setTab(tab);
  });
  document.getElementById("qc-support-close").addEventListener("click", function () { panel.classList.remove("show"); });

  wait(async function () {
    client = window.qc.client;
    bubble.classList.add("show"); // AI chat works for everyone, logged in or not

    var { data: { user } } = await client.auth.getUser();
    if (user) {
      me = user;
      var { data: existing } = await client.from("qc_accounts").select("id").eq("id", user.id).maybeSingle();
      if (!existing) await client.from("qc_accounts").insert({ id: user.id, name: (user.user_metadata || {}).full_name || "QuickCart user", surname: "", email: user.email, is_seller: false });
      var { data: tickets } = await client.from("qc_support_tickets").select("status").eq("account_id", user.id);
      updateBadge(tickets || []);
    }
  });
})();
