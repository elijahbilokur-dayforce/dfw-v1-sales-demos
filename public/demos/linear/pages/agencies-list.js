// =====================================================================
//  FLEX WORK V1 · pages/agencies-list  (IA version: V1)
//  ---------------------------------------------------------------------
//  Agencies → Active: the "Active Agencies List" as the VMS-program
//  roster. A legacy-styled card (header + icon) wrapping a zebra table —
//  drag handle + priority, agency name, contact, copyable email, then
//  the program columns: Roles Covered, Markets, Avg Markup, Compliance
//  (In range / Review due pill) and Status. Capped at 10 rows with the
//  shared footer pager, inert by design (answers with the prototype
//  toast). Clicking a row opens the agency detail (Bright Staffing).
//
//  Bespoke legacy components (NOT Everest): reuses the invoice status
//  pill (.inv-status, styles-agencies-invoices.css) and the deactivated
//  list's footer pager (.agd-foot, styles-agencies-deactivated.css) on
//  top of the shared .agl-* card vocabulary (styles-agencies-list.css).
//  Registers window.V1.pages.agenciesList = { render, wire }.
// =====================================================================
(function (V1) {
  "use strict";
  var ico = V1.ico, esc = V1.escapeHtml;

  // Active staffing-agency partners (all fictional brands).
  var AGENCIES = V1.org().agencies.active;
  var PAGE_SIZE = 10;

  function render() {
    var total = AGENCIES.length;
    var shown = Math.min(PAGE_SIZE, total);
    var pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

    var rows = AGENCIES.slice(0, PAGE_SIZE).map(function (r) {
      var comp = r.comp === "due"
        ? '<span class="inv-status inv-status--pending">Review due</span>'
        : '<span class="inv-status inv-status--paid">In range</span>';
      return '<tr class="agl-row" data-agency-row="' + esc(r.name) + '">' +
        '<td class="agl-c-priority"><span class="agl-handle" aria-hidden="true">' + ico("Menu") + '</span><span class="agl-priority">' + esc(r.pr) + '</span></td>' +
        '<td class="agl-c-name">' + esc(r.name) + '</td>' +
        '<td class="agl-c-contact">' + esc(r.contact) + '</td>' +
        '<td class="agl-c-email"><span class="agl-email">' + esc(r.email) + '</span>' +
          '<button class="agl-copy" data-copy-email="' + esc(r.email) + '" aria-label="Copy email">' + ico("Copy") + '</button></td>' +
        '<td class="agl-c-roles">' + r.roles + ' roles</td>' +
        '<td class="agl-c-markets">' + r.markets + '</td>' +
        '<td class="agl-c-markup">' + r.markup + '%</td>' +
        '<td class="agl-c-comp">' + comp + '</td>' +
        '<td class="agl-c-status">' + esc(r.status) + '</td>' +
      '</tr>';
    }).join("");

    // Footer pager — the shared .agd-foot component; page switching is not
    // part of the prototype, so every enabled control is a data-stub.
    var pages = "";
    for (var i = 1; i <= pageCount; i++) {
      pages += '<button class="agd-page' + (i === 1 ? " is-on" : "") + '" data-stub="Pagination">' + i + '</button>';
    }

    return V1.crumb([
      { label: "Agencies", act: "noop" },
      { label: "Active Agencies" },
    ]) +
    '<div class="agl-card">' +
      '<div class="agl-head">' +
        '<span class="agl-head-ico">' + ico("Inbox") + '</span>' +
        '<h1 class="agl-title">Active Agencies List</h1>' +
      '</div>' +
      '<div class="agl-table-wrap">' +
        '<table class="agl-table">' +
          '<thead><tr>' +
            '<th class="agl-c-priority">Priority</th>' +
            '<th class="agl-c-name">Agency Name</th>' +
            '<th class="agl-c-contact">Contact</th>' +
            '<th class="agl-c-email">Email</th>' +
            '<th class="agl-c-roles">Roles Covered</th>' +
            '<th class="agl-c-markets">Markets</th>' +
            '<th class="agl-c-markup">Avg Markup</th>' +
            '<th class="agl-c-comp">Compliance</th>' +
            '<th class="agl-c-status">Status</th>' +
          '</tr></thead>' +
          '<tbody>' + rows + '</tbody>' +
        '</table>' +
      '</div>' +
      '<div class="agd-foot">' +
        '<span class="agd-foot-summary">Showing 1 to ' + shown + ' of ' + total + ' entries</span>' +
        '<div class="agd-pager">' +
          '<button class="agd-page agd-page--nav" disabled aria-label="Previous page">' + ico("ChevronLeft") + '</button>' +
          pages +
          '<button class="agd-page agd-page--nav" data-stub="Pagination" aria-label="Next page">' + ico("ChevronRight") + '</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function wire(app) {
    // copy email (don't trigger the row navigation)
    app.querySelectorAll("[data-copy-email]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        var email = b.getAttribute("data-copy-email");
        try { navigator.clipboard.writeText(email); } catch (er) {}
        V1.toast("Email copied");
      });
    });

    // row → agency detail (Bright Staffing)
    app.querySelectorAll("[data-agency-row]").forEach(function (tr) {
      tr.addEventListener("click", function () {
        var name = tr.getAttribute("data-agency-row");
        var emailBtn = tr.querySelector("[data-copy-email]");
        var domain = emailBtn ? (emailBtn.getAttribute("data-copy-email").split("@")[1] || "staffing.com") : "staffing.com";
        V1.state.agencyDetail = { variant: "active", name: name, domain: domain };
        V1.state.agencyTab = "detail";
        V1.render();
      });
    });
  }

  V1.pages.agenciesList = { id: "agencies-list", render: render, wire: wire };
})(window.V1);
