/* NinaTools Favorites + Recently Used.
   Stored ONLY in this browser (localStorage). Nothing is sent to a server,
   no account, no tracking, no advertising profile. Users can remove items
   or clear everything at any time. */
(function () {
  "use strict";
  var FAV_KEY = "ninatools.favorites.v1";
  var RECENT_KEY = "ninatools.recent.v1";
  var MAX_RECENT = 8;

  var CATALOG = [
    ["/heic-to-jpg/", "HEIC to JPG", "Image Tools"],
    ["/compress-jpg/", "Compress JPG", "Image Tools"],
    ["/compress-image-to-target-size/", "Compress to Target Size", "Image Tools"],
    ["/remove-exif/", "Remove EXIF / Photo Privacy", "Image Tools"],
    ["/resize-image/", "Resize Image", "Image Tools"],
    ["/png-to-jpg/", "PNG to JPG", "Image Tools"],
    ["/webp-converter/", "WebP Converter", "Image Tools"],
    ["/crop-image/", "Crop Image", "Image Tools"],
    ["/jpg-to-pdf/", "JPG to PDF", "PDF Tools"],
    ["/pdf-merger/", "Merge PDF", "PDF Tools"],
    ["/split-pdf/", "Split PDF", "PDF Tools"],
    ["/compress-pdf/", "Compress PDF", "PDF Tools"],
    ["/pdf-to-jpg/", "PDF to JPG", "PDF Tools"],
    ["/rotate-pdf/", "Rotate PDF", "PDF Tools"],
    ["/delete-pdf-pages/", "Delete PDF Pages", "PDF Tools"],
    ["/reorder-pdf-pages/", "Reorder PDF Pages", "PDF Tools"],
    ["/qr-code-generator/", "QR Code Generator", "QR Code Tools"],
    ["/url-encoder-decoder/", "URL Encoder / Decoder", "Text & Developer Tools"],
    ["/password-generator/", "Password Generator", "Text & Developer Tools"],
    ["/base64-encoder-decoder/", "Base64 Encoder / Decoder", "Text & Developer Tools"],
    ["/timestamp-converter/", "Timestamp Converter", "Text & Developer Tools"],
    ["/json-formatter-validator/", "JSON Formatter & Validator", "Text & Developer Tools"],
    ["/what-is-my-ip/", "What Is My IP?", "Internet & Everyday Tools"],
    ["/dns-lookup/", "DNS Lookup", "Internet & Everyday Tools"],
    ["/currency-converter/", "Currency Converter", "Internet & Everyday Tools"],
    ["/internet-speed-test/", "Internet Speed Test", "Internet & Everyday Tools"],
    ["/ninalearn/kids-english/", "Kids English Picture Game", "NinaLearn"],
    ["/ninalearn/memory-match/", "English Memory Match", "NinaLearn"],
    ["/ninalearn/listen-and-choose/", "Listen & Choose", "NinaLearn"],
    ["/ninalearn/listen-and-speak/", "Listen & Speak", "NinaLearn"],
    ["/ninalearn/spell-the-word/", "Spell the Word", "NinaLearn"],
    ["/ninalearn/build-a-sentence/", "Build a Sentence", "NinaLearn"],
    ["/ninalearn/brain-challenge/", "Brain Challenge", "NinaLearn"],
    ["/ninalearn/vocabulary-builder/", "Vocabulary Builder", "NinaLearn"],
    ["/ninalearn/magic-storybook/", "Magic Storybook", "NinaLearn"],
    ["/ninalearn/word-puzzle/", "Word Puzzle", "NinaLearn"],
    ["/ninalearn/english-dictionary/", "English Picture Dictionary", "NinaLearn"],
    ["/ninalearn/smart-translator/", "Smart Translator", "NinaLearn"],
    ["/ninalearn/word-picture-match/", "Word Picture Match", "NinaLearn"],
    ["/ninalearn/addition-game/", "Addition Game", "NinaLearn"],
    ["/ninalearn/subtraction-game/", "Subtraction Game", "NinaLearn"],
    ["/ninalearn/multiplication-game/", "Multiplication Game", "NinaLearn"],
    ["/ninalearn/division-game/", "Division Game", "NinaLearn"]
  ];
  var BY_URL = {};
  CATALOG.forEach(function (item) { BY_URL[item[0]] = { url: item[0], name: item[1], category: item[2] }; });

  function read(key) {
    try {
      var raw = window.localStorage.getItem(key);
      var value = raw ? JSON.parse(raw) : [];
      return Array.isArray(value) ? value : [];
    } catch (e) { return []; }
  }
  function write(key, value) {
    try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* private mode: feature simply does not persist */ }
  }
  function favorites() { return read(FAV_KEY).filter(function (u) { return BY_URL[u]; }); }
  function recents() {
    return read(RECENT_KEY).filter(function (r) { return r && BY_URL[r.url]; }).slice(0, MAX_RECENT);
  }
  function isFavorite(url) { return favorites().indexOf(url) !== -1; }
  function toggleFavorite(url) {
    var list = favorites();
    var i = list.indexOf(url);
    if (i === -1) list.unshift(url); else list.splice(i, 1);
    write(FAV_KEY, list);
    return i === -1;
  }
  function recordRecent(url) {
    var list = recents().filter(function (r) { return r.url !== url; });
    list.unshift({ url: url, ts: Date.now() });
    write(RECENT_KEY, list.slice(0, MAX_RECENT));
  }

  function injectStyles() {
    if (document.getElementById("nt-fav-styles")) return;
    var style = document.createElement("style");
    style.id = "nt-fav-styles";
    style.textContent =
      ".nt-fav-btn{display:inline-flex;align-items:center;gap:8px;margin:14px 0 4px;border:2px solid #d8cff5;background:#fff;color:#4c1d95;border-radius:999px;padding:10px 18px;font:800 15px system-ui;cursor:pointer}" +
      ".nt-fav-btn:hover{background:#f3efff}.nt-fav-btn[aria-pressed='true']{background:#6d5ce7;border-color:#6d5ce7;color:#fff}" +
      ".nt-saved{max-width:1080px;margin:26px auto;padding:0 20px;font-family:system-ui}" +
      ".nt-saved-box{border:1px solid #e7e2f5;border-radius:22px;background:#fbfaff;padding:22px}" +
      ".nt-saved h2{margin:0 0 4px;font-size:24px;color:#211d35}.nt-saved .nt-saved-note{color:#625d78;margin:0 0 16px}" +
      ".nt-saved-group{margin-top:18px}.nt-saved-group h3{margin:0 0 10px;font-size:17px;color:#211d35}" +
      ".nt-saved-list{display:flex;flex-wrap:wrap;gap:10px;list-style:none;margin:0;padding:0}" +
      ".nt-saved-item{display:inline-flex;align-items:center;gap:6px;background:#fff;border:1px solid #e7e2f5;border-radius:999px;padding:6px 8px 6px 16px}" +
      ".nt-saved-item a{color:#211d35;text-decoration:none;font-weight:800}.nt-saved-item small{color:#625d78;font-weight:650}" +
      ".nt-saved-remove{border:0;background:#eee9ff;color:#4c1d95;width:28px;height:28px;border-radius:50%;font:800 15px system-ui;cursor:pointer;line-height:1}" +
      ".nt-saved-empty{color:#625d78;margin:0}.nt-saved-clear{margin-top:12px;border:0;background:none;color:#b91c1c;font:800 14px system-ui;cursor:pointer;padding:6px 0;text-decoration:underline}";
    document.head.appendChild(style);
  }

  function currentPath() {
    var path = window.location.pathname.replace(/index\.html$/, "");
    if (path.charAt(path.length - 1) !== "/") path += "/";
    return path;
  }

  function renderSaved(container) {
    var favs = favorites();
    var recent = recents();
    function itemHtml(url, removeLabel) {
      var item = BY_URL[url];
      return '<li class="nt-saved-item"><a href="' + item.url + '">' + item.name +
        ' <small>' + item.category + '</small></a>' +
        '<button type="button" class="nt-saved-remove" data-remove="' + item.url +
        '" aria-label="' + removeLabel + " " + item.name + '">&times;</button></li>';
    }
    container.innerHTML =
      '<div class="nt-saved-box"><h2>Your favorites &amp; recently used</h2>' +
      '<p class="nt-saved-note">Saved only on this device, in your browser. No account and nothing is sent to NinaTools. ' +
      'Tap the heart button on any tool or game to save it here.</p>' +
      '<div class="nt-saved-group"><h3>&#10084; Favorites</h3>' +
      (favs.length
        ? '<ul class="nt-saved-list">' + favs.map(function (u) { return itemHtml(u, "Remove favorite"); }).join("") + "</ul>" +
          '<button type="button" class="nt-saved-clear" data-clear="favorites">Clear all favorites</button>'
        : '<p class="nt-saved-empty">No favorites yet. Open a tool or game and tap &ldquo;Save to favorites&rdquo;.</p>') +
      "</div>" +
      '<div class="nt-saved-group"><h3>Recently used</h3>' +
      (recent.length
        ? '<ul class="nt-saved-list">' + recent.map(function (r) { return itemHtml(r.url, "Remove from recently used"); }).join("") + "</ul>" +
          '<button type="button" class="nt-saved-clear" data-clear="recent">Clear recently used</button>'
        : '<p class="nt-saved-empty">Nothing here yet. Tools and games you open will appear here for quick access.</p>') +
      "</div></div>";

    container.querySelectorAll("[data-remove]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var url = btn.getAttribute("data-remove");
        var inFavs = btn.closest(".nt-saved-group") === container.querySelectorAll(".nt-saved-group")[0];
        if (inFavs) write(FAV_KEY, favorites().filter(function (u) { return u !== url; }));
        else write(RECENT_KEY, recents().filter(function (r) { return r.url !== url; }));
        renderSaved(container);
      });
    });
    container.querySelectorAll("[data-clear]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (btn.getAttribute("data-clear") === "favorites") write(FAV_KEY, []);
        else write(RECENT_KEY, []);
        renderSaved(container);
      });
    });
  }

  function mountSaved() {
    var path = currentPath();
    if (path !== "/" && path !== "/tools/" && path !== "/ninalearn/") return;
    var section = document.createElement("section");
    section.className = "nt-saved";
    section.setAttribute("aria-label", "Favorites and recently used");
    var anchor = null;
    if (path === "/") anchor = document.querySelector(".hero");
    if (path === "/tools/") anchor = document.querySelector(".directory-controls");
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(section, anchor.nextSibling);
    else {
      var main = document.querySelector("main");
      if (main) main.insertBefore(section, main.firstChild);
      else return;
    }
    renderSaved(section);
  }

  function mountFavoriteButton(item) {
    var h1 = document.querySelector("h1");
    if (!h1 || document.querySelector(".nt-fav-btn")) return;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "nt-fav-btn";
    function paint() {
      var saved = isFavorite(item.url);
      btn.setAttribute("aria-pressed", saved ? "true" : "false");
      btn.innerHTML = saved ? "&#10084; Saved to favorites" : "&#9825; Save to favorites";
      btn.setAttribute("aria-label", (saved ? "Remove " : "Save ") + item.name + (saved ? " from" : " to") + " favorites (stored on this device only)");
    }
    btn.addEventListener("click", function () { toggleFavorite(item.url); paint(); });
    paint();
    var host = h1.closest(".tool-title-row") || h1.parentNode;
    if (host && host.parentNode && host !== h1.parentNode) host.parentNode.insertBefore(btn, host.nextSibling);
    else h1.parentNode.insertBefore(btn, h1.nextSibling);
  }

  function init() {
    injectStyles();
    var item = BY_URL[currentPath()];
    if (item) {
      recordRecent(item.url);
      mountFavoriteButton(item);
    }
    mountSaved();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
