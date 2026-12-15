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

  window.qcUpload = { file: file, pickerHtml: pickerHtml, wirePicker: wirePicker, MAX_BYTES: MAX_BYTES };
})();
