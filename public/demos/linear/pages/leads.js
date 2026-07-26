// =====================================================================
//  FLEX WORK V1 · pages/leads  (IA version: V1)
//  ---------------------------------------------------------------------
//  Leads: the inbound-lead list. A V1-styled page (id-card header +
//  divider, rounded search field, sortable DataTable with zebra rows and
//  an open-in-new action per row, and a DataTables-style pager footer:
//  "Showing X to Y of Z entries", numbered pages and a page-size select).
//
//  Sorting and search are functional over the local sample; the pager
//  numbers and total reflect the production scale (inert beyond page 1).
//  Bespoke legacy components (NOT Everest): see styles-leads.css.
//  Registers window.V1.pages.leads = { render, wire }.
// =====================================================================
(function (V1) {
  "use strict";
  var ico = V1.ico, esc = V1.escapeHtml;

  // Inbound leads (page 1 of the production list). Each lead has been
  // converted into a client record — the `kind` + `company` name link it
  // to a real row in the Clients tables (pages/clients.js), so opening a
  // lead jumps to the Company / Division / Unit / Sub-Unit it became. The
  // four record types are interleaved so the list reads as a real mix.
  // Inbound leads — the active org's generated leads, each linking to a
  // real client record (company / division / unit / sub-unit) in this org.
  var LEADS = V1.org().leads;
  var TOTAL = "7283", PAGES = 729;

  // Module-local view state (sort / search / page size). The list view
  // doesn't need to live in the global app state.
  var ls = { sort: null, query: "", pageSize: 10 };

  // MM/DD/YYYY → sortable number.
  function dateVal(s) {
    var p = String(s).split("/");
    if (p.length !== 3) return 0;
    return parseInt(p[2], 10) * 10000 + parseInt(p[0], 10) * 100 + parseInt(p[1], 10);
  }

  function sortedRows() {
    var rows = LEADS.slice();
    var s = ls.sort;
    if (!s) return rows;
    rows.sort(function (a, b) {
      var d;
      if (s.key === "joined") d = dateVal(a.joined) - dateVal(b.joined);
      else d = String(a[s.key]).toLowerCase().localeCompare(String(b[s.key]).toLowerCase());
      return s.dir === "asc" ? d : -d;
    });
    return rows;
  }

  // Column model (header label → row key).
  var COLS = [
    { key: "joined",  label: "Joined" },
    { key: "first",   label: "First Name" },
    { key: "last",    label: "Last Name" },
    { key: "email",   label: "Email" },
    { key: "company", label: "Company" },
    { key: "address", label: "Address" },
  ];

  function sortIcon(key) {
    var s = ls.sort;
    if (s && s.key === key) return ico(s.dir === "asc" ? "SortUp" : "SortDown", "leads-sort is-on");
    return ico("Sort", "leads-sort");
  }

  function render() {
    // Sortable headers — label + sort glyph, on the shared .agl-table.
    var heads = COLS.map(function (c) {
      var active = ls.sort && ls.sort.key === c.key;
      return '<th class="' + (active ? "is-emph" : "") + '" data-sort="' + c.key + '">' +
          '<span class="leads-th"><span>' + c.label + '</span>' + sortIcon(c.key) + '</span>' +
        '</th>';
    }).join("");

    var rows = sortedRows().map(function (r) {
      return '<tr class="leads-row leads-row--link" data-lead-kind="' + esc(r.kind) + '" data-lead-target="' + esc(r.company) + '">' +
        '<td>' + esc(r.joined) + '</td>' +
        '<td>' + esc(r.first) + '</td>' +
        '<td>' + esc(r.last) + '</td>' +
        '<td>' + esc(r.email) + '</td>' +
        '<td>' + esc(r.company) + '</td>' +
        '<td>' + esc(r.address) + '</td>' +
        '<td class="leads-c-act"><span class="leads-open" aria-hidden="true">' + ico("ExternalLink") + '</span></td>' +
      '</tr>';
    }).join("");

    // pager numbers: 1 2 3 4 5 … 729
    var nums = [1, 2, 3, 4, 5].map(function (n) {
      return '<button class="leads-pg' + (n === 1 ? " is-active" : "") + '" data-page="' + n + '">' + n + '</button>';
    }).join("") +
      '<span class="leads-pg-dots">' + ico("Ellipsis") + '</span>' +
      '<button class="leads-pg" data-page="' + PAGES + '">' + PAGES + '</button>';

    var sizes = [10, 25, 50, 100].map(function (n) {
      return '<option value="' + n + '"' + (n === ls.pageSize ? " selected" : "") + '>' + n + '</option>';
    }).join("");

    return V1.crumb([{ label: "Leads" }]) +
      '<div class="agl-card">' +
        '<div class="agl-head">' +
          '<span class="agl-head-ico">' + ico("PersonLines") + '</span>' +
          '<h1 class="agl-title">Leads</h1>' +
        '</div>' +
        '<div class="agl-filters leads-filters">' +
          '<div class="leads-search">' +
            '<input class="leads-search-input" type="text" placeholder="Search" aria-label="Search leads" value="' + esc(ls.query) + '" />' +
            '<button class="leads-search-btn" data-search-btn aria-label="Search">' + ico("Search") + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="agl-table-wrap">' +
          '<table class="agl-table leads-table">' +
            '<thead><tr>' + heads + '<th class="leads-c-act"></th></tr></thead>' +
            '<tbody>' + rows + '</tbody>' +
          '</table>' +
        '</div>' +
        '<div class="leads-foot">' +
          '<span class="leads-records" data-pager-info>Showing 1 to ' + Math.min(LEADS.length, ls.pageSize) + ' of ' + TOTAL + ' entries</span>' +
          '<div class="leads-pagination">' +
            '<button class="leads-pg-icon is-disabled" data-page="prev" aria-label="Previous page">' + ico("ChevronLeft") + '</button>' +
            nums +
            '<button class="leads-pg-icon" data-page="next" aria-label="Next page">' + ico("ChevronRight") + '</button>' +
          '</div>' +
          '<div class="leads-show">' +
            '<span>Show</span>' +
            '<span class="leads-select"><select class="leads-select-el" aria-label="Entries per page">' + sizes + '</select>' + ico("ChevronDown", "leads-select-chev") + '</span>' +
            '<span>entries</span>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  // Re-apply the current search query to the live rows (no re-render, so
  // the input keeps focus while typing) and update the pager info line.
  function applyFilter(app) {
    var q = ls.query.trim().toLowerCase();
    var trs = app.querySelectorAll(".leads-table tbody tr");
    var shown = 0;
    trs.forEach(function (tr) {
      var hit = !q || tr.textContent.toLowerCase().indexOf(q) !== -1;
      tr.style.display = hit ? "" : "none";
      if (hit) shown++;
    });
    var info = app.querySelector("[data-pager-info]");
    if (info) {
      info.textContent = q
        ? "Showing 1 to " + shown + " of " + shown + " entries (filtered from " + TOTAL + " total entries)"
        : "Showing 1 to " + Math.min(LEADS.length, ls.pageSize) + " of " + TOTAL + " entries";
    }
  }

  function wire(app) {
    // header sort — desc → asc → off
    app.querySelectorAll("[data-sort]").forEach(function (th) {
      th.addEventListener("click", function () {
        var key = th.getAttribute("data-sort");
        var s = ls.sort;
        if (!s || s.key !== key) ls.sort = { key: key, dir: "asc" };
        else if (s.dir === "asc") ls.sort = { key: key, dir: "desc" };
        else ls.sort = null;
        V1.render();
      });
    });

    // search — filter in place (keeps focus)
    var input = app.querySelector(".leads-search-input");
    if (input) {
      input.addEventListener("input", function () { ls.query = input.value; applyFilter(app); });
    }
    var sbtn = app.querySelector("[data-search-btn]");
    if (sbtn) sbtn.addEventListener("click", function () { if (input) input.focus(); applyFilter(app); });

    // open a converted lead → jump to the client record it became
    app.querySelectorAll("[data-lead-target]").forEach(function (tr) {
      tr.addEventListener("click", function () {
        V1.openClientByName(tr.getAttribute("data-lead-kind"), tr.getAttribute("data-lead-target"));
      });
    });

    // page size
    var sel = app.querySelector(".leads-select-el");
    if (sel) sel.addEventListener("change", function () { ls.pageSize = parseInt(sel.value, 10); V1.render(); });

    // pager numbers / arrows — only page 1 is in this prototype
    app.querySelectorAll("[data-page]").forEach(function (b) {
      b.addEventListener("click", function () {
        var p = b.getAttribute("data-page");
        if (p === "1") return;
        if (b.classList.contains("is-disabled")) return;
        V1.toast("Additional lead pages aren’t part of this prototype");
      });
    });

    // apply any persisted query on (re)render
    applyFilter(app);
  }

  V1.pages.leads = { id: "leads", render: render, wire: wire };
})(window.V1);
