// =====================================================================
//  FLEX WORK V1 · pages/agency-clients  (IA version: V1)
//  ---------------------------------------------------------------------
//  Agency Member role — Dashboard → Clients. The agency's client list:
//  the Flex Work V1 Design System "Section" component (fw-section: icon
//  + title header) wrapping the DS "Table" component (fw-table, zebra
//  rows) — the same cli-* vocabulary as the Admin Clients pages
//  (styles-clients.css). Each row is a client with a placeholder avatar,
//  address, shift count and revenue. Search filters in place; the pager
//  pages through the 20-entry sample for real. Rows are inert in this
//  build (no client record yet).
//  Registers window.V1.pages.agencyClients = { render, wire }.
// =====================================================================
(function (V1) {
  "use strict";
  var ico = V1.ico, esc = V1.escapeHtml;

  var PAGE_SIZE = 10;

  // [name, address, shifts, revenue] — 20 entries, 2 pages.
  var ROWS = V1.org().agencyClients;

  function footer() {
    var page = V1.state.amClientsPage || 1;
    var total = ROWS.length;
    var lastPage = Math.max(1, Math.ceil(total / PAGE_SIZE));
    var from = (page - 1) * PAGE_SIZE + 1;
    var to = Math.min(page * PAGE_SIZE, total);
    var pages = "";
    for (var n = 1; n <= lastPage; n++) {
      pages += '<button class="fw-pg' + (n === page ? " active" : "") + '"' +
        (n === page ? "" : ' data-page="' + n + '"') + '>' + n + '</button>';
    }
    return '<div class="fw-table__footer cli-foot">' +
        '<span class="fw-table__records">Showing ' + from + ' to ' + to + ' of ' + total + ' entries</span>' +
        '<div class="fw-pagination">' +
          '<button class="fw-pg-icon' + (page === 1 ? " disabled" : "") + '"' +
            (page === 1 ? "" : ' data-page="' + (page - 1) + '"') + ' aria-label="Previous page">' + ico("ChevronLeft") + '</button>' +
          pages +
          '<button class="fw-pg-icon' + (page === lastPage ? " disabled" : "") + '"' +
            (page === lastPage ? "" : ' data-page="' + (page + 1) + '"') + ' aria-label="Next page">' + ico("ChevronRight") + '</button>' +
        '</div>' +
        '<div class="fw-table__show">' +
          '<span>Show</span>' +
          '<span class="fw-select" data-pagesize tabindex="0" role="button">10' + ico("ChevronDown") + '</span>' +
          '<span>entries</span>' +
        '</div>' +
      '</div>';
  }

  function render() {
    var page = V1.state.amClientsPage || 1;
    var slice = ROWS.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

    var rows = slice.map(function (r) {
      return '<tr class="cli-row">' +
        '<td><span class="amc-name">' +
          '<span class="amc-avatar" aria-hidden="true">' + ico("Person") + '</span>' +
          '<span>' + esc(r[0]) + '</span>' +
        '</span></td>' +
        '<td>' + esc(r[1]) + '</td>' +
        '<td>' + esc(r[2]) + '</td>' +
        '<td>' + esc(r[3]) + '</td>' +
      '</tr>';
    }).join("");

    return V1.crumb([{ label: "Dashboard - Clients" }]) +
      '<section class="fw-section cli-section">' +
        '<div class="fw-section__header cli-section__header">' +
          '<span class="fw-section__icon cli-section__icon">' + ico("BarChart") + '</span>' +
          '<span class="fw-section__title cli-section__title">Client List</span>' +
        '</div>' +
        '<div class="fw-section__body cli-section__body">' +
          '<div class="cli-search">' +
            '<input class="cli-search-input" type="text" placeholder="Search" aria-label="Search clients" />' +
            '<button class="cli-search-btn" data-search-btn aria-label="Search">' + ico("Search") + '</button>' +
          '</div>' +
          '<div class="fw-table-wrap cli-table-wrap">' +
            '<table class="fw-table cli-table amc-table">' +
              '<thead><tr>' +
                '<th class="amc-c-name"><span class="fw-th"><span class="fw-th-label">Name</span></span></th>' +
                '<th class="amc-c-addr"><span class="fw-th"><span class="fw-th-label">Address</span></span></th>' +
                '<th><span class="fw-th"><span class="fw-th-label">No. Shifts</span></span></th>' +
                '<th><span class="fw-th"><span class="fw-th-label">Revenue</span></span></th>' +
              '</tr></thead>' +
              '<tbody>' + rows + '</tbody>' +
            '</table>' +
          '</div>' +
          footer() +
        '</div>' +
      '</section>';
  }

  // Live search — filter visible rows in place (keeps input focus).
  function applyFilter(app) {
    var input = app.querySelector(".cli-search-input");
    var q = input ? input.value.trim().toLowerCase() : "";
    app.querySelectorAll(".amc-table tbody tr").forEach(function (tr) {
      var hit = !q || tr.textContent.toLowerCase().indexOf(q) !== -1;
      tr.style.display = hit ? "" : "none";
    });
  }

  function wire(app) {
    var input = app.querySelector(".cli-search-input");
    if (input) input.addEventListener("input", function () { applyFilter(app); });
    var sbtn = app.querySelector("[data-search-btn]");
    if (sbtn) sbtn.addEventListener("click", function () { if (input) input.focus(); applyFilter(app); });

    // pager — real paging over the sample
    app.querySelectorAll("[data-page]").forEach(function (b) {
      b.addEventListener("click", function () {
        V1.state.amClientsPage = parseInt(b.getAttribute("data-page"), 10) || 1;
        V1.render();
      });
    });
    var psize = app.querySelector("[data-pagesize]");
    if (psize) psize.addEventListener("click", function () {
      V1.toast("Changing the page size isn’t part of this prototype");
    });
  }

  V1.pages.agencyClients = { id: "agency-clients", render: render, wire: wire };
})(window.V1);
