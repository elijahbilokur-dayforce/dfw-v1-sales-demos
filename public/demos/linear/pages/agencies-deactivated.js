// =====================================================================
//  FLEX WORK V1 · pages/agencies-deactivated  (IA version: V1)
//  ---------------------------------------------------------------------
//  Agencies → Deactivated: the "Deactivated Agency Contracts" list. A
//  legacy-styled card (open-envelope icon + title) wrapping a 3-column
//  table — agency name, contact, copyable email — plus a trailing
//  row-action ellipsis and a footer pager (entries summary, page numbers,
//  page-size select). Reuses the V1 Section + Table vocabulary shared
//  with Agencies → Active (.agl-card / .agl-head / .agl-table).
//
//  Registers window.V1.pages.agenciesDeactivated = { render, wire }.
// =====================================================================
(function (V1) {
  "use strict";
  var ico = V1.ico, esc = V1.escapeHtml;

  // Deactivated agency contracts (28 entries — former partners whose
  // contracts have been switched off). Realistic production-style data,
  // distinct from the Active and Invite agency lists.
  var DEACTIVATED = V1.org().agencies.deactivated;

  function render() {
    var state = V1.state;
    var size = state.deactivatedPageSize || 10;
    var total = DEACTIVATED.length;
    var pageCount = Math.max(1, Math.ceil(total / size));
    var page = Math.min(state.deactivatedPage || 1, pageCount);

    var start = (page - 1) * size;
    var end = Math.min(start + size, total);
    var slice = DEACTIVATED.slice(start, end);

    var rows = slice.map(function (r) {
      return '<tr class="agd-row">' +
        '<td class="agd-c-name">' + esc(r.name) + '</td>' +
        '<td class="agd-c-contact">' + esc(r.contact) + '</td>' +
        '<td class="agd-c-email">' +
          '<span class="agd-email">' + esc(r.email) + '</span>' +
          '<button class="agd-copy" data-copy-email="' + esc(r.email) + '" aria-label="Copy email">' + ico("Copy") + '</button>' +
        '</td>' +
        '<td class="agd-c-actions">' +
          '<button class="agd-rowmenu" data-row-menu="' + esc(r.name) + '" aria-label="Row actions">' + ico("Ellipsis") + '</button>' +
        '</td>' +
      '</tr>';
    }).join("");

    // page-number buttons
    var pages = "";
    for (var i = 1; i <= pageCount; i++) {
      pages += '<button class="agd-page' + (i === page ? " is-on" : "") + '" data-page="' + i + '">' + i + '</button>';
    }

    // page-size options
    var sizes = [10, 25, 50, 100].map(function (n) {
      return '<option value="' + n + '"' + (n === size ? " selected" : "") + '>' + n + '</option>';
    }).join("");

    var showingFrom = total === 0 ? 0 : start + 1;

    return V1.crumb([
      { label: "Agencies", act: "noop" },
      { label: "Deactivated Agencies" },
    ]) +
    '<div class="agl-card">' +
      '<div class="agl-head">' +
        '<span class="agl-head-ico">' + ico("EnvelopeOpenText") + '</span>' +
        '<h1 class="agl-title">Deactivated Agency Contracts</h1>' +
      '</div>' +
      '<div class="agd-table-wrap">' +
        '<table class="agd-table">' +
          '<thead><tr>' +
            '<th class="agd-c-name">Agency Name</th>' +
            '<th class="agd-c-contact">Contact</th>' +
            '<th class="agd-c-email">Email</th>' +
            '<th class="agd-c-actions" aria-label="Actions"></th>' +
          '</tr></thead>' +
          '<tbody>' + rows + '</tbody>' +
        '</table>' +
      '</div>' +
      '<div class="agd-foot">' +
        '<span class="agd-foot-summary">Showing ' + showingFrom + ' to ' + end + ' of ' + total + ' entries</span>' +
        '<div class="agd-pager">' +
          '<button class="agd-page agd-page--nav" data-page-step="-1"' + (page <= 1 ? " disabled" : "") + ' aria-label="Previous page">' + ico("ChevronLeft") + '</button>' +
          pages +
          '<button class="agd-page agd-page--nav" data-page-step="1"' + (page >= pageCount ? " disabled" : "") + ' aria-label="Next page">' + ico("ChevronRight") + '</button>' +
        '</div>' +
        '<div class="agd-foot-show">' +
          '<span>Show</span>' +
          '<div class="agd-select-wrap">' +
            '<select class="agd-select" data-page-size aria-label="Entries per page">' + sizes + '</select>' +
            '<span class="agd-select-caret proto-ico" data-icon="ChevronDown" aria-hidden="true"></span>' +
          '</div>' +
          '<span>entries</span>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function wire(app) {
    // copy email
    app.querySelectorAll("[data-copy-email]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        try { navigator.clipboard.writeText(b.getAttribute("data-copy-email")); } catch (er) {}
        V1.toast("Email copied");
      });
    });

    // row click → Deactivated agency detail (same record template,
    // Deactivated status, no contract update, Reactivate action)
    app.querySelectorAll(".agd-row").forEach(function (tr) {
      tr.addEventListener("click", function () {
        var name = tr.querySelector(".agd-c-name").textContent.trim();
        var email = tr.querySelector("[data-copy-email]");
        var domain = email ? email.getAttribute("data-copy-email").split("@")[1] : "brightstaffing.com";
        V1.state.agencyDetail = { variant: "deactivated", name: name, domain: domain };
        V1.state.agencyTab = "detail";
        V1.render();
      });
    });

    // row action ellipsis — inert chrome
    app.querySelectorAll("[data-row-menu]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        V1.toast("Row actions aren’t part of this prototype");
      });
    });

    // pagination — jump to page
    app.querySelectorAll("[data-page]").forEach(function (b) {
      b.addEventListener("click", function () {
        V1.state.deactivatedPage = parseInt(b.getAttribute("data-page"), 10);
        V1.render();
      });
    });

    // pagination — prev / next
    app.querySelectorAll("[data-page-step]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (b.disabled) return;
        var step = parseInt(b.getAttribute("data-page-step"), 10);
        V1.state.deactivatedPage = (V1.state.deactivatedPage || 1) + step;
        V1.render();
      });
    });

    // page-size select
    var sel = app.querySelector("[data-page-size]");
    if (sel) {
      sel.addEventListener("change", function () {
        V1.state.deactivatedPageSize = parseInt(sel.value, 10);
        V1.state.deactivatedPage = 1;
        V1.render();
      });
    }
  }

  V1.pages.agenciesDeactivated = { id: "agencies-deactivated", render: render, wire: wire };
})(window.V1);
