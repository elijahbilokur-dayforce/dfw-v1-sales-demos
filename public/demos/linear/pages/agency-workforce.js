// =====================================================================
//  FLEX WORK V1 · pages/agency-workforce  (IA version: V1)
//  ---------------------------------------------------------------------
//  Agency Member role — Workforce → Active / Suspended / Terminated.
//  The agency portal's own worker lists, rebuilt 1:1 from the supplied
//  production screenshots on the Admin Workforce components (wf-card /
//  wf-section-head / wf-search / wf-chips / wf-table + the agd-foot
//  pager, styles-workforce.css) with the agency-only differences: a
//  "Workforce - <List>" section title, Phone Number + Status columns
//  between the name and the Past / Active / Future counts, no per-row
//  open action, and a primary New Worker pill on the Active header.
//
//  Sorting, search and the pager are functional over the generated
//  sample (data/generate.js → agencyWorkforce); the filter chips and
//  New Worker are inert chrome (toast). Per the production footer, the
//  pager numbers only render past one page, and the "Showing…" summary
//  hides when the list is empty ("No Data").
//  Registers window.V1.pages.agencyWorkforce = { render, wire }.
// =====================================================================
(function (V1) {
  "use strict";
  var ico = V1.ico, esc = V1.escapeHtml;

  // The agency's own roster (Active / Suspended / Terminated), generated
  // per org in data/generate.js.
  var DATA = V1.org().agencyWorkforce;

  // Per-list chrome — section title suffix + the filter-chip rail
  // (from the production screenshots; chips are inert).
  var TABS = {
    active:     { label: "Active",     chips: ["Past Jobs Count", "Last Booking Started At"] },
    suspended:  { label: "Suspended",  chips: ["Past Jobs Count", "Last Booking Started At", "Suspended At"] },
    terminated: { label: "Terminated", chips: ["Past Jobs Count", "Last Booking Started At", "Termination Date"] },
  };

  // Column model — First / Last / Phone / Status / Gross carry the DS
  // sort glyph; the Past / Active / Future counts are plain.
  var COLS = [
    { key: "first",  label: "First Name",     sortable: true },
    { key: "last",   label: "Last Name",      sortable: true },
    { key: "phone",  label: "Phone Number",   sortable: true },
    { key: "status", label: "Status",         sortable: true },
    { key: "past",   label: "Past" },
    { key: "active", label: "Active" },
    { key: "future", label: "Future" },
    { key: "gross",  label: "Gross Earnings", sortable: true },
  ];

  // Module-local view state, kept per list so switching tabs preserves
  // each one's sort / search / page.
  var vs = {
    active:     { sort: null, query: "", page: 1, size: 10 },
    suspended:  { sort: null, query: "", page: 1, size: 10 },
    terminated: { sort: null, query: "", page: 1, size: 10 },
  };

  function usd(n) {
    var c = V1.CURRENCY || { symbol: "$", locale: "en-US" };
    return c.symbol + Number(n).toLocaleString(c.locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function rows(tab) {
    var m = vs[tab];
    var out = (DATA[tab] || []).slice();
    var q = m.query.trim().toLowerCase();
    if (q) {
      out = out.filter(function (r) {
        return (r.first + " " + r.last + " " + r.phone + " " + r.status + " " +
          r.past + " " + r.active + " " + r.future + " " + usd(r.gross)).toLowerCase().indexOf(q) !== -1;
      });
    }
    var s = m.sort;
    if (!s) return out;
    out.sort(function (a, b) {
      var d;
      if (s.key === "gross") d = a.gross - b.gross;
      else d = String(a[s.key]).toLowerCase().localeCompare(String(b[s.key]).toLowerCase());
      return s.dir === "asc" ? d : -d;
    });
    return out;
  }

  function sortIcon(tab, key) {
    var s = vs[tab].sort;
    if (s && s.key === key) return ico(s.dir === "asc" ? "SortUp" : "SortDown", "fw-sort is-on");
    return ico("Sort", "fw-sort");
  }

  function render() {
    var tab = V1.state.amWfTab || "active";
    var t = TABS[tab] || TABS.active;
    var m = vs[tab];

    var heads = COLS.map(function (c) {
      if (!c.sortable) {
        return '<th class="wf-c-plain"><span class="fw-th"><span class="fw-th-label">' + c.label + '</span></span></th>';
      }
      return '<th data-sort="' + c.key + '">' +
          '<span class="fw-th"><span class="fw-th-label">' + c.label + '</span>' + sortIcon(tab, c.key) + '</span>' +
        '</th>';
    }).join("");

    // Filter → paginate. Clamp the page in case the filtered set shrank.
    var all = rows(tab);
    var total = all.length;
    var pageCount = Math.max(1, Math.ceil(total / m.size));
    if (m.page > pageCount) m.page = pageCount;
    var start = (m.page - 1) * m.size;
    var end = Math.min(start + m.size, total);
    var slice = all.slice(start, end);

    var body = slice.map(function (r) {
      return '<tr>' +
        '<td>' + esc(r.first) + '</td>' +
        '<td>' + esc(r.last) + '</td>' +
        '<td>' + esc(r.phone) + '</td>' +
        '<td>' + esc(r.status) + '</td>' +
        '<td>' + r.past + '</td>' +
        '<td>' + r.active + '</td>' +
        '<td>' + r.future + '</td>' +
        '<td>' + usd(r.gross) + '</td>' +
      '</tr>';
    }).join("") ||
      '<tr class="wf-empty-row"><td colspan="' + COLS.length + '">No Data</td></tr>';

    var chips = t.chips.map(function (f) {
      return '<button class="wf-chip" data-filter="' + esc(f) + '">' + f + '</button>';
    }).join("");

    // Footer — DS pager. Matches the production footer: the "Showing…"
    // summary hides on an empty list, the page numbers only render when
    // there is more than one page, and the Show select is always there.
    var pager = "";
    if (pageCount > 1) {
      var pageBtns = "";
      for (var i = 1; i <= pageCount; i++) {
        pageBtns += '<button class="agd-page' + (i === m.page ? " is-on" : "") + '" data-page="' + i + '">' + i + '</button>';
      }
      pager =
        '<div class="agd-pager">' +
          '<button class="agd-page agd-page--nav" data-page-step="-1"' + (m.page <= 1 ? " disabled" : "") + ' aria-label="Previous page">' + ico("ChevronLeft") + '</button>' +
          pageBtns +
          '<button class="agd-page agd-page--nav" data-page-step="1"' + (m.page >= pageCount ? " disabled" : "") + ' aria-label="Next page">' + ico("ChevronRight") + '</button>' +
        '</div>';
    }
    var sizes = [10, 25, 50, 100].map(function (n) {
      return '<option value="' + n + '"' + (n === m.size ? " selected" : "") + '>' + n + '</option>';
    }).join("");
    var summary = total > 0
      ? 'Showing ' + (start + 1) + ' to ' + end + ' of ' + total + ' entries'
      : "";
    var foot =
      '<div class="agd-foot">' +
        '<span class="agd-foot-summary">' + summary + '</span>' +
        pager +
        '<div class="agd-foot-show">' +
          '<span>Show</span>' +
          '<div class="agd-select-wrap">' +
            '<select class="agd-select" data-page-size aria-label="Entries per page">' + sizes + '</select>' +
            '<span class="agd-select-caret proto-ico" data-icon="ChevronDown" aria-hidden="true"></span>' +
          '</div>' +
          '<span>entries</span>' +
        '</div>' +
      '</div>';

    var addBtn = tab === "active"
      ? '<div class="awf-head-actions">' +
          '<button class="proto-btn proto-btn--primary cmp-add" data-new-worker>' + ico("CirclePlus") + '<span>New Worker</span></button>' +
        '</div>'
      : "";

    return V1.crumb([{ label: "Workforce - " + t.label }]) +
      '<div class="wf-card awf-card" data-screen-label="Agency Workforce - ' + t.label + '">' +
        '<div class="wf-section-head">' +
          '<span class="wf-section-ico">' + ico("Person") + '</span>' +
          '<h1 class="wf-section-title">Workforce - ' + t.label + '</h1>' +
          addBtn +
        '</div>' +
        '<div class="wf-body">' +
          '<div class="wf-toolbar">' +
            '<div class="wf-search">' +
              '<input class="wf-search-input" type="text" placeholder="Search" aria-label="Search workforce" value="' + esc(m.query) + '" />' +
              '<button class="wf-search-btn" data-search-btn aria-label="Search">' + ico("Search") + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="wf-chips">' + chips + '</div>' +
          '<div class="wf-table-wrap">' +
            '<table class="wf-table awf-table">' +
              '<thead><tr>' + heads + '</tr></thead>' +
              '<tbody>' + body + '</tbody>' +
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
    var tab = V1.state.amWfTab || "active";
    var m = vs[tab];

    // header sort — asc → desc → off
    app.querySelectorAll("[data-sort]").forEach(function (th) {
      th.addEventListener("click", function () {
        var key = th.getAttribute("data-sort");
        var s = m.sort;
        if (!s || s.key !== key) m.sort = { key: key, dir: "asc" };
        else if (s.dir === "asc") m.sort = { key: key, dir: "desc" };
        else m.sort = null;
        V1.render();
      });
    });

    // search — re-filter the full dataset + reset to page 1, then refocus
    var input = app.querySelector(".wf-search-input");
    if (input) input.addEventListener("input", function () {
      m.query = input.value; m.page = 1; V1.render(); refocusSearch();
    });
    var sbtn = app.querySelector("[data-search-btn]");
    if (sbtn) sbtn.addEventListener("click", function () { if (input) input.focus(); });

    // filter chips — inert
    app.querySelectorAll("[data-filter]").forEach(function (b) {
      b.addEventListener("click", function () {
        V1.toast(b.getAttribute("data-filter") + " filter isn’t part of this prototype");
      });
    });

    // New Worker — inert
    var add = app.querySelector("[data-new-worker]");
    if (add) add.addEventListener("click", function () {
      V1.toast("New Worker isn’t part of this prototype");
    });

    // pagination — jump to page
    app.querySelectorAll("[data-page]").forEach(function (b) {
      b.addEventListener("click", function () {
        m.page = parseInt(b.getAttribute("data-page"), 10);
        V1.render();
      });
    });

    // pagination — prev / next
    app.querySelectorAll("[data-page-step]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (b.disabled) return;
        m.page = (m.page || 1) + parseInt(b.getAttribute("data-page-step"), 10);
        V1.render();
      });
    });

    // page-size select
    var sel = app.querySelector("[data-page-size]");
    if (sel) sel.addEventListener("change", function () {
      m.size = parseInt(sel.value, 10); m.page = 1; V1.render();
    });
  }

  V1.pages.agencyWorkforce = { id: "agency-workforce", render: render, wire: wire };
})(window.V1);
