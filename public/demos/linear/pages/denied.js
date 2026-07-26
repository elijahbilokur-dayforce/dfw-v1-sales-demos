// =====================================================================
//  FLEX WORK V1 · pages/denied  (IA version: V1)
//  ---------------------------------------------------------------------
//  Workforce → Denied: the denied-applicant list. A V1-styled card
//  (DS Section header — user-slash icon + "Denied" title — a rounded
//  search field and a filter-chip rail) wrapping the Flex Work V1 Design
//  System Table component (fw-table, brought in by styles-workforce.css):
//  sortable First/Last/City/Status/Active columns, zebra rows, an
//  open-in-new action per row.
//
//  Sorting and search are functional over the local sample; the filter
//  chips are inert chrome (answer with a toast).
//  Registers window.V1.pages.denied = { render, wire }.
// =====================================================================
(function (V1) {
  "use strict";
  var ico = V1.ico, esc = V1.escapeHtml;

  // Denied roster — the active org's generated denied applicants (data/*).
  var DENIED = V1.org().denied;
  // Module-local view state (sort / search / pagination).
  var ds = { sort: null, query: "", page: 1, pageSize: 10 };

  // Filter pills shown above the table (inert — answer with a toast).
  var FILTERS = ["Market", "Status", "District", "Map Area", "State", "Positions",
    "Interviewer", "Interview Date", "Interview Source", "Referral"];

  // Column model. All columns are sortable (carry the DS sort glyph).
  var COLS = [
    { key: "first",  label: "First Name", sortable: true },
    { key: "last",   label: "Last Name",  sortable: true },
    { key: "city",   label: "City",       sortable: true },
    { key: "status", label: "Status",     sortable: true },
    { key: "active", label: "Active",     sortable: true },
  ];

  function sortedRows() {
    var rows = DENIED.slice();
    // search filter over the full dataset
    var q = ds.query.trim().toLowerCase();
    if (q) {
      rows = rows.filter(function (r) {
        return (r.first + " " + r.last + " " + r.city + " " + r.status + " " + (r.active ? "true" : "false"))
          .toLowerCase().indexOf(q) !== -1;
      });
    }
    var s = ds.sort;
    if (!s) return rows;
    rows.sort(function (a, b) {
      var d;
      if (s.key === "active") d = (a.active === b.active) ? 0 : (a.active ? 1 : -1);
      else d = String(a[s.key]).toLowerCase().localeCompare(String(b[s.key]).toLowerCase());
      return s.dir === "asc" ? d : -d;
    });
    return rows;
  }

  function sortIcon(key) {
    var s = ds.sort;
    if (s && s.key === key) return ico(s.dir === "asc" ? "SortUp" : "SortDown", "fw-sort is-on");
    return ico("Sort", "fw-sort");
  }

  function render() {
    var heads = COLS.map(function (c) {
      return '<th data-sort="' + c.key + '">' +
          '<span class="fw-th"><span class="fw-th-label">' + c.label + '</span>' + sortIcon(c.key) + '</span>' +
        '</th>';
    }).join("");

    var all = sortedRows();
    var total = all.length;
    var size = ds.pageSize || 10;
    var pageCount = Math.max(1, Math.ceil(total / size));
    if (ds.page > pageCount) ds.page = pageCount;
    var page = ds.page;
    var start = (page - 1) * size;
    var end = Math.min(start + size, total);
    var slice = all.slice(start, end);

    var rows = slice.map(function (r) {
      var dataAttrs = ' data-open="1"' +
        ' data-first="' + esc(r.first) + '" data-last="' + esc(r.last) + '"' +
        ' data-city="' + esc(r.city) + '" data-status="' + esc(r.status) + '"';
      return '<tr class="wf-row"' + dataAttrs + ' role="button" tabindex="0">' +
        '<td>' + esc(r.first) + '</td>' +
        '<td>' + esc(r.last) + '</td>' +
        '<td>' + esc(r.city) + '</td>' +
        '<td>' + esc(r.status) + '</td>' +
        '<td>' + (r.active ? "True" : "False") + '</td>' +
        '<td class="wf-c-act"><button class="wf-open" aria-label="Open denied applicant">' + ico("ExternalLink") + '</button></td>' +
      '</tr>';
    }).join("");

    // footer pager (reuses the shared .agd-* pager vocabulary)
    var pageBtns = "";
    for (var i = 1; i <= pageCount; i++) {
      pageBtns += '<button class="agd-page' + (i === page ? " is-on" : "") + '" data-page="' + i + '">' + i + '</button>';
    }
    var sizes = [10, 25, 50, 100].map(function (n) {
      return '<option value="' + n + '"' + (n === size ? " selected" : "") + '>' + n + '</option>';
    }).join("");
    var showingFrom = total === 0 ? 0 : start + 1;
    var foot =
      '<div class="agd-foot">' +
        '<span class="agd-foot-summary">Showing ' + showingFrom + ' to ' + end + ' of ' + total + ' entries</span>' +
        '<div class="agd-pager">' +
          '<button class="agd-page agd-page--nav" data-page-step="-1"' + (page <= 1 ? " disabled" : "") + ' aria-label="Previous page">' + ico("ChevronLeft") + '</button>' +
          pageBtns +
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
      '</div>';

    var chips = FILTERS.map(function (f) {
      return '<button class="wf-chip" data-filter="' + esc(f) + '">' + f + '</button>';
    }).join("");

    return V1.crumb([{ label: "Denied" }]) +
      '<div class="wf-card">' +
        '<div class="wf-section-head">' +
          '<span class="wf-section-ico">' + ico("UserSlash") + '</span>' +
          '<h1 class="wf-section-title">Denied</h1>' +
        '</div>' +
        '<div class="wf-body">' +
          '<div class="wf-toolbar">' +
            '<div class="wf-search">' +
              '<input class="wf-search-input" type="text" placeholder="Search" aria-label="Search denied applicants" value="' + esc(ds.query) + '" />' +
              '<button class="wf-search-btn" data-search-btn aria-label="Search">' + ico("Search") + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="wf-chips">' + chips + '</div>' +
          '<div class="wf-table-wrap">' +
            '<table class="wf-table">' +
              '<thead><tr>' + heads + '<th class="wf-c-act"></th></tr></thead>' +
              '<tbody>' + rows + '</tbody>' +
            '</table>' +
          '</div>' +
          foot +
        '</div>' +
      '</div>';
  }

  // Re-render the app, then restore focus + caret to the search input so a
  // dataset filter (which re-renders for correct pagination) keeps typing flow.
  function rerenderKeepingSearch() {
    V1.render();
    var el = (V1.app || document).querySelector(".wf-search-input");
    if (el) { el.focus(); var n = el.value.length; try { el.setSelectionRange(n, n); } catch (e) {} }
  }

  function wire(app) {
    // header sort — asc → desc → off
    app.querySelectorAll("[data-sort]").forEach(function (th) {
      th.addEventListener("click", function () {
        var key = th.getAttribute("data-sort");
        var s = ds.sort;
        if (!s || s.key !== key) ds.sort = { key: key, dir: "asc" };
        else if (s.dir === "asc") ds.sort = { key: key, dir: "desc" };
        else ds.sort = null;
        V1.render();
      });
    });

    // search — filter the full dataset + reset to page 1 (re-renders so the
    // pager reflects the filtered result; focus is restored after render)
    var input = app.querySelector(".wf-search-input");
    if (input) input.addEventListener("input", function () { ds.query = input.value; ds.page = 1; rerenderKeepingSearch(); });
    var sbtn = app.querySelector("[data-search-btn]");
    if (sbtn) sbtn.addEventListener("click", function () { if (input) input.focus(); });

    // pagination — jump to a specific page
    app.querySelectorAll("[data-page]").forEach(function (b) {
      b.addEventListener("click", function () {
        ds.page = parseInt(b.getAttribute("data-page"), 10);
        V1.render();
      });
    });
    // pagination — prev / next
    app.querySelectorAll("[data-page-step]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (b.disabled) return;
        ds.page = (ds.page || 1) + parseInt(b.getAttribute("data-page-step"), 10);
        V1.render();
      });
    });
    // page-size select
    var sel = app.querySelector("[data-page-size]");
    if (sel) sel.addEventListener("change", function () { ds.pageSize = parseInt(sel.value, 10); ds.page = 1; V1.render(); });

    // filter chips — inert
    app.querySelectorAll("[data-filter]").forEach(function (b) {
      b.addEventListener("click", function () {
        V1.toast(b.getAttribute("data-filter") + " filter isn’t part of this prototype");
      });
    });

    // open denied applicant → navigate to the talent record detail
    function openRow(tr) {
      V1.state.talentDetail = {
        first: tr.getAttribute("data-first"),
        last: tr.getAttribute("data-last"),
        city: tr.getAttribute("data-city"),
        status: tr.getAttribute("data-status"),
        workerStatus: "Denied",
        origin: "denied",
        past: 0, active: 0, future: 0,
      };
      V1.state.talentAcc = {};
      V1.render();
    }
    app.querySelectorAll("tr.wf-row[data-open]").forEach(function (tr) {
      tr.addEventListener("click", function () { openRow(tr); });
      tr.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openRow(tr); }
      });
    });
  }

  V1.pages.denied = { id: "denied", render: render, wire: wire };
})(window.V1);
