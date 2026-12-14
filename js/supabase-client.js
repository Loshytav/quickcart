// QuickCart Supabase client — shared across every page.
// Public URL + publishable (anon) key: safe to expose client-side; all writes are gated by RLS policies.
(function () {
  const SUPABASE_URL = "https://eaaiccgguqkylgsufdjf.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_0Nj5DiAJoUoRSnCGvnuOZQ_34tknJ4w";

  function init() {
    if (!window.supabase) { console.error("Supabase JS library not loaded"); return; }
    window.qc = window.qc || {};
    window.qc.client = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }

  if (window.supabase) init();
  else {
    var s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js";
    s.onload = init;
    document.head.appendChild(s);
  }
})();
