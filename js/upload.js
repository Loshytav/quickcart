// QuickCart shared direct-upload helper.
// Exposes window.qcUpload with:
//   file(client, userId, file) -> { url, error } — uploads to the qc-uploads bucket
//     under <userId>/<timestamp>-<safe-filename> and returns its public URL.
//   pickerHtml(id, opts) -> an <input type="file"> + inline preview markup to drop
//     into a form in place of a raw URL text field.
//   wirePicker(client, userId, id, onUploaded) -> wires that input's change event:
//     uploads the chosen file, shows a small progress/preview state, and calls
//     onUploaded(url) once done (onUploaded(null) if the user clears the picker).
(function () {
  var MAX_BYTES = 25 * 1024 * 1024;

  function safeName(name) {
    return (name || "file").replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80);
  }

  async function file(client, userId, f) {
    if (!f) return { url: null, error: null };
    if (f.size > MAX_BYTES) return { url: null, error: new Error("That file is over 25MB — please choose a smaller one.") };
    var path = userId + "/" + Date.now() + "-" + safeName(f.name);
    var { error } = await client.storage.from("qc-uploads").upload(path, f, { cacheControl: "3600", upsert: false });
    if (error) return { url: null, error: error };
    var { data } = client.storage.from("qc-uploads").getPublicUrl(path);
    return { url: data.publicUrl, error: null };
  }

  // Shrinks a picture on the phone before it is sent, so uploads are quick and pages stay light.
  // opts.max: longest side in pixels. opts.square: fit the whole picture into a square (for logos).
  async function shrink(f, opts) {
    var type = (f.type || "").toLowerCase();
    if (type === "image/svg+xml" || (type && type.indexOf("image/") !== 0)) throw new Error("Please choose a photo or picture (JPG or PNG).");
    var url = URL.createObjectURL(f), img = new Image();
    try {
      await new Promise(function (ok, bad) { img.onload = ok; img.onerror = function () { bad(new Error("This picture can't be opened. Please choose a JPG or PNG.")); }; img.src = url; });
      var w = img.naturalWidth, h = img.naturalHeight, c = document.createElement("canvas"), g;
      if (!w || !h) throw new Error("This picture can't be opened. Please choose a JPG or PNG.");
      if (opts.square) {
        var side = Math.min(opts.max, Math.max(w, h)), k = side / Math.max(w, h);
        c.width = c.height = side; g = c.getContext("2d");
        // Fill the space around a wide or tall logo with its own background colour.
        var one = document.createElement("canvas"); one.width = one.height = 1;
        var og = one.getContext("2d"); og.drawImage(img, 0, 0, 1, 1, 0, 0, 1, 1);
        var p = og.getImageData(0, 0, 1, 1).data;
        g.fillStyle = p[3] > 200 ? "rgb(" + p[0] + "," + p[1] + "," + p[2] + ")" : "#fff";
        g.fillRect(0, 0, side, side);
        g.drawImage(img, (side - w * k) / 2, (side - h * k) / 2, w * k, h * k);
      } else {
        var s = Math.min(1, opts.max / Math.max(w, h));
        c.width = Math.round(w * s); c.height = Math.round(h * s); g = c.getContext("2d");
        g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      }
      var blob = await new Promise(function (ok) { c.toBlob(ok, "image/jpeg", opts.quality || 0.85); });
      if (!blob) throw new Error("This picture couldn't be prepared. Please try another one.");
      return new File([blob], (f.name || "picture").replace(/\.[^.]*$/, "") + ".jpg", { type: "image/jpeg" });
    } finally { URL.revokeObjectURL(url); }
  }

  function pickerHtml(id, opts) {
    opts = opts || {};
    var accept = opts.accept || "image/*";
    var label = opts.label || "Add a photo";
    return '<div class="qc-upload-field" id="' + id + 'Wrap">'
      + '<label class="qc-btn ghost" style="cursor:pointer;display:inline-flex" for="' + id + '">' + label
      + '<input type="file" id="' + id + '" accept="' + accept + '" style="display:none">'
      + "</label>"
      + '<span class="qc-upload-status" id="' + id + 'Status" style="margin-left:8px;font-size:13px;color:var(--muted)"></span>'
      + '<div id="' + id + 'Preview" style="margin-top:8px"></div>'
      + "</div>";
  }

  function wirePicker(client, userId, id, onUploaded) {
    var input = document.getElementById(id);
    var status = document.getElementById(id + "Status");
    var preview = document.getElementById(id + "Preview");
    if (!input) return;
    input.addEventListener("change", async function () {
      var f = input.files && input.files[0];
      if (!f) { if (onUploaded) onUploaded(null); return; }
      if (status) status.textContent = "Uploading…";
      var isImage = f.type.indexOf("image/") === 0;
      var isAudio = f.type.indexOf("audio/") === 0;
      var isVideo = f.type.indexOf("video/") === 0;
      var { url, error } = await file(client, userId, f);
      if (error) {
        if (status) status.textContent = error.message || "Upload failed — try again.";
        input.value = "";
        return;
      }
      if (status) status.textContent = "Uploaded";
      if (preview) {
        if (isImage) preview.innerHTML = '<img src="' + url + '" alt="" style="max-width:160px;border-radius:10px;display:block">';
        else if (isAudio) preview.innerHTML = '<audio controls src="' + url + '" style="max-width:260px"></audio>';
        else if (isVideo) preview.innerHTML = '<video controls src="' + url + '" style="max-width:220px;border-radius:10px"></video>';
        else preview.innerHTML = "";
      }
      if (onUploaded) onUploaded(url);
    });
  }

  window.qcUpload = { file: file, shrink: shrink, pickerHtml: pickerHtml, wirePicker: wirePicker, MAX_BYTES: MAX_BYTES };
})();
