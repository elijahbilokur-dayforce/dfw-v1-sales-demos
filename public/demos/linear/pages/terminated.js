// =====================================================================
//  FLEX WORK V1 · pages/terminated  (IA version: V1)
//  ---------------------------------------------------------------------
//  Workforce → Terminated: the terminated-worker list. A V1-styled card
//  (DS Section header — user-times icon + "Terminated" title — a rounded
//  search field and a filter-chip rail) wrapping the Flex Work V1 Design
//  System Table component (fw-table, brought in by styles-workforce.css):
//  sortable First/Last/Termination Date columns, plain Jobs Worked /
//  Gross Bookings / Employee ID columns, zebra rows, an open-in-new
//  action per row.
//
//  Sorting and search are functional over the local sample; the filter
//  chips are inert chrome (answer with a toast).
//  Registers window.V1.pages.terminated = { render, wire }.
// =====================================================================
(function (V1) {
  "use strict";
  var ico = V1.ico, esc = V1.escapeHtml;

  // Terminated roster — the active org's generated terminated workers (data/*).
  var TERMINATED = V1.org().terminated;
  // Module-local view state (sort / search / pagination).
  var tm = { sort: null, query: "", page: 1, size: 10 };

  // Filter pills shown above the table (inert — answer with a toast).
  var FILTERS = ["Market", "District", "Map Area", "State", "Positions",
    "Termination Date", "Referral", "Accreditations"];

  // Column model. First / Last / Termination Date carry the DS sort glyph;
  // Jobs Worked / Gross Bookings / Employee ID are plain (no sort).
  var COLS = [
    { key: "first", label: "First Name",       sortable: true },
    { key: "last",  label: "Last Name",        sortable: true },
    { key: "term",  label: "Termination Date", sortable: true },
    { key: "jobs",  label: "Jobs Worked" },
    { key: "gross", label: "Gross Bookings" },
    { key: "empId", label: "Employee ID" },
  ];

  function usd(n) {
    return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  // MM/DD/YYYY → sortable number (empty → 0 so it sorts to the bottom asc).
  function dateVal(s) {
    var p = String(s).split("/");
    if (p.length !== 3) return 0;
    return parseInt(p[2], 10) * 10000 + parseInt(p[0], 10) * 100 + parseInt(p[1], 10);
  }

  function sortedRows() {
    var rows = TERMINATED.slice();
    var s = tm.sort;
    if (!s) return rows;
    rows.sort(function (a, b) {
      var d;
      if (s.key === "term") d = dateVal(a.term) - dateVal(b.term);
      else d = String(a[s.key]).toLowerCase().localeCompare(String(b[s.key]).toLowerCase());
      return s.dir === "asc" ? d : -d;
    });
    return rows;
  }

  // Sorted rows narrowed by the search query (over every column).
  function matchedRows() {
    var q = tm.query.trim().toLowerCase();
    var rows = sortedRows();
    if (!q) return rows;
    return rows.filter(function (r) {
      var hay = (r.first + " " + r.last + " " + r.term + " " + r.jobs + " " + usd(r.gross) + " " + r.empId).toLowerCase();
      return hay.indexOf(q) !== -1;
    });
  }

  function sortIcon(key) {
    var s = tm.sort;
    if (s && s.key === key) return ico(s.dir === "asc" ? "SortUp" : "SortDown", "fw-sort is-on");
    return ico("Sort", "fw-sort");
  }

  function render() {
    var heads = COLS.map(function (c) {
      if (!c.sortable) {
        return '<th class="wf-c-plain"><span class="fw-th"><span class="fw-th-label">' + c.label + '</span></span></th>';
      }
      return '<th data-sort="' + c.key + '">' +
          '<span class="fw-th"><span class="fw-th-label">' + c.label + '</span>' + sortIcon(c.key) + '</span>' +
        '</th>';
    }).join("");

    // Filter → paginate. Clamp the page in case the filtered set shrank.
    var all = matchedRows();
    var total = all.length;
    var pageCount = Math.max(1, Math.ceil(total / tm.size));
    if (tm.page > pageCount) tm.page = pageCount;
    var start = (tm.page - 1) * tm.size;
    var end = Math.min(start + tm.size, total);
    var slice = all.slice(start, end);

    var rows = slice.map(function (r) {
      var dataAttrs = ' data-open="1"' +
        ' data-first="' + esc(r.first) + '" data-last="' + esc(r.last) + '"' +
        ' data-term="' + esc(r.term) + '" data-jobs="' + r.jobs + '"' +
        ' data-gross="' + r.gross + '" data-empid="' + esc(r.empId) + '"';
      return '<tr class="wf-row"' + dataAttrs + ' role="button" tabindex="0">' +
        '<td>' + esc(r.first) + '</td>' +
        '<td>' + esc(r.last) + '</td>' +
        '<td>' + esc(r.term) + '</td>' +
        '<td>' + r.jobs + '</td>' +
        '<td>' + usd(r.gross) + '</td>' +
        '<td>' + esc(r.empId) + '</td>' +
        '<td class="wf-c-act"><button class="wf-open" aria-label="Open terminated worker">' + ico("ExternalLink") + '</button></td>' +
      '</tr>';
    }).join("") ||
      '<tr class="wf-empty-row"><td colspan="' + (COLS.length + 1) + '">No terminated workers match your search.</td></tr>';

    var chips = FILTERS.map(function (f) {
      return '<button class="wf-chip" data-filter="' + esc(f) + '">' + f + '</button>';
    }).join("");

    // Footer pager — reuses the design-system .agd-foot treatment.
    var pageBtns = "";
    for (var i = 1; i <= pageCount; i++) {
      pageBtns += '<button class="agd-page' + (i === tm.page ? " is-on" : "") + '" data-page="' + i + '">' + i + '</button>';
    }
    var sizes = [10, 25, 50, 100].map(function (n) {
      return '<option value="' + n + '"' + (n === tm.size ? " selected" : "") + '>' + n + '</option>';
    }).join("");
    var showingFrom = total === 0 ? 0 : start + 1;
    var foot =
      '<div class="agd-foot">' +
        '<span class="agd-foot-summary">Showing ' + showingFrom + ' to ' + end + ' of ' + total + ' entries</span>' +
        '<div class="agd-pager">' +
          '<button class="agd-page agd-page--nav" data-page-step="-1"' + (tm.page <= 1 ? " disabled" : "") + ' aria-label="Previous page">' + ico("ChevronLeft") + '</button>' +
          pageBtns +
          '<button class="agd-page agd-page--nav" data-page-step="1"' + (tm.page >= pageCount ? " disabled" : "") + ' aria-label="Next page">' + ico("ChevronRight") + '</button>' +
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

    return V1.crumb([{ label: "Terminated" }]) +
      '<div class="wf-card">' +
        '<div class="wf-section-head">' +
          '<span class="wf-section-ico">' + ico("UserTimes") + '</span>' +
          '<h1 class="wf-section-title">Terminated</h1>' +
        '</div>' +
        '<div class="wf-body">' +
          '<div class="wf-toolbar">' +
            '<div class="wf-search">' +
              '<input class="wf-search-input" type="text" placeholder="Search" aria-label="Search terminated workers" value="' + esc(tm.query) + '" />' +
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

  // Re-render and restore focus + caret to the search field, so search
  // re-filters the full dataset (and re-paginates) while typing.
  function refocusSearch() {
    var el = document.querySelector(".proto-app .wf-search-input");
    if (el) { el.focus(); var v = el.value; try { el.setSelectionRange(v.length, v.length); } catch (e) {} }
  }

  function wire(app) {
    // header sort — asc → desc → off
    app.querySelectorAll("[data-sort]").forEach(function (th) {
      th.addEventListener("click", function () {
        var key = th.getAttribute("data-sort");
        var s = tm.sort;
        if (!s || s.key !== key) tm.sort = { key: key, dir: "asc" };
        else if (s.dir === "asc") tm.sort = { key: key, dir: "desc" };
        else tm.sort = null;
        V1.render();
      });
    });

    // search — re-filter the full dataset + reset to page 1, then refocus
    var input = app.querySelector(".wf-search-input");
    if (input) input.addEventListener("input", function () {
      tm.query = input.value; tm.page = 1; V1.render(); refocusSearch();
    });
    var sbtn = app.querySelector("[data-search-btn]");
    if (sbtn) sbtn.addEventListener("click", function () { if (input) input.focus(); });

    // filter chips — inert
    app.querySelectorAll("[data-filter]").forEach(function (b) {
      b.addEventListener("click", function () {
        V1.toast(b.getAttribute("data-filter") + " filter isn’t part of this prototype");
      });
    });

    // pagination — jump to page
    app.querySelectorAll("[data-page]").forEach(function (b) {
      b.addEventListener("click", function () {
        tm.page = parseInt(b.getAttribute("data-page"), 10);
        V1.render();
      });
    });

    // pagination — prev / next
    app.querySelectorAll("[data-page-step]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (b.disabled) return;
        tm.page = (tm.page || 1) + parseInt(b.getAttribute("data-page-step"), 10);
        V1.render();
      });
    });

    // page-size select
    var sel = app.querySelector("[data-page-size]");
    if (sel) sel.addEventListener("change", function () {
      tm.size = parseInt(sel.value, 10); tm.page = 1; V1.render();
    });

    // open terminated worker → navigate to the talent record detail
    function openRow(tr) {
      V1.state.talentDetail = {
        first: tr.getAttribute("data-first"),
        last: tr.getAttribute("data-last"),
        term: tr.getAttribute("data-term") || "N/A",
        empId: tr.getAttribute("data-empid") || "N/A",
        jobs: parseInt(tr.getAttribute("data-jobs"), 10) || 0,
        gross: parseFloat(tr.getAttribute("data-gross")) || 0,
        workerStatus: "Terminated",
        origin: "terminated",
        active: 0, future: 0,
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

  V1.pages.terminated = { id: "terminated", render: render, wire: wire };
})(window.V1);
