(function () {
  function exec(cmd, value) {
    document.execCommand(cmd, false, value || null);
  }

  function normalizeHtml(html) {
    return (html || "")
      .replace(/<div><br><\/div>/gi, "<p><br></p>")
      .replace(/<div>([\s\S]*?)<\/div>/gi, "<p>$1</p>")
      .trim();
  }

  function makeButton(label, title, onClick) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "rt-btn";
    b.textContent = label;
    b.title = title;
    b.addEventListener("mousedown", function (e) { e.preventDefault(); }); // keep selection
    b.addEventListener("click", function (e) { e.preventDefault(); onClick(); });
    return b;
  }

  function initTextarea(textarea) {
    if (textarea.dataset.rtReady === "1") return;
    textarea.dataset.rtReady = "1";
    textarea.classList.add("rt-hidden-source");

    var wrap = document.createElement("div");
    wrap.className = "rt-editor";

    var toolbar = document.createElement("div");
    toolbar.className = "rt-toolbar";

    var area = document.createElement("div");
    area.className = "rt-area";
    area.contentEditable = "true";
    area.setAttribute("data-placeholder", "Write content...");
    area.innerHTML = textarea.value || "<p><br></p>";

    function sync() {
      textarea.value = normalizeHtml(area.innerHTML);
    }

    area.addEventListener("input", sync);
    area.addEventListener("blur", sync);

    function promptLink() {
      var url = window.prompt("Enter URL (https://, mailto:, tel: or /path):", "https://");
      if (!url) return;
      exec("createLink", url);
      // set default safe attrs on newly created link
      var sel = window.getSelection();
      if (sel && sel.anchorNode) {
        var node = sel.anchorNode.parentElement;
        if (node && node.tagName === "A") {
          node.setAttribute("target", "_blank");
          node.setAttribute("rel", "noopener noreferrer");
        }
      }
      sync();
      area.focus();
    }

    [
      makeButton("P", "Paragraph", function () { exec("formatBlock", "P"); sync(); }),
      makeButton("H2", "Heading 2", function () { exec("formatBlock", "H2"); sync(); }),
      makeButton("H3", "Heading 3", function () { exec("formatBlock", "H3"); sync(); }),
      makeButton("B", "Bold", function () { exec("bold"); sync(); }),
      makeButton("I", "Italic", function () { exec("italic"); sync(); }),
      makeButton("UL", "Bulleted list", function () { exec("insertUnorderedList"); sync(); }),
      makeButton("OL", "Numbered list", function () { exec("insertOrderedList"); sync(); }),
      makeButton("Link", "Insert link", promptLink),
      makeButton("Clear", "Remove formatting", function () { exec("removeFormat"); exec("unlink"); sync(); }),
    ].forEach(function (btn) { toolbar.appendChild(btn); });

    wrap.appendChild(toolbar);
    wrap.appendChild(area);
    textarea.parentNode.insertBefore(wrap, textarea.nextSibling);

    // ensure initial sync
    sync();

    // If Django admin adds dynamic inlines, also initialize them.
  }

  function initAll(root) {
    (root || document).querySelectorAll("textarea.js-richtext-admin").forEach(initTextarea);
  }

  document.addEventListener("DOMContentLoaded", function () { initAll(document); });
  // Django admin inline events
  document.addEventListener("formset:added", function (e) { initAll(e.target); });
})();
