// =====================================================================
//  FLEX WORK V1 · pages/managers  (IA version: V1)
//  ---------------------------------------------------------------------
//  Manager role → Managers. The roster of other managers on the account,
//  split across Active / Pending / Archived tabs (the manager lifecycle).
//  Each tab shows that set's managers, or a centered empty state when
//  there are none. An "Add manager" primary pill sits at the top-right of
//  the card. Rebuilt 1:1 from the supplied screenshot on Flex Work V1
//  components (Gilroy + Helvetica, Dayforce Blue, breadcrumb + tabbed
//  card). In this build every tab starts empty, matching the screenshot.
//
//  Reuses the My Staffing card vocabulary (.ms-card / .ms-tab tab bar +
//  centered empty state) plus the canonical primary pill with the
//  CirclePlus glyph. Styling in styles-manager.css.
//
//  Registers window.V1.pages.managers = { render, wire }.
// =====================================================================
(function (V1) {
  "use strict";
  var ico = V1.ico, esc = V1.escapeHtml, toast = V1.toast;

  // The three manager lifecycle states. Every set starts empty in this
  // build, matching the screenshot.
  var TABS = [
    { id: "active",   label: "Active",   empty: "You do not currently have any active managers" },
    { id: "pending",  label: "Pending",  empty: "You do not currently have any pending managers" },
    { id: "archived", label: "Archived", empty: "You do not currently have any archived managers" },
  ];

  function tabMeta(id) {
    for (var i = 0; i < TABS.length; i++) if (TABS[i].id === id) return TABS[i];
    return TABS[0];
  }

  function tabBar(active) {
    return '<div class="ms-tabs" role="tablist">' + TABS.map(function (t) {
      var on = t.id === active;
      return '<button class="ms-tab' + (on ? " active" : "") + '" role="tab" ' +
        'aria-selected="' + (on ? "true" : "false") + '" data-mgrtab="' + t.id + '">' +
        esc(t.label) + '</button>';
    }).join("") + '</div>';
  }

  function render() {
    var active = V1.state.managersTab || "active";
    var meta = tabMeta(active);
    // No managers in any set in this build → centered empty state.
    var rows = [];
    var body = rows.length
      ? '' // (manager rows would render here once a roster exists)
      : '<div class="ms-empty"><span class="ms-empty-text">' + esc(meta.empty) + '</span></div>';

    return V1.crumb([{ label: "Managers" }]) +
      '<section class="proto-card ms-card mn-card" data-screen-label="Manager · Managers">' +
        '<div class="ms-card-head">' + tabBar(active) + '</div>' +
        '<div class="mn-actions">' +
          '<button class="proto-btn proto-btn--primary mn-add" data-mgract="add">' +
            ico("CirclePlus") + '<span>Add manager</span></button>' +
        '</div>' +
        '<div class="ms-card-body mn-card-body">' + body + '</div>' +
      '</section>';
  }

  function wire(app) {
    app.querySelectorAll("[data-mgrtab]").forEach(function (b) {
      b.addEventListener("click", function () {
        V1.state.managersTab = b.getAttribute("data-mgrtab");
        V1.render();
      });
    });
    app.querySelectorAll('[data-mgract="add"]').forEach(function (b) {
      b.addEventListener("click", function () {
        toast("Add manager isn’t part of this prototype");
      });
    });
  }

  V1.pages.managers = { id: "managers", render: render, wire: wire };
})(window.V1);
