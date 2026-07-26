// =====================================================================
//  FLEX WORK V1 · search overlay  (IA version: V1)
//  ---------------------------------------------------------------------
//  The global command-palette search. Opened from the sidebar search pill
//  (a click anywhere on .nav-search) or the ⌘K / Ctrl+K shortcut. Renders
//  a scrim + centered card with a big query input, a live directory result
//  list (person icon + name + breadcrumb path + chevron) and a Navigate /
//  Select keyboard-hint footer — matching the V1 search overlay design.
//
//  The overlay DOM is built ONCE and appended to <body> (outside #app) so
//  it survives the shell's re-render loop, exactly like the account menu
//  and collapsed-rail tooltip. All wiring is global + delegated; nothing
//  here needs to be re-bound on render. Loaded AFTER chrome.js.
// =====================================================================
(function (V1) {
  "use strict";
  var toast = V1.toast;

  // ----------------------------------------------------------------
  //  Searchable directory — the V1 operator vocabulary (applicants,
  //  workers, clients, agencies, leads). Each entry renders as a result
  //  row; `path` shows the "Section - Status>Name" breadcrumb. `icon` is
  //  a FontAwesome 5 glyph spec ("far fa-user" by default).
  // ----------------------------------------------------------------
  function person(name, section, status, icon) {
    return { name: name, section: section, status: status, icon: icon || "far fa-user" };
  }
  V1.SEARCH_DATA = (window.V1 && V1.org && V1.org().search) || [
    // Applicants
    person("Jamel James",   "Applicants", "Denied"),
    person("Jamel James",   "Applicants", "Active", "fas fa-user-plus"),
    person("James James",   "Workers",    "Terminated"),
    person("Jameila James", "Workers",    "Terminated"),
    person("jamesj jamesj", "Applicants", "Denied"),
    person("James C",       "Applicants", "Denied"),
    person("Jameson Pratt", "Applicants", "Active", "fas fa-user-plus"),
    person("Jamie Ortega",  "Workers",    "Active"),
    // Workers / talent
    person("Andrew Tokar",     "Workers",  "Active"),
    person("Sharon Ondoro",    "Workers",  "Active"),
    person("Mohammed Ahmed",   "Applicants", "Active", "fas fa-user-plus"),
    person("Maria Gonzalez",   "Workers",  "Active"),
    person("Devon Carter",     "Workers",  "Terminated"),
    person("Priya Nair",       "Applicants", "Active", "fas fa-user-plus"),
    person("Tyler Brooks",     "Workers",  "Active"),
    person("Aisha Rahman",     "Workers",  "Active"),
    person("Carlos Mendez",    "Applicants", "Denied"),
    person("Hannah Whitfield", "Workers",  "Active"),
    person("Liam O'Connor",    "Applicants", "Active", "fas fa-user-plus"),
    person("Nadia Petrov",     "Workers",  "Terminated"),
    // Clients (companies)
    { name: "Dosa & Biryani House",  section: "Clients", status: "Companies", icon: "fas fa-briefcase" },
    { name: "Maxwell Social",        section: "Clients", status: "Companies", icon: "fas fa-briefcase" },
    { name: "Thessa Group",          section: "Clients", status: "Companies", icon: "fas fa-briefcase" },
    { name: "SSA Logistics",         section: "Clients", status: "Companies", icon: "fas fa-briefcase" },
    { name: "Waters Grill",          section: "Clients", status: "Companies", icon: "fas fa-briefcase" },
    // Agencies
    { name: "WorkWhile",             section: "Agencies", status: "Active", icon: "fas fa-street-view" },
    { name: "Bench Staffing",        section: "Agencies", status: "Active", icon: "fas fa-street-view" },
    { name: "Apex Talent Partners",  section: "Agencies", status: "Deactivated", icon: "fas fa-street-view" },
    // Jobs / shifts
    { name: "Warehouse Associate — Groveport", section: "Jobs", status: "Active", icon: "fas fa-clipboard-check" },
    { name: "Line Cook — Brooklyn",            section: "Jobs", status: "Future", icon: "fas fa-clipboard-check" },
    { name: "Forklift Operator — Alsip",       section: "Jobs", status: "Past",   icon: "fas fa-clipboard-check" },
  ];

  function pathLabel(d) { return d.section + " - " + d.status + ">" + d.name; }

  // FontAwesome 5 glyph map for the icon specs used above. Rendered as a
  // literal character inside <i class="dfw-fa"> (the V1 convention) so the
  // glyph paints on first frame and survives html-to-image captures —
  // unlike a CSS ::before content rule, which drops in capture.
  var GLYPH = {
    "far fa-user":            { c: "", reg: true },
    "fas fa-user-plus":       { c: "" },
    "fas fa-briefcase":       { c: "" },
    "fas fa-street-view":     { c: "" },
    "fas fa-clipboard-check": { c: "" },
  };
  function glyph(spec) {
    var g = GLYPH[spec] || { c: "", reg: true };
    return '<i class="dfw-fa' + (g.reg ? " dfw-fa--regular" : "") + '">' + g.c + '</i>';
  }

  // ----------------------------------------------------------------
  //  State
  // ----------------------------------------------------------------
  var open = false;
  var query = "";
  var results = [];
  var active = 0;          // highlighted result index
  var els = null;          // built-once DOM refs
  var lastFocus = null;    // element to restore focus to on close

  // ----------------------------------------------------------------
  //  Build the overlay once.
  // ----------------------------------------------------------------
  function build() {
    if (els) return els;
    var root = document.createElement("div");
    root.className = "dfw-search";
    root.setAttribute("hidden", "");
    root.innerHTML =
      '<div class="dfw-search__scrim" data-search-dismiss></div>' +
      '<div class="dfw-search__modal" role="dialog" aria-modal="true" aria-label="Search Dayforce Flex Work">' +
        '<div class="dfw-search__head">' +
          '<span class="dfw-search__head-icon" aria-hidden="true"><i class="dfw-fa"></i></span>' +
          '<input class="dfw-search__input" type="text" placeholder="Search Dayforce Flex Work" ' +
            'aria-label="Search Dayforce Flex Work" autocomplete="off" spellcheck="false" />' +
          '<button class="dfw-search__clear" type="button" aria-label="Clear search" hidden>' +
            '<i class="dfw-fa"></i></button>' +
        '</div>' +
        '<div class="dfw-search__body dfw-search__body--empty"></div>' +
        '<div class="dfw-search__foot">' +
          '<span class="dfw-search__hint"><span class="dfw-search__keys">' +
            '<img class="dfw-search__keyimg" src="vendor/kbd-arrow-up.svg" width="20" height="20" alt="Up arrow" />' +
            '<img class="dfw-search__keyimg" src="vendor/kbd-arrow-down.svg" width="20" height="20" alt="Down arrow" />' +
          '</span>Navigate</span>' +
          '<span class="dfw-search__hint"><span class="dfw-search__keys">' +
            '<img class="dfw-search__keyimg dfw-search__keyimg--enter" src="vendor/kbd-enter.svg" width="32" height="20" alt="Enter" />' +
          '</span>Select</span>' +
        '</div>' +
      '</div>';
    document.body.appendChild(root);
    els = {
      root: root,
      modal: root.querySelector(".dfw-search__modal"),
      input: root.querySelector(".dfw-search__input"),
      clear: root.querySelector(".dfw-search__clear"),
      body: root.querySelector(".dfw-search__body"),
    };

    // Input → live filter.
    els.input.addEventListener("input", function () {
      query = els.input.value;
      els.clear.hidden = query.length === 0;
      filter();
      renderBody();
    });
    // Clear button.
    els.clear.addEventListener("click", function () {
      query = "";
      els.input.value = "";
      els.clear.hidden = true;
      els.input.focus();
      filter();
      renderBody();
    });
    // Scrim → dismiss.
    root.addEventListener("mousedown", function (e) {
      if (e.target.hasAttribute("data-search-dismiss")) close();
    });
    // Result row clicks (delegated).
    els.body.addEventListener("click", function (e) {
      var row = e.target.closest(".dfw-search__item");
      if (!row) return;
      var i = parseInt(row.getAttribute("data-i"), 10);
      if (!isNaN(i)) choose(i);
    });
    els.body.addEventListener("mousemove", function (e) {
      var row = e.target.closest(".dfw-search__item");
      if (!row) return;
      var i = parseInt(row.getAttribute("data-i"), 10);
      if (!isNaN(i) && i !== active) { active = i; paintActive(); }
    });
    // Keyboard nav while open.
    els.input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (results.length) { active = (active + 1) % results.length; paintActive(true); }
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (results.length) { active = (active - 1 + results.length) % results.length; paintActive(true); }
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (results.length) choose(active);
      } else if (e.key === "Escape") {
        e.preventDefault();
        close();
      }
    });
    return els;
  }

  // ----------------------------------------------------------------
  //  Filtering + render
  // ----------------------------------------------------------------
  function filter() {
    var q = query.trim().toLowerCase();
    if (!q) { results = []; active = 0; return; }
    results = V1.SEARCH_DATA.filter(function (d) {
      return d.name.toLowerCase().indexOf(q) !== -1 ||
             d.section.toLowerCase().indexOf(q) !== -1 ||
             d.status.toLowerCase().indexOf(q) !== -1;
    });
    active = 0;
  }

  function renderBody() {
    var body = els.body;
    if (!query.trim()) {
      body.className = "dfw-search__body dfw-search__body--empty";
      body.innerHTML = "";
      return;
    }
    body.className = "dfw-search__body";
    if (!results.length) {
      body.innerHTML = '<div class="dfw-search__msg">No results for “' +
        V1.escapeHtml(query.trim()) + '”</div>';
      return;
    }
    var rows = results.map(function (d, i) {
      return '<li class="dfw-search__item' + (i === active ? " is-active" : "") + '" data-i="' + i + '">' +
        '<span class="dfw-search__item-icon" aria-hidden="true">' + glyph(d.icon) + '</span>' +
        '<span class="dfw-search__item-text">' +
          '<span class="dfw-search__item-name">' + V1.escapeHtml(d.name) + '</span>' +
          '<span class="dfw-search__item-path">' + V1.escapeHtml(pathLabel(d)) + '</span>' +
        '</span>' +
        '<span class="dfw-search__item-chev" aria-hidden="true"><i class="dfw-fa"></i></span>' +
      '</li>';
    }).join("");
    body.innerHTML = '<ul class="dfw-search__list">' + rows + '</ul>';
  }

  // Repaint just the active highlight (cheap; avoids rebuilding rows).
  function paintActive(scroll) {
    var items = els.body.querySelectorAll(".dfw-search__item");
    items.forEach(function (el, i) {
      var on = i === active;
      el.classList.toggle("is-active", on);
      if (on && scroll) el.scrollIntoView({ block: "nearest" });
    });
  }

  function choose(i) {
    var d = results[i];
    if (!d) return;
    close();
    toast(d.name + " isn’t part of this prototype");
  }

  // ----------------------------------------------------------------
  //  Open / close
  // ----------------------------------------------------------------
  function openOverlay() {
    if (open) return;
    build();
    open = true;
    lastFocus = document.activeElement;
    query = ""; results = []; active = 0;
    els.input.value = "";
    els.clear.hidden = true;
    renderBody();
    els.root.removeAttribute("hidden");
    // focus after the show so the caret blinks in the field
    requestAnimationFrame(function () { els.input.focus(); });
  }
  function close() {
    if (!open || !els) return;
    open = false;
    els.root.setAttribute("hidden", "");
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
  }

  // ----------------------------------------------------------------
  //  Global wiring (bound ONCE; survives every shell re-render)
  // ----------------------------------------------------------------
  // Click the sidebar search pill → open the overlay (instead of typing
  // in place). Delegated so it keeps working though the sidebar is rebuilt
  // on every render.
  document.addEventListener("mousedown", function (e) {
    if (!e.target.closest) return;
    var pill = e.target.closest(".nav-search");
    if (pill) { e.preventDefault(); openOverlay(); }
  });
  // The pill's input is read-only chrome — block focus/typing in place.
  document.addEventListener("focusin", function (e) {
    if (open) return;
    if (e.target.classList && e.target.classList.contains("nav-search__input")) {
      e.target.blur();
      openOverlay();
    }
  });
  // ⌘K / Ctrl+K → toggle the overlay from anywhere.
  document.addEventListener("keydown", function (e) {
    if ((e.metaKey || e.ctrlKey) && (e.key === "k" || e.key === "K")) {
      e.preventDefault();
      if (open) close(); else openOverlay();
    }
  });

  V1.search = { open: openOverlay, close: close };
})(window.V1);
