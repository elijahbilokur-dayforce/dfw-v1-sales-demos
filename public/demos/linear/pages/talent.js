// =====================================================================
//  FLEX WORK V1 · pages/talent  (IA version: V1)
//  ---------------------------------------------------------------------
//  Workforce → Talent: the talent roster. A V1-styled card (id-card
//  header + rounded search field + a filter-chip rail) wrapping the Flex
//  Work V1 Design System Table component (fw-table, brought in by
//  styles-leads.css): sortable First/Last/Rating/Gross Earnings columns,
//  centred Past/Active/Future job counts, zebra rows, an open-in-new
//  action per row, and the DataTables-style pager footer.
//
//  Sorting and search are functional over the local sample; the filter
//  chips and pager numbers are inert chrome (answer with a toast).
//  Registers window.V1.pages.talent = { render, wire }.
// =====================================================================
(function (V1) {
  "use strict";
  var ico = V1.ico, esc = V1.escapeHtml;

  // Talent roster — the active org's generated workforce (data/*).
  var TALENT = V1.org().talent;
  // Module-local view state (sort / search / pagination).
  var ts = { sort: null, query: "", page: 1, pageSize: 10 };

  // Filter pills shown above the table (inert — answer with a toast).
  var FILTERS = ["Market", "District", "Map Area", "State", "Worker Status", "Accreditations",
    "Positions", "Joined At", "Hired At", "Past Jobs Count", "Referral", "Penalty Type",
    "Last Activity In Ideal Flex Work"];

  // Column model. `sortable` columns carry the DS sort glyph + are clickable;
  // `center` columns (job counts) centre their header + cells.
  var COLS = [
    { key: "first",  label: "First Name",     sortable: true },
    { key: "last",   label: "Last Name",      sortable: true },
    { key: "rating", label: "Rating",         sortable: true },
    { key: "past",   label: "Past",           center: true },
    { key: "active", label: "Active",         center: true },
    { key: "future", label: "Future",         center: true },
    { key: "gross",  label: "Gross Earnings", sortable: true },
  ];

  function usd(n) {
    return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function sortedRows() {
    var rows = TALENT.slice();
    // search filter over the full dataset
    var q = ts.query.trim().toLowerCase();
    if (q) {
      rows = rows.filter(function (r) {
        return (r.first + " " + r.last + " " + r.rating + " " + r.past + " " + r.active + " " + r.future + " " + r.gross)
          .toLowerCase().indexOf(q) !== -1;
      });
    }
    var s = ts.sort;
    if (!s) return rows;
    rows.sort(function (a, b) {
      var d;
      if (s.key === "rating" || s.key === "gross") d = a[s.key] - b[s.key];
      else d = String(a[s.key]).toLowerCase().localeCompare(String(b[s.key]).toLowerCase());
      return s.dir === "asc" ? d : -d;
    });
    return rows;
  }

  function sortIcon(key) {
    var s = ts.sort;
    if (s && s.key === key) return ico(s.dir === "asc" ? "SortUp" : "SortDown", "fw-sort is-on");
    return ico("Sort", "fw-sort");
  }

  function render() {
    var heads = COLS.map(function (c) {
      if (c.center) {
        return '<th class="wf-c-plain wf-c-center">' + c.label + '</th>';
      }
      if (!c.sortable) {
        return '<th class="wf-c-plain"><span class="fw-th"><span class="fw-th-label">' + c.label + '</span></span></th>';
      }
      return '<th data-sort="' + c.key + '">' +
          '<span class="fw-th"><span class="fw-th-label">' + c.label + '</span>' + sortIcon(c.key) + '</span>' +
        '</th>';
    }).join("");

    var all = sortedRows();
    var total = all.length;
    var size = ts.pageSize || 10;
    var pageCount = Math.max(1, Math.ceil(total / size));
    if (ts.page > pageCount) ts.page = pageCount;
    var page = ts.page;
    var start = (page - 1) * size;
    var end = Math.min(start + size, total);
    var slice = all.slice(start, end);

    var rows = slice.map(function (r) {
      var dataAttrs = ' data-open="1"' +
        ' data-first="' + esc(r.first) + '" data-last="' + esc(r.last) + '"' +
        ' data-rating="' + r.rating + '" data-past="' + r.past + '"' +
        ' data-active="' + r.active + '" data-future="' + r.future + '"' +
        ' data-gross="' + r.gross + '"' + (r.contractor ? ' data-contractor="1"' : "");
      // Contractors flag: flag direct-contractor workers in the roster.
      var ctrTag = (V1.flagOn("contractors") && r.contractor)
        ? '<span class="wf-tag wf-tag--contractor">Contractor</span>' : "";
      return '<tr class="wf-row"' + dataAttrs + ' role="button" tabindex="0">' +
        '<td>' + esc(r.first) + '</td>' +
        '<td><span class="wf-name-cell">' + esc(r.last) + ctrTag + '</span></td>' +
        '<td>' + r.rating.toFixed(2) + '</td>' +
        '<td class="wf-c-center">' + r.past + '</td>' +
        '<td class="wf-c-center">' + r.active + '</td>' +
        '<td class="wf-c-center">' + r.future + '</td>' +
        '<td>' + usd(r.gross) + '</td>' +
        '<td class="wf-c-act"><button class="wf-open" aria-label="Open talent">' + ico("ExternalLink") + '</button></td>' +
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

    return V1.crumb([{ label: "Talent" }]) +
      '<div class="wf-card">' +
        '<div class="wf-section-head">' +
          '<span class="wf-section-ico">' + ico("Person") + '</span>' +
          '<h1 class="wf-section-title">Talent</h1>' +
        '</div>' +
        '<div class="wf-body">' +
          '<div class="wf-toolbar">' +
            '<div class="wf-search">' +
              '<input class="wf-search-input" type="text" placeholder="Search" aria-label="Search talent" value="' + esc(ts.query) + '" />' +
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
        var s = ts.sort;
        if (!s || s.key !== key) ts.sort = { key: key, dir: "asc" };
        else if (s.dir === "asc") ts.sort = { key: key, dir: "desc" };
        else ts.sort = null;
        V1.render();
      });
    });

    // search — filter the full dataset + reset to page 1 (re-renders so the
    // pager reflects the filtered result; focus is restored after render)
    var input = app.querySelector(".wf-search-input");
    if (input) input.addEventListener("input", function () { ts.query = input.value; ts.page = 1; rerenderKeepingSearch(); });
    var sbtn = app.querySelector("[data-search-btn]");
    if (sbtn) sbtn.addEventListener("click", function () { if (input) input.focus(); });

    // pagination — jump to a specific page
    app.querySelectorAll("[data-page]").forEach(function (b) {
      b.addEventListener("click", function () {
        ts.page = parseInt(b.getAttribute("data-page"), 10);
        V1.render();
      });
    });
    // pagination — prev / next
    app.querySelectorAll("[data-page-step]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (b.disabled) return;
        ts.page = (ts.page || 1) + parseInt(b.getAttribute("data-page-step"), 10);
        V1.render();
      });
    });
    // page-size select
    var sel = app.querySelector("[data-page-size]");
    if (sel) sel.addEventListener("change", function () { ts.pageSize = parseInt(sel.value, 10); ts.page = 1; V1.render(); });

    // filter chips — inert
    app.querySelectorAll("[data-filter]").forEach(function (b) {
      b.addEventListener("click", function () {
        V1.toast(b.getAttribute("data-filter") + " filter isn’t part of this prototype");
      });
    });

    // open talent → navigate to the talent record detail
    function openRow(tr) {
      V1.state.talentDetail = {
        first: tr.getAttribute("data-first"),
        last: tr.getAttribute("data-last"),
        rating: parseFloat(tr.getAttribute("data-rating")) || 0,
        past: parseInt(tr.getAttribute("data-past"), 10) || 0,
        active: parseInt(tr.getAttribute("data-active"), 10) || 0,
        future: parseInt(tr.getAttribute("data-future"), 10) || 0,
        gross: parseFloat(tr.getAttribute("data-gross")) || 0,
        workerStatus: "Active",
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

  V1.pages.talent = { id: "talent", render: render, wire: wire };
})(window.V1);
