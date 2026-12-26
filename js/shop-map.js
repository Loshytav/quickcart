// QuickCart shop map: lets a seller drop an exact pin, and shows it to buyers.
// Uses OpenStreetMap through Leaflet, loaded only when a map is needed.
window.qcShopMap = (function () {
  var TOWNS = { "Harare": [-17.8292, 31.0522], "Bulawayo": [-20.1537, 28.5793], "Chitungwiza": [-18.0127, 31.0756], "Mutare": [-18.9707, 32.6709], "Gweru": [-19.4500, 29.8167], "Epworth": [-17.8900, 31.1475], "Kwekwe": [-18.9281, 29.8149], "Kadoma": [-18.3333, 29.9153], "Masvingo": [-20.0637, 30.8277], "Chinhoyi": [-17.3667, 30.2000], "Norton": [-17.8833, 30.7000], "Marondera": [-18.1853, 31.5519], "Ruwa": [-17.8897, 31.2447], "Chegutu": [-18.1302, 30.1407], "Zvishavane": [-20.3267, 30.0665], "Bindura": [-17.3019, 31.3306], "Beitbridge": [-22.2167, 30.0000], "Victoria Falls": [-17.9318, 25.8307], "Hwange": [-18.3645, 26.4981], "Rusape": [-18.5278, 32.1284], "Chiredzi": [-21.0500, 31.6667], "Kariba": [-16.5167, 28.8000], "Karoi": [-16.8100, 29.6925], "Gwanda": [-20.9333, 29.0000], "Shurugwi": [-19.6701, 30.0059], "Plumtree": [-20.4833, 27.8167] };
  var CDN = "https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/";
  var loading = null;

  function load() {
    if (window.L) return Promise.resolve(window.L);
    if (loading) return loading;
    loading = new Promise(function (ok, bad) {
      var css = document.createElement("link"); css.rel = "stylesheet"; css.href = CDN + "leaflet.css"; document.head.appendChild(css);
      var js = document.createElement("script"); js.src = CDN + "leaflet.js";
      js.onload = function () { ok(window.L); };
      js.onerror = function () { loading = null; bad(new Error("Map could not load")); };
      document.head.appendChild(js);
    });
    return loading;
  }
  function make(L, el, view, zoom, opts) {
    var map = L.map(el, Object.assign({ scrollWheelZoom: false }, opts || {})).setView(view, zoom);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(map);
    return map;
  }
  function pin(L) {
    return L.divIcon({ className: "qc-map-pin", iconSize: [40, 50], iconAnchor: [20, 48],
      html: '<svg viewBox="0 0 40 50" width="40" height="50" aria-hidden="true"><path d="M20 49C20 49 37 31 37 18.500A17 17 0 0 0 3 18.500C3 31 20 49 20 49Z" fill="#0FA85C" stroke="#fff" stroke-width="3"/><circle cx="20" cy="18.500" r="6.500" fill="#fff"/></svg>' });
  }
  function directions(lat, lng) { return "https://www.google.com/maps/dir/?api=1&destination=" + lat + "," + lng; }

  // Seller side. onChange(lat, lng) is called when the pin moves.
  async function picker(el, onChange) {
    var L = await load(), marker = null;
    var map = make(L, el, [-19.0, 29.5], 6);
    function set(lat, lng, zoom) {
      lat = +(+lat).toFixed(6); lng = +(+lng).toFixed(6);
      if (!marker) {
        marker = L.marker([lat, lng], { icon: pin(L), draggable: true, title: "Your shop" }).addTo(map);
        marker.on("dragend", function () { var p = marker.getLatLng(); set(p.lat, p.lng); });
      } else marker.setLatLng([lat, lng]);
      if (zoom) map.setView([lat, lng], zoom);
      onChange(lat, lng);
    }
    map.on("click", function (e) { set(e.latlng.lat, e.latlng.lng, Math.max(map.getZoom(), 16)); });
    return {
      set: set,
      clear: function () { if (marker) { map.removeLayer(marker); marker = null; } onChange(null, null); },
      town: function (name) { if (!marker) { var t = TOWNS[name]; map.setView(t || [-19.0, 29.5], t ? 13 : 6); } },
      refresh: function () { map.invalidateSize(); if (marker) map.setView(marker.getLatLng(), Math.max(map.getZoom(), 16)); }
    };
  }
  // Buyer side.
  async function show(el, lat, lng) {
    var L = await load();
    var map = make(L, el, [lat, lng], 16, { dragging: !L.Browser.mobile });
    L.marker([lat, lng], { icon: pin(L), title: "Shop location" }).addTo(map);
    return map;
  }
  return { picker: picker, show: show, directions: directions };
})();
