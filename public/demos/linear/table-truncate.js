// =====================================================================
//  FLEX WORK V1 · table-truncate  (global, app-wide)
//  ---------------------------------------------------------------------
//  Registers V1.enhanceTables(root), called at the end of every render
//  (see app.js). For every data table it:
//
//    1. Finds the text-bearing leaf of each header / body cell and tags
//       it `.cc-clip` so it renders on a single line and ellipsis-
//       truncates at its column width (widths in styles-table-truncate.css).
//    2. Measures each clip and flips `.is-clipped` on when the text
//       actually overflows.
//    3. Hovering anywhere in a column that has truncated cells expands
//       the WHOLE column to a width measured from its longest value
//       (capped at OPEN_CAP), revealing every cell, then collapses on
//       leave. The width change is animated via a CSS transition on the
//       clip's max-width.
//
//  Cell shapes vary across the app (plain text, a single text span, a
//  text span + trailing copy/open button, stacked brand marks, badge
//  groups). The leaf logic below clips the common single-text cases and
//  deliberately leaves compound / decorative cells (badges, the
//  "dayforce Flex Work" source mark, date + Multi pill) untouched.
// =====================================================================
(function (V1) {
  "use strict";

  // Elements that are never themselves a clippable text leaf.
  var SKIP_SELECTOR =
    "button, a, input, select, textarea, label," +
    ".proto-ico, .proto-fa, .agl-handle, .agl-copy," +
    ".jobs-badge, .jobs-fill, .jobs-src, .jobs-recurring, .jobs-expand," +
    ".jobs-multi, .jobs-att-menu, .wf-open, .cli-open, .leads-open," +
    ".jd-avatar, .jd-menu";

  function isSkippable(el) {
    return el.matches && el.matches(SKIP_SELECTOR);
  }

  // Does this element contain a child ELEMENT that holds visible text?
  function hasTextChildElement(el) {
    for (var i = 0; i < el.children.length; i++) {
      if (el.children[i].textContent.trim()) return true;
    }
    return false;
  }

  // A "text leaf": the innermost element actually holding visible text,
  // and safe to clip (not a control / icon / badge / brand mark).
  function isTextLeaf(el) {
    if (isSkippable(el)) return false;
    if (!el.textContent.trim()) return false;
    if (hasTextChildElement(el)) return false;
    return true;
  }

  // Wrap a cell's own (element-free) text in a block clip span.
  function wrapCellText(cell) {
    var span = document.createElement("span");
    span.className = "cc-clip cc-clip--block";
    while (cell.firstChild) span.appendChild(cell.firstChild);
    cell.appendChild(span);
    return span;
  }

  function measure(el) {
    if (!el.getAttribute("data-cc-full")) {
      el.setAttribute("data-cc-full", el.textContent.trim());
    }
    if (el.scrollWidth > el.clientWidth + 1) el.classList.add("is-clipped");
    else el.classList.remove("is-clipped");
  }

  function processCell(cell) {
    if (cell.getAttribute("data-cc") === "1") return;
    cell.setAttribute("data-cc", "1");

    // Empty / action / icon-only cells: nothing to truncate.
    if (!cell.textContent.trim()) return;

    var leaves = [];
    var all = cell.querySelectorAll("*");
    for (var i = 0; i < all.length; i++) {
      if (isTextLeaf(all[i])) leaves.push(all[i]);
    }

    var clip;
    if (leaves.length === 0) {
      // Plain-text cell — wrap its contents.
      clip = wrapCellText(cell);
    } else if (leaves.length === 1) {
      // Single text element (name / email / sort label): clip it in place.
      clip = leaves[0];
      clip.classList.add("cc-clip", "cc-clip--inline");
    } else {
      // Compound / stacked / decorative cell — leave untouched.
      return;
    }
    measure(clip);
  }

  // ---- Hover: expand the whole column to reveal every full value ------
  // The expanded width is measured from the column's longest cell and
  // capped, so even a column of very long values can't blow the table out.
  var OPEN_CAP = 520;   // hard ceiling on an expanded column (px)
  var OPEN_PAD = 4;     // breathing room past the measured content
  var openClips = [];   // clips currently expanded
  var openKey = null;   // table-uid:columnIndex currently open

  function clearOpen() {
    for (var i = 0; i < openClips.length; i++) {
      openClips[i].classList.remove("cc-col-open");
      openClips[i].style.maxWidth = ""; // back to the CSS --cc-w cap (animated)
    }
    openClips = [];
    openKey = null;
  }

  // All clips sharing this cell's column index, within the same table.
  function columnClips(cell) {
    var table = cell.closest("table");
    if (!table) return [];
    var idx = cell.cellIndex;
    var rows = table.querySelectorAll("tr");
    var out = [];
    for (var i = 0; i < rows.length; i++) {
      var c = rows[i].children[idx];
      if (!c) continue;
      var clip = c.querySelector(".cc-clip");
      if (clip) out.push(clip);
    }
    return out;
  }

  function openColumn(cell) {
    var table = cell.closest("table");
    if (!table) { clearOpen(); return; }
    var key = (table.getAttribute("data-cc-tid") || "?") + ":" + cell.cellIndex;
    if (key === openKey) return; // already expanded

    var clips = columnClips(cell);
    // Only engage if something in the column is actually truncated.
    var anyClipped = false;
    for (var i = 0; i < clips.length; i++) {
      if (clips[i].classList.contains("is-clipped")) { anyClipped = true; break; }
    }
    if (!anyClipped) { clearOpen(); return; }

    clearOpen();
    // Measure the widest content in the column (scrollWidth = full text).
    var maxW = 0;
    for (var j = 0; j < clips.length; j++) {
      if (clips[j].scrollWidth > maxW) maxW = clips[j].scrollWidth;
    }
    maxW = Math.min(OPEN_CAP, maxW + OPEN_PAD);

    for (var k = 0; k < clips.length; k++) {
      clips[k].classList.add("cc-col-open");
      clips[k].style.maxWidth = maxW + "px";
    }
    openClips = clips;
    openKey = key;
  }

  function remeasureAll() {
    var clips = document.querySelectorAll(".cc-clip");
    for (var i = 0; i < clips.length; i++) measure(clips[i]);
  }

  var bound = false;
  function bindGlobals() {
    if (bound) return;
    bound = true;
    document.addEventListener("mouseover", function (e) {
      var cell = e.target.closest && e.target.closest(".proto-main table td, .proto-main table th");
      if (cell) openColumn(cell);
      else clearOpen();
    });
    var rt;
    window.addEventListener("resize", function () {
      clearOpen();
      clearTimeout(rt);
      rt = setTimeout(remeasureAll, 150);
    });
  }

  var tableUid = 0;

  // ---- Public entry — called after each render -----------------------
  V1.enhanceTables = function (root) {
    bindGlobals();
    clearOpen(); // a re-render replaced the DOM; drop stale references
    var scope = root || document;
    var tables = scope.querySelectorAll(".proto-main table");
    for (var t = 0; t < tables.length; t++) {
      if (!tables[t].getAttribute("data-cc-tid")) {
        tables[t].setAttribute("data-cc-tid", "t" + (++tableUid));
      }
      var cells = tables[t].querySelectorAll("thead th, tbody td");
      for (var c = 0; c < cells.length; c++) processCell(cells[c]);
    }
  };
})(window.V1);
