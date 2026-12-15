// QuickCart location helper — loads the offline country + city dataset and
// provides small utilities for populating selects and formatting labels.
// Data source: js/data/countries.json (249 ISO countries) and
// js/data/cities.json (curated major cities per country; countries without
// a curated list fall back to a free-text city input).
window.qcLocation = (function () {
  var countries = null;
  var cities = null;
  var loadingPromise = null;

  function load() {
    if (loadingPromise) return loadingPromise;
    loadingPromise = Promise.all([
      fetch("js/data/countries.json").then(function (r) { return r.json(); }),
      fetch("js/data/cities.json").then(function (r) { return r.json(); })
    ]).then(function (results) {
      countries = results[0];
      cities = results[1];
      return { countries: countries, cities: cities };
    });
    return loadingPromise;
  }

  // Populate a <select> with every country, alphabetically. Zimbabwe is
  // pinned to the top since it's QuickCart's home market, then a separator,
  // then the rest alphabetically.
  function fillCountrySelect(selectEl, selectedCode) {
    return load().then(function (data) {
      var zw = data.countries.find(function (c) { return c.code === "ZW"; });
      var rest = data.countries.filter(function (c) { return c.code !== "ZW"; });
      var opts = "";
      if (zw) opts += '<option value="ZW">🇿🇼 Zimbabwe</option><option disabled>──────────</option>';
      opts += rest.map(function (c) {
        return '<option value="' + c.code + '">' + c.name + "</option>";
      }).join("");
      selectEl.innerHTML = '<option value="">Select a country…</option>' + opts;
      if (selectedCode) selectEl.value = selectedCode;
    });
  }

  // Populate a <select> (or convert to a free-text input) with cities for a
  // given country code. Returns a promise resolving to true if a curated
  // list was available, false if the country has no curated cities.
  function fillCitySelect(selectEl, countryCode, selectedCity) {
    return load().then(function (data) {
      var list = data.cities[countryCode];
      if (!list || !list.length) {
        selectEl.innerHTML = '<option value="">No curated list — type your city below</option>';
        selectEl.disabled = true;
        return false;
      }
      selectEl.disabled = false;
      selectEl.innerHTML = '<option value="">Select a city…</option>' +
        list.map(function (c) { return '<option value="' + c + '">' + c + "</option>"; }).join("") +
        '<option value="__other__">Other / not listed</option>';
      if (selectedCity) {
        var has = list.indexOf(selectedCity) !== -1;
        selectEl.value = has ? selectedCity : "__other__";
      }
      return true;
    });
  }

  function countryName(code) {
    if (!countries) return code || "";
    var c = countries.find(function (x) { return x.code === code; });
    return c ? c.name : (code || "");
  }

  function flagEmoji(code) {
    if (!code || code.length !== 2) return "";
    var base = 127397;
    return String.fromCodePoint(code.charCodeAt(0) + base, code.charCodeAt(1) + base);
  }

  return {
    load: load,
    fillCountrySelect: fillCountrySelect,
    fillCitySelect: fillCitySelect,
    countryName: countryName,
    flagEmoji: flagEmoji
  };
})();
