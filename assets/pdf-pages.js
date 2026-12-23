/* NinaTools PDF page tools: Rotate / Delete / Reorder.
   The selected PDF is read and processed entirely in this browser tab
   (pdf.js for previews, pdf-lib for the output file). The file is never
   uploaded to NinaTools or any other server by this code. Only the
   software libraries are loaded from a public CDN. */
(function () {
  "use strict";
  var mode = document.body.getAttribute("data-pdf-tool"); // rotate | delete | reorder
  if (!mode) return;

  var fileInput = document.getElementById("pdf-file");
  var uploadArea = document.getElementById("upload-area");
  var statusEl = document.getElementById("pdf-status");
  var summaryEl = document.getElementById("pdf-summary");
  var gridEl = document.getElementById("pdf-grid");
  var controlsEl = document.getElementById("pdf-controls");
  var downloadBtn = document.getElementById("pdf-download");
  var clearBtn = document.getElementById("pdf-clear");

  var state = {
    fileName: "",
    bytes: null,        // Uint8Array copy of the original file
    pageCount: 0,
    selected: new Set(),   // rotate mode
    rotations: {},         // rotate mode: pageIndex -> added degrees
    deleted: new Set(),    // delete mode
    order: []              // reorder mode: array of original page indexes
  };
  // Exposed for automated QA checks; contains no file contents.
  window.__ntPdfState = state;

  if (window.pdfjsLib) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc =
      "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  }

  function setStatus(message, isError) {
    statusEl.textContent = message || "";
    statusEl.className = "bc-status" + (isError ? " error" : "");
  }
  function baseName() {
    return (state.fileName || "document.pdf").replace(/\.pdf$/i, "");
  }
  function friendlyError(err) {
    var msg = (err && err.message) ? err.message : String(err || "");
    if (/encrypt|password/i.test(msg)) {
      return "This PDF is encrypted or password-protected, so it cannot be processed here. " +
        "If you have permission, open it in a PDF reader, save an unprotected copy, and try that copy. " +
        "NinaTools never asks for your PDF password.";
    }
    if (/invalid|corrupt|missing|header|xref|trailer/i.test(msg)) {
      return "This file could not be read as a valid PDF. It may be damaged or not a real PDF. " +
        "Try opening it in a PDF reader first, then choose the file again.";
    }
    return "Something went wrong while processing this PDF (" + msg + "). " +
      "Try a different file, or open the original in a PDF reader to check it is not damaged or protected.";
  }

  function reset() {
    state.fileName = ""; state.bytes = null; state.pageCount = 0;
    state.selected = new Set(); state.rotations = {}; state.deleted = new Set(); state.order = [];
    gridEl.innerHTML = ""; summaryEl.hidden = true; summaryEl.textContent = "";
    controlsEl.hidden = true; downloadBtn.disabled = true;
    fileInput.value = ""; setStatus("");
  }
  clearBtn.addEventListener("click", reset);

  async function loadFile(file) {
    reset();
    if (!file) return;
    if (!/\.pdf$/i.test(file.name) && file.type !== "application/pdf") {
      setStatus("Please choose a PDF file. The file you selected does not look like a PDF.", true);
      return;
    }
    if (!window.pdfjsLib || !window.PDFLib) {
      setStatus("The free PDF libraries could not be loaded, so the tool cannot start. " +
        "Check your internet connection, reload the page, and try again. Your file has not been sent anywhere.", true);
      return;
    }
    setStatus("Reading your PDF in this browser tab…");
    try {
      var buffer = await file.arrayBuffer();
      var bytes = new Uint8Array(buffer);
      var header = String.fromCharCode.apply(null, Array.from(bytes.slice(0, 5)));
      if (header.indexOf("%PDF-") !== 0) {
        setStatus("This file does not start like a real PDF, so it cannot be processed. Please choose a valid PDF file.", true);
        return;
      }
      state.bytes = bytes;
      state.fileName = file.name;
      var pdf = await window.pdfjsLib.getDocument({ data: bytes.slice() }).promise;
      state.pageCount = pdf.numPages;
      state.order = Array.from({ length: state.pageCount }, function (_, i) { return i; });
      controlsEl.hidden = false;
      summaryEl.hidden = false;
      await renderThumbnails(pdf);
      updateSummary();
      setStatus("Loaded “" + file.name + "” — " + state.pageCount +
        (state.pageCount === 1 ? " page" : " pages") + ". Your file stays on this device.");
    } catch (err) {
      state.bytes = null; state.pageCount = 0;
      setStatus(friendlyError(err), true);
    }
  }

  fileInput.addEventListener("change", function () { loadFile(fileInput.files[0]); });
  ["dragenter", "dragover"].forEach(function (ev) {
    uploadArea.addEventListener(ev, function (e) { e.preventDefault(); uploadArea.classList.add("drag"); });
  });
  ["dragleave", "drop"].forEach(function (ev) {
    uploadArea.addEventListener(ev, function (e) { e.preventDefault(); uploadArea.classList.remove("drag"); });
  });
  uploadArea.addEventListener("drop", function (e) {
    var file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) loadFile(file);
  });

  async function renderThumbnails(pdf) {
    gridEl.innerHTML = "";
    var indexes = mode === "reorder" ? state.order : state.order.slice();
    for (var pos = 0; pos < indexes.length; pos++) {
      var index = indexes[pos];
      var page = await pdf.getPage(index + 1);
      var viewport = page.getViewport({ scale: 0.4 });
      var canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      canvas.setAttribute("role", "img");
      canvas.setAttribute("aria-label", "Preview of page " + (index + 1));
      await page.render({ canvasContext: canvas.getContext("2d"), viewport: viewport }).promise;
      gridEl.appendChild(buildCard(index, canvas));
    }
    refreshCards();
  }

  function buildCard(index, canvas) {
    var card = document.createElement("div");
    card.className = "bc-page";
    card.dataset.index = String(index);
    card.appendChild(canvas);

    var label = document.createElement("div");
    label.className = "bc-pagelabel";
    label.textContent = "Page " + (index + 1);
    card.appendChild(label);

    var badge = document.createElement("span");
    badge.className = "bc-badge";
    card.appendChild(badge);

    var controls = document.createElement("div");
    controls.className = "bc-page-controls";
    card.appendChild(controls);

    if (mode === "rotate") {
      var checkLabel = document.createElement("label");
      checkLabel.className = "bc-check";
      var check = document.createElement("input");
      check.type = "checkbox";
      check.setAttribute("aria-label", "Select page " + (index + 1) + " for rotation");
      check.addEventListener("change", function () {
        if (check.checked) state.selected.add(index); else state.selected.delete(index);
        refreshCards(); updateSummary();
      });
      checkLabel.appendChild(check);
      checkLabel.appendChild(document.createTextNode("Select"));
      card.appendChild(checkLabel);
      controls.appendChild(smallButton("⟲ 90°", "Rotate page " + (index + 1) + " left 90 degrees", function () { addRotation([index], -90); }));
      controls.appendChild(smallButton("⟳ 90°", "Rotate page " + (index + 1) + " right 90 degrees", function () { addRotation([index], 90); }));
    }

    if (mode === "delete") {
      var delLabel = document.createElement("label");
      delLabel.className = "bc-check";
      var delCheck = document.createElement("input");
      delCheck.type = "checkbox";
      delCheck.setAttribute("aria-label", "Mark page " + (index + 1) + " for deletion");
      delCheck.addEventListener("change", function () {
        if (delCheck.checked) state.deleted.add(index); else state.deleted.delete(index);
        refreshCards(); updateSummary();
      });
      delLabel.appendChild(delCheck);
      delLabel.appendChild(document.createTextNode("Delete this page"));
      card.appendChild(delLabel);
    }

    if (mode === "reorder") {
      card.draggable = true;
      card.addEventListener("dragstart", function (e) {
        card.classList.add("dragging");
        e.dataTransfer.setData("text/plain", String(index));
        e.dataTransfer.effectAllowed = "move";
      });
      card.addEventListener("dragend", function () { card.classList.remove("dragging"); });
      card.addEventListener("dragover", function (e) { e.preventDefault(); e.dataTransfer.dropEffect = "move"; });
      card.addEventListener("drop", function (e) {
        e.preventDefault();
        var dragged = parseInt(e.dataTransfer.getData("text/plain"), 10);
        movePage(dragged, state.order.indexOf(index));
      });
      controls.appendChild(smallButton("← Move earlier", "Move page " + (index + 1) + " earlier", function () {
        movePage(index, state.order.indexOf(index) - 1);
      }));
      controls.appendChild(smallButton("Move later →", "Move page " + (index + 1) + " later", function () {
        movePage(index, state.order.indexOf(index) + 1);
      }));
    }
    return card;
  }

  function smallButton(text, ariaLabel, onClick) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = text;
    btn.setAttribute("aria-label", ariaLabel);
    btn.addEventListener("click", onClick);
    return btn;
  }

  function refreshCards() {
    Array.from(gridEl.children).forEach(function (card, pos) {
      var index = parseInt(card.dataset.index, 10);
      var badge = card.querySelector(".bc-badge");
      var canvas = card.querySelector("canvas");
      if (mode === "rotate") {
        var added = state.rotations[index] || 0;
        card.classList.toggle("selected", state.selected.has(index));
        var check = card.querySelector("input[type=checkbox]");
        if (check) check.checked = state.selected.has(index);
        badge.textContent = added ? "Rotated " + added + "°" : "Original rotation";
        canvas.style.transform = added ? "rotate(" + added + "deg) scale(0.82)" : "";
      } else if (mode === "delete") {
        var isDeleted = state.deleted.has(index);
        card.classList.toggle("deleted", isDeleted);
        var delCheck = card.querySelector("input[type=checkbox]");
        if (delCheck) delCheck.checked = isDeleted;
        badge.textContent = isDeleted ? "Will be deleted" : "Will be kept";
      } else if (mode === "reorder") {
        badge.textContent = "Position " + (pos + 1) + " of " + state.pageCount;
      }
    });
  }

  function addRotation(indexes, degrees) {
    indexes.forEach(function (index) {
      var next = ((state.rotations[index] || 0) + degrees) % 360;
      if (next < 0) next += 360;
      if (next === 0) delete state.rotations[index]; else state.rotations[index] = next;
    });
    refreshCards(); updateSummary();
  }

  function movePage(index, targetPos) {
    var from = state.order.indexOf(index);
    if (from === -1 || targetPos < 0 || targetPos >= state.order.length || targetPos === from) return;
    state.order.splice(from, 1);
    state.order.splice(targetPos, 0, index);
    // Re-append cards in the new order (canvases are kept, no re-render needed).
    var cards = {};
    Array.from(gridEl.children).forEach(function (card) { cards[card.dataset.index] = card; });
    state.order.forEach(function (i) { gridEl.appendChild(cards[String(i)]); });
    refreshCards(); updateSummary();
  }

  function parseRanges(text) {
    var result = new Set();
    var parts = String(text || "").split(",");
    for (var i = 0; i < parts.length; i++) {
      var part = parts[i].trim();
      if (!part) continue;
      var match = part.match(/^(\d+)\s*(?:-\s*(\d+))?$/);
      if (!match) return null;
      var start = parseInt(match[1], 10);
      var end = match[2] ? parseInt(match[2], 10) : start;
      if (start < 1 || end < start || end > state.pageCount) return null;
      for (var p = start; p <= end; p++) result.add(p - 1);
    }
    return result;
  }

  function updateSummary() {
    if (!state.pageCount) { downloadBtn.disabled = true; return; }
    if (mode === "rotate") {
      var changed = Object.keys(state.rotations).length;
      summaryEl.textContent = state.pageCount + " pages · " + state.selected.size + " selected · " +
        changed + (changed === 1 ? " page" : " pages") + " will be rotated in the download.";
      downloadBtn.disabled = changed === 0;
      downloadBtn.textContent = changed ? "Download rotated PDF" : "Rotate a page first";
    } else if (mode === "delete") {
      var remaining = state.pageCount - state.deleted.size;
      summaryEl.textContent = "Original: " + state.pageCount + " pages · To delete: " + state.deleted.size +
        " · Remaining: " + remaining + (remaining === 1 ? " page." : " pages.");
      if (remaining === 0) {
        summaryEl.textContent += " You cannot delete every page — keep at least one page.";
        downloadBtn.disabled = true;
        downloadBtn.textContent = "Keep at least one page";
      } else {
        downloadBtn.disabled = state.deleted.size === 0;
        downloadBtn.textContent = state.deleted.size ? "Download PDF without deleted pages" : "Select pages to delete first";
      }
    } else if (mode === "reorder") {
      var isOriginal = state.order.every(function (v, i) { return v === i; });
      summaryEl.textContent = "New order (original page numbers): " +
        state.order.map(function (i) { return i + 1; }).join(", ") + ".";
      downloadBtn.disabled = isOriginal;
      downloadBtn.textContent = isOriginal ? "Move a page first" : "Download reordered PDF";
    }
  }

  // Toolbar wiring (buttons exist only on the relevant tool page).
  function on(id, handler) { var el = document.getElementById(id); if (el) el.addEventListener("click", handler); }
  on("select-all", function () {
    state.selected = new Set(state.order); refreshCards(); updateSummary();
  });
  on("select-none", function () {
    state.selected = new Set(); refreshCards(); updateSummary();
  });
  on("rotate-selected", function () {
    var angle = parseInt(document.getElementById("rotate-angle").value, 10);
    if (!state.selected.size) { setStatus("Select at least one page first, or use “Apply to all pages”.", true); return; }
    setStatus(""); addRotation(Array.from(state.selected), angle);
  });
  on("rotate-all", function () {
    var angle = parseInt(document.getElementById("rotate-angle").value, 10);
    setStatus(""); addRotation(state.order.slice(), angle);
  });
  on("apply-range", function () {
    var parsed = parseRanges(document.getElementById("delete-range").value);
    if (!parsed || parsed.size === 0) {
      setStatus("Please enter valid page numbers within 1–" + state.pageCount + ", for example 2, 5-7.", true);
      return;
    }
    setStatus("");
    parsed.forEach(function (i) { state.deleted.add(i); });
    refreshCards(); updateSummary();
  });
  on("clear-delete", function () {
    state.deleted = new Set(); refreshCards(); updateSummary();
  });
  on("reset-order", function () {
    state.order = Array.from({ length: state.pageCount }, function (_, i) { return i; });
    var cards = {};
    Array.from(gridEl.children).forEach(function (card) { cards[card.dataset.index] = card; });
    state.order.forEach(function (i) { gridEl.appendChild(cards[String(i)]); });
    refreshCards(); updateSummary();
  });

  downloadBtn.addEventListener("click", async function () {
    if (!state.bytes) return;
    downloadBtn.disabled = true;
    setStatus("Creating your new PDF in this browser tab…");
    try {
      var PDFLib = window.PDFLib;
      var src = await PDFLib.PDFDocument.load(state.bytes.slice());
      var outBytes, outName;
      if (mode === "rotate") {
        Object.keys(state.rotations).forEach(function (key) {
          var page = src.getPage(parseInt(key, 10));
          var current = page.getRotation().angle || 0;
          page.setRotation(PDFLib.degrees((current + state.rotations[key]) % 360));
        });
        outBytes = await src.save();
        outName = baseName() + "-rotated.pdf";
      } else {
        var keep = mode === "delete"
          ? state.order.filter(function (i) { return !state.deleted.has(i); })
          : state.order.slice();
        if (!keep.length) throw new Error("No pages would remain.");
        var out = await PDFLib.PDFDocument.create();
        var copied = await out.copyPages(src, keep);
        copied.forEach(function (page) { out.addPage(page); });
        outBytes = await out.save();
        outName = baseName() + (mode === "delete" ? "-pages-removed.pdf" : "-reordered.pdf");
      }
      var blob = new Blob([outBytes], { type: "application/pdf" });
      var url = URL.createObjectURL(blob);
      var link = document.createElement("a");
      link.href = url;
      link.download = outName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      setStatus("Done — “" + outName + "” has been downloaded. Open it and check it before deleting your original.");
    } catch (err) {
      setStatus(friendlyError(err), true);
    } finally {
      updateSummary();
    }
  });
})();
