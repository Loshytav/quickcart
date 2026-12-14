// QuickCart lightweight analytics — fire-and-forget event logging.
(function () {
  function wait(cb) { if (window.qc && window.qc.client) cb(); else setTimeout(function () { wait(cb); }, 100); }
  window.qcTrack = function (kind, opts) {
    wait(function () {
      window.qc.client.from("qc_events").insert({
        kind: kind,
        store_id: (opts && opts.storeId) || null,
        product_id: (opts && opts.productId) || null
      }).then(function(){}, function(){});
    });
  };
})();
