// =====================================================================
//  FLEX WORK V1 · pages/agency-jobs  (IA version: V1)
//  ---------------------------------------------------------------------
//  Agency Member role — Jobs → Past / Active / Future. The agency
//  portal's booking lists, rebuilt 1:1 from the supplied screenshots on
//  the Admin Jobs components (jobs-tabs / jobs-search / jobs-filter /
//  jobs-table, styles-jobs.css) with the agency-only columns: an
//  Establishment cell with the placeholder client avatar (amc-avatar),
//  Bill / Est. Bill, Status and a per-row external-link glyph. Active
//  adds a Start column. Multi-day bookings expand into per-day shift
//  rows via the shared jobs helpers (rangeDays / splitFill). Search
//  filters in place; clicking a row (or its external-link glyph) opens
//  the agency job record (V1.openAgencyJob, pages/agency-job-detail.js);
//  the pager is inert chrome (toast).
//  Registers window.V1.pages.agencyJobs = { render, wire }.
// =====================================================================
(function (V1) {
  "use strict";
  var ico = V1.ico, esc = V1.escapeHtml, toast = V1.toast;

  var DATA = V1.org().agencyJobs;

  // Filter chips per tab (from the screenshots).
  var FILTERS = {
    past:   ["Map Area", "Booked On", "Booked Positions", "Accreditations"],
    active: ["Map Area", "Booked On", "Booked Positions", "Shifts Unfulfilled", "Accreditations"],
    future: ["Map Area", "Booked On", "Booked Positions", "Shifts Unfulfilled", "Accreditations"],
  };

  var CRUMB = { past: "Jobs - Past", active: "Jobs - Active", future: "Jobs - Future" };

  // ============================================================
  //  Fragments (same vocabulary as pages/jobs.js)
  // ============================================================
  function tabBar(active) {
    function tab(id, label) {
      return '<button class="jobs-tab' + (active === id ? " active" : "") + '" data-amjobstab="' + id + '">' + label + '</button>';
    }
    return '<div class="jobs-tabs">' + tab("past", "Past") + tab("active", "Active") + tab("future", "Future") + '</div>';
  }

  function searchBox() {
    return '<div class="jobs-search">' +
      '<input class="jobs-search__input" type="text" placeholder="Search" aria-label="Search jobs" data-amjsearch />' +
      '<button class="jobs-search__btn" data-amjsearch-btn aria-label="Search">' + ico("Search") + '</button>' +
    '</div>';
  }

  function filterChips(tab) {
    return '<div class="jobs-filters">' + (FILTERS[tab] || []).map(function (f) {
      return '<button class="jobs-filter" data-stub="' + esc(f) + ' filter">' + esc(f) + '</button>';
    }).join("") + '</div>';
  }

  function th(label, cls, sortable) {
    return '<th class="' + (cls || "") + (sortable ? " is-sortable" : "") + '">' +
      '<span class="fw-th"><span class="fw-th-label">' + esc(label) + '</span>' +
      (sortable ? ico("Sort", "fw-sort") : "") + '</span></th>';
  }

  function badges(fill) {
    return '<span class="jobs-fill">' + (fill || []).map(function (b) {
      return '<span class="jobs-badge jobs-badge--' + b[0] + '">' + esc(b[1]) + '</span>';
    }).join("") + '</span>';
  }

  function markerCell(r, gid) {
    if (r.expand) return '<button class="jobs-expand" data-amjexpand="' + gid + '" aria-expanded="false" aria-label="Expand shift breakdown">' + ico("Plus") + '</button>';
    if (r.recurring) return '<span class="jobs-recurring" aria-label="Recurring">' + ico("CirclePause") + '</span>';
    return "";
  }

  function dateCell(r) {
    return '<span class="jobs-datecell">' + esc(r.date) +
      (r.multi ? '<span class="jobs-multi">Multi</span>' : "") + '</span>';
  }

  // Establishment cell — placeholder client avatar (agency Clients page
  // vocabulary) + name.
  function estCell(name) {
    return '<span class="amc-name amj-est">' +
      '<span class="amc-avatar" aria-hidden="true">' + ico("Person") + '</span>' +
      '<span>' + esc(name) + '</span>' +
    '</span>';
  }

  function extCell() {
    return '<button class="amj-ext" data-amjext aria-label="Open job record">' + ico("ExternalLink") + '</button>';
  }

  // DS pager footer — single page over the sample; page size is inert.
  function footer(total) {
    return '<div class="fw-table__footer amj-foot">' +
        '<span class="fw-table__records">Showing 1 to ' + total + ' of ' + total + ' entries</span>' +
        '<div class="fw-pagination">' +
          '<button class="fw-pg-icon disabled" aria-label="Previous page">' + ico("ChevronLeft") + '</button>' +
          '<button class="fw-pg active">1</button>' +
          '<button class="fw-pg-icon disabled" aria-label="Next page">' + ico("ChevronRight") + '</button>' +
        '</div>' +
        '<div class="fw-table__show">' +
          '<span>Show</span>' +
          '<span class="fw-select" data-amjpagesize tabindex="0" role="button">10' + ico("ChevronDown") + '</span>' +
          '<span>entries</span>' +
        '</div>' +
      '</div>';
  }

  // Multi-day child rows — per-day shift breakdown, synthesized from the
  // booking's date range + aggregate fulfillment via the shared Admin
  // jobs helpers. Blank in the identity + billing columns.
  function childRows(r, gid, hasStart) {
    var days = V1.pages.jobs.rangeDays(r.date);
    var fills = V1.pages.jobs.splitFill(r.fill, days.length);
    return days.map(function (day, i) {
      var last = i === days.length - 1;
      return '<tr class="jobs-row jobs-child-row' + (last ? " is-last-child" : "") + '" data-amjchild="' + gid + '" hidden>' +
        '<td class="amj-c-marker"></td>' +
        '<td class="amj-c-est"></td>' +
        '<td class="amj-c-name">' + esc(r.name || "") + '</td>' +
        '<td class="amj-c-date"><span class="jobs-datecell">' + esc(day) + '</span></td>' +
        (hasStart ? '<td class="amj-c-start">' + esc(r.start || "") + '</td>' : "") +
        '<td class="amj-c-loc">' + esc(r.loc) + '</td>' +
        '<td class="amj-c-fill">' + badges([fills[i]]) + '</td>' +
        '<td class="amj-c-bill"></td>' +
        '<td class="amj-c-status"></td>' +
        '<td class="amj-c-ext"></td>' +
      '</tr>';
    }).join("");
  }

  // ============================================================
  //  Render
  // ============================================================
  function render() {
    var tab = V1.state.amJobsTab || "past";
    var rows = DATA[tab] || [];
    var hasStart = tab === "active";
    var billLabel = tab === "past" ? "Bill" : "Est. Bill";

    var head = '<tr>' +
      '<th class="amj-c-marker"></th>' +
      th("Establishment", "amj-c-est", true) +
      th("Name", "amj-c-name") +
      th("Date", "amj-c-date", true) +
      (hasStart ? th("Start", "amj-c-start", true) : "") +
      th("Location", "amj-c-loc") +
      th("Fulfilled", "amj-c-fill") +
      th(billLabel, "amj-c-bill") +
      th("Status", "amj-c-status") +
      '<th class="amj-c-ext"></th>' +
    '</tr>';

    var body = rows.map(function (r, i) {
      var gid = tab + "-" + i;
      var row = '<tr class="jobs-row' + (i % 2 === 1 ? " is-even" : "") + '" data-amjrow data-amjgroup="' + gid + '" data-amjopen="' + i + '" data-amjtab="' + tab + '">' +
        '<td class="amj-c-marker">' + markerCell(r, gid) + '</td>' +
        '<td class="amj-c-est">' + estCell(r.est) + '</td>' +
        '<td class="amj-c-name">' + esc(r.name || "") + '</td>' +
        '<td class="amj-c-date">' + dateCell(r) + '</td>' +
        (hasStart ? '<td class="amj-c-start">' + esc(r.start || "") + '</td>' : "") +
        '<td class="amj-c-loc">' + esc(r.loc) + '</td>' +
        '<td class="amj-c-fill">' + badges(r.fill) + '</td>' +
        '<td class="amj-c-bill">' + esc(r.bill) + '</td>' +
        '<td class="amj-c-status">' + esc(r.status) + '</td>' +
        '<td class="amj-c-ext">' + extCell() + '</td>' +
      '</tr>';
      return row + (r.expand ? childRows(r, gid, hasStart) : "");
    }).join("");

    return V1.crumb([{ label: CRUMB[tab] }]) +
      '<section class="fw-section jobs-section amj-section">' +
        '<div class="fw-section__header jobs-section__header jobs-section__header--tabs">' +
          tabBar(tab) +
        '</div>' +
        '<div class="fw-section__body jobs-section__body">' +
          searchBox() +
          filterChips(tab) +
          '<div class="jobs-table-wrap"><table class="jobs-table amj-table"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>' +
          footer(rows.length) +
        '</div>' +
      '</section>';
  }

  // ============================================================
  //  Wire
  // ============================================================
  // Live search — filter parent rows in place (keeps input focus);
  // each parent's child rows follow its visibility.
  function applyFilter(app) {
    var input = app.querySelector("[data-amjsearch]");
    var q = input ? input.value.trim().toLowerCase() : "";
    app.querySelectorAll("[data-amjrow]").forEach(function (tr) {
      var hit = !q || tr.textContent.toLowerCase().indexOf(q) !== -1;
      tr.style.display = hit ? "" : "none";
      var gid = tr.getAttribute("data-amjgroup");
      app.querySelectorAll('[data-amjchild="' + gid + '"]').forEach(function (c) {
        c.style.display = hit ? "" : "none";
      });
    });
  }

  function wire(app) {
    // tab bar → switch list
    app.querySelectorAll("[data-amjobstab]").forEach(function (b) {
      b.addEventListener("click", function () {
        V1.state.amJobsTab = b.getAttribute("data-amjobstab");
        V1.render();
      });
    });

    // search
    var input = app.querySelector("[data-amjsearch]");
    if (input) input.addEventListener("input", function () { applyFilter(app); });
    var sbtn = app.querySelector("[data-amjsearch-btn]");
    if (sbtn) sbtn.addEventListener("click", function () { if (input) input.focus(); applyFilter(app); });

    // expand / collapse a multi-day booking into its per-shift rows
    app.querySelectorAll("[data-amjexpand]").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        var gid = btn.getAttribute("data-amjexpand");
        var open = btn.getAttribute("aria-expanded") === "true";
        btn.setAttribute("aria-expanded", open ? "false" : "true");
        btn.classList.toggle("is-open", !open);
        var glyph = btn.querySelector(".proto-fa");
        if (glyph) glyph.textContent = open ? V1.FA.Plus : V1.FA.Minus;
        app.querySelectorAll('[data-amjchild="' + gid + '"]').forEach(function (tr) {
          tr.hidden = open;
        });
      });
    });

    // rows + the external-link glyph → the agency job record
    app.querySelectorAll("[data-amjrow]").forEach(function (tr) {
      tr.addEventListener("click", function (e) {
        if (e.target.closest("[data-amjexpand],[data-stub]")) return;
        var idx = parseInt(tr.getAttribute("data-amjopen"), 10);
        var t = tr.getAttribute("data-amjtab") || "past";
        if (V1.openAgencyJob && !isNaN(idx)) V1.openAgencyJob((DATA[t] || [])[idx], t);
      });
    });

    // page size — inert chrome
    var psize = app.querySelector("[data-amjpagesize]");
    if (psize) psize.addEventListener("click", function () {
      toast("Changing the page size isn’t part of this prototype");
    });
  }

  V1.pages.agencyJobs = { id: "agency-jobs", render: render, wire: wire };
})(window.V1);
