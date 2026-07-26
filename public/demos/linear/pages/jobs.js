// =====================================================================
//  FLEX WORK V1 · pages/jobs  (IA version: V1)
//  ---------------------------------------------------------------------
//  The Jobs area: Past / Active / Future booking-list tables, the
//  Calendar month grid and the "Jobs Requiring Attention" table. One
//  module, one tab bar; app.js routes state.jobsTab to the right view.
//  Rebuilt 1:1 from the supplied screenshots on Flex Work V1 components
//  (Gilroy + Helvetica, Dayforce Blue). Styling in styles-jobs.css.
//
//  Registers window.V1.pages.jobs = { render, wire }.
// =====================================================================
(function (V1) {
  "use strict";
  var ico = V1.ico, esc = V1.escapeHtml, toast = V1.toast;

  // ---- The small "Dayforce Flex Work" source mark shown per row -------
  var SRC = '<span class="jobs-src"><span class="jobs-src-1">dayforce</span>'
    + '<span class="jobs-src-2">Flex Work</span></span>';

  // ============================================================
  //  Data — booking rows (Past / Active / Future)
  // ============================================================
  var PAST = V1.org().jobs.past;

  var ACTIVE = V1.org().jobs.active;

  var FUTURE = V1.org().jobs.future;

  // Filter chips per tab (from the screenshots).
  var FILTERS_BASE = ["Map Area", "District", "Booked On", "Sector", "Booked Positions",
    "Shifts Unfulfilled", "Backups Unfulfilled", "Account Manager", "Incentives", "Accreditations", "Pools"];
  var FILTERS = {
    past:   FILTERS_BASE.concat(["Invoice Status", "Status"]),
    active: FILTERS_BASE.concat(["Status", "Ma Status"]),
    future: FILTERS_BASE.concat(["Status", "Ma Status"]),
  };

  // ============================================================
  //  Data — Calendar (June 2026)
  // ============================================================
  // entry: [tone, "filled/needed"]  tone = unfulfilled | part | filled
  var CAL = V1.org().jobs.calendar;
  var CAL_LABEL = { unfulfilled: "Unfulfilled", part: "Part Filled", filled: "Filled" };

  // ============================================================
  //  Data — Jobs Requiring Attention
  // ============================================================
  var ATTENTION = V1.org().jobs.attention;

  // ============================================================
  //  Fragments
  // ============================================================
  function tabBar(active) {
    function tab(id, label, right) {
      var cls = "jobs-tab" + (right ? " jobs-tab--right" : "") + (active === id ? " active" : "");
      return '<button class="' + cls + '" data-jobstab="' + id + '">' + label + '</button>';
    }
    return '<div class="jobs-tabs">' +
      tab("past", "Past") + tab("active", "Active") + tab("future", "Future") +
      tab("calendar", "Calendar", true) +
    '</div>';
  }

  function searchBox() {
    return '<div class="jobs-search">' +
      '<input class="jobs-search__input" type="text" placeholder="Search" aria-label="Search jobs" />' +
      '<button class="jobs-search__btn" data-stub="Search" aria-label="Search">' + ico("Search") + '</button>' +
    '</div>';
  }

  function filterChips(tab) {
    return '<div class="jobs-filters">' + (FILTERS[tab] || []).map(function (f) {
      return '<button class="jobs-filter" data-stub="' + esc(f) + ' filter">' + esc(f) + '</button>';
    }).join("") + '</div>';
  }

  // DS Table header cell — .fw-th label (+ optional .fw-sort glyph), matching
  // the standard treatment used by Clients / Leads / Agencies.
  function th(label, cls, sortable) {
    return '<th class="' + (cls || "") + (sortable ? " is-sortable" : "") + '">' +
      '<span class="fw-th"><span class="fw-th-label">' + esc(label) + '</span>' +
      (sortable ? ico("Sort", "fw-sort") : "") + '</span></th>';
  }

  // DS pager footer (fw-table__footer) — page 1 of a realistic total; nav and
  // page-size are inert chrome, matching Clients / Attention Required.
  function listFooter(total, shown, plain) {
    shown = shown || 9;
    var totalStr = plain ? String(total) : total.toLocaleString("en-US");
    var nums = [1, 2, 3, 4, 5].map(function (n) {
      return '<button class="fw-pg' + (n === 1 ? " active" : "") + '"' +
        (n === 1 ? "" : ' data-jobspage="' + n + '"') + '>' + n + '</button>';
    }).join("");
    var last = Math.max(1, Math.ceil(total / 10));
    var tail = last > 6
      ? '<span class="fw-pg-dots">' + ico("Ellipsis") + '</span>' +
        '<button class="fw-pg" data-jobspage="' + last + '">' + last + '</button>'
      : "";
    return '<div class="fw-table__footer jobs-foot">' +
        '<span class="fw-table__records">Showing 1 to ' + shown + ' of ' + totalStr + ' entries</span>' +
        '<div class="fw-pagination">' +
          '<button class="fw-pg-icon disabled" aria-label="Previous page">' + ico("ChevronLeft") + '</button>' +
          nums + tail +
          '<button class="fw-pg-icon next" data-jobspage="2" aria-label="Next page">' + ico("ChevronRight") + '</button>' +
        '</div>' +
        '<div class="fw-table__show">' +
          '<span>Show</span>' +
          '<span class="fw-select" data-jobspagesize tabindex="0" role="button">10' + ico("ChevronDown") + '</span>' +
          '<span>entries</span>' +
        '</div>' +
      '</div>';
  }

  function badges(fill) {
    return '<span class="jobs-fill">' + fill.map(function (b) {
      return '<span class="jobs-badge jobs-badge--' + b[0] + '">' + esc(b[1]) + '</span>';
    }).join("") + '</span>';
  }

  function markerCell(r, gid) {
    if (r.expand) return '<button class="jobs-expand" data-jobexpand="' + gid + '" aria-expanded="false" aria-label="Expand shift breakdown">' + ico("Plus") + '</button>';
    if (r.recurring) return '<span class="jobs-recurring" aria-label="Recurring">' + ico("CirclePause") + '</span>';
    return "";
  }

  function dateCell(r) {
    return '<span class="jobs-datecell">' + esc(r.date) +
      (r.multi ? '<span class="jobs-multi">Multi</span>' : "") + '</span>';
  }

  // ------------------------------------------------------------
  //  Shift breakdown — synthesize the per-day child rows for any
  //  expandable (multi-day) booking from its date range + aggregate
  //  fulfillment. Greedy fill across days yields a realistic mix of
  //  filled (green) / partial (orange) / unfulfilled (red) shifts.
  // ------------------------------------------------------------
  function pad2(n) { return n < 10 ? "0" + n : "" + n; }

  function rangeDays(dateStr) {
    var parts = String(dateStr).split(" - ");
    var endTok = (parts.length > 1 ? parts[1] : parts[0]).trim();
    var em = endTok.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (!em) return [endTok];
    var year = em[3], endMo = +em[1], endDay = +em[2];
    if (parts.length < 2) return [pad2(endMo) + "/" + pad2(endDay) + "/" + year];
    var sm = parts[0].trim().match(/(\d{1,2})\/(\d{1,2})/);
    var startMo = +sm[1], startDay = +sm[2], days = [];
    if (startMo === endMo && endDay >= startDay) {
      for (var d = startDay; d <= endDay; d++) days.push(pad2(endMo) + "/" + pad2(d) + "/" + year);
    } else {
      days.push(pad2(startMo) + "/" + pad2(startDay) + "/" + year);
      days.push(pad2(endMo) + "/" + pad2(endDay) + "/" + year);
    }
    if (days.length > 4) days = [days[0], days[1], days[2], days[days.length - 1]];
    return days;
  }

  function splitFill(fill, n) {
    var totF = 0, totN = 0;
    (fill || []).forEach(function (b) {
      var p = String(b[1]).split("/");
      totF += parseInt(p[0], 10) || 0; totN += parseInt(p[1], 10) || 0;
    });
    if (totN < n) totN = n;
    var base = Math.floor(totN / n), rem = totN % n, remF = totF, out = [];
    for (var i = 0; i < n; i++) {
      var need = Math.max(1, base + (i < rem ? 1 : 0));
      var f = Math.max(0, Math.min(need, remF)); remF -= f;
      out.push([f >= need ? "green" : (f === 0 ? "red" : "orange"), f + "/" + need]);
    }
    return out;
  }

  // List child rows (Past / Active / Future) — blank Unit, per-day Date,
  // the day's own fulfillment badge; hidden until the parent is expanded.
  function listChildRows(r, gid, hasStart) {
    var days = rangeDays(r.date), fills = splitFill(r.fill, days.length);
    return days.map(function (day, i) {
      var last = i === days.length - 1;
      return '<tr class="jobs-row jobs-child-row' + (last ? " is-last-child" : "") + '" data-jobchild="' + gid + '" hidden>' +
        '<td class="jobs-c-marker"></td>' +
        '<td class="jobs-c-unit"></td>' +
        '<td class="jobs-c-alt">' + esc(r.alt || "") + '</td>' +
        '<td class="jobs-c-date"><span class="jobs-datecell">' + esc(day) + '</span></td>' +
        (hasStart ? '<td class="jobs-c-start">' + esc(r.start || "") + '</td>' : "") +
        '<td class="jobs-c-loc">' + esc(r.loc) + '</td>' +
        '<td class="jobs-c-fill">' + badges([fills[i]]) + '</td>' +
        '<td class="jobs-c-pos">' + SRC + '</td>' +
      '</tr>';
    }).join("");
  }

  // Attention child rows — one shift per day in range, with its own status.
  var ATT_CHILD_STATUS = ["Awaiting Approval", "Unfulfilled", "Pending Review", "No Approver Assigned"];
  function attChildRows(r, gid) {
    var days = rangeDays(r.date);
    return days.map(function (day, i) {
      var last = i === days.length - 1;
      return '<tr class="jobs-att-row jobs-child-row' + (last ? " is-last-child" : "") + '" data-jobchild="' + gid + '" hidden>' +
        '<td class="jobs-att-c-marker"></td>' +
        '<td class="jobs-att-c-client"></td>' +
        '<td class="jobs-att-c-date"><span class="jobs-datecell">' + esc(day) + '</span></td>' +
        '<td class="jobs-att-c-shifts">1</td>' +
        '<td class="jobs-att-c-approver">' + esc(r.approver) + '</td>' +
        '<td class="jobs-att-c-status jobs-att-status">' + esc(ATT_CHILD_STATUS[i % ATT_CHILD_STATUS.length]) + '</td>' +
        '<td class="jobs-att-c-spacer"></td>' +
        '<td class="jobs-att-c-menu"><button class="jobs-att-menu" data-stub="Shift actions" aria-label="Actions">' + ico("Ellipsis") + '</button></td>' +
      '</tr>';
    }).join("");
  }

  // ============================================================
  //  List view (Past / Active / Future)
  // ============================================================
  var LIST_TOTAL = V1.org().jobs.totals;

  function renderList(tab) {
    var rows = tab === "active" ? ACTIVE : (tab === "future" ? FUTURE : PAST);
    var hasStart = tab === "active";

    var head = '<tr>' +
      '<th class="jobs-c-marker"></th>' +
      th("Unit", "jobs-c-unit", true) +
      th("Alt Name", "jobs-c-alt") +
      th("Date", "jobs-c-date", true) +
      (hasStart ? th("Start", "jobs-c-start", true) : "") +
      th("Location", "jobs-c-loc") +
      th("Fulfilled", "jobs-c-fill") +
      th("Positions", "jobs-c-pos") +
    '</tr>';

    var body = rows.map(function (r, i) {
      var gid = tab + "-" + i;
      var openAttr = ' data-jobopen="' + i + '" data-jobtab="' + tab + '"';
      var row = '<tr class="jobs-row' + (i % 2 === 1 ? " is-even" : "") + '" data-jobrow' + openAttr + '>' +
        '<td class="jobs-c-marker">' + markerCell(r, gid) + '</td>' +
        '<td class="jobs-c-unit"><span class="jobs-cell-unit">' + esc(r.unit) + '</span></td>' +
        '<td class="jobs-c-alt">' + esc(r.alt || "") + '</td>' +
        '<td class="jobs-c-date">' + dateCell(r) + '</td>' +
        (hasStart ? '<td class="jobs-c-start">' + esc(r.start || "") + '</td>' : "") +
        '<td class="jobs-c-loc">' + esc(r.loc) + '</td>' +
        '<td class="jobs-c-fill">' + badges(r.fill) + '</td>' +
        '<td class="jobs-c-pos">' + SRC + '</td>' +
      '</tr>';
      return row + (r.expand ? listChildRows(r, gid, hasStart) : "");
    }).join("");

    var crumbLabel = tab === "active" ? "Jobs - Active" : (tab === "future" ? "Jobs - Future" : "Jobs - Past");

    return V1.crumb([{ label: crumbLabel }]) +
      '<section class="fw-section jobs-section">' +
        '<div class="fw-section__header jobs-section__header jobs-section__header--tabs">' +
          tabBar(tab) +
        '</div>' +
        '<div class="fw-section__body jobs-section__body">' +
          searchBox() +
          filterChips(tab) +
          '<div class="jobs-table-wrap"><table class="jobs-table"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>' +
          listFooter(LIST_TOTAL[tab] || rows.length, rows.length) +
        '</div>' +
      '</section>';
  }

  // ============================================================
  //  Calendar view
  // ============================================================
  function renderCalendar() {
    var DOW = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    var today = 6; // June 6, 2026 (Saturday)

    var cells = "";
    // June 2026 starts on a Monday (no leading blanks). 30 days.
    for (var d = 1; d <= 30; d++) {
      var entries = CAL[d] || [];
      var entHtml = entries.map(function (e) {
        return '<div class="jobs-cal-entry">' +
          '<span class="jobs-cal-bar jobs-cal-bar--' + e[0] + '"></span>' +
          '<span class="jobs-cal-label">' + CAL_LABEL[e[0]] + '</span>' +
          '<span class="jobs-cal-count">' + esc(e[1]) + '</span>' +
          '<span class="jobs-cal-person">' + ico("UserSolid") + '</span>' +
        '</div>';
      }).join("");
      var dd = d < 10 ? "0" + d : "" + d;
      cells += '<div class="jobs-cal-cell">' +
        '<span class="jobs-cal-date' + (d === today ? " is-today" : "") + '">' + dd + '</span>' +
        '<div class="jobs-cal-entries">' + entHtml + '</div>' +
      '</div>';
    }
    // trailing blanks to complete the last week (June 30 = Tuesday → 5 blanks)
    for (var t = 0; t < 5; t++) cells += '<div class="jobs-cal-cell is-empty"></div>';

    var dowHtml = DOW.map(function (n) { return '<div class="jobs-cal-dow">' + n + '</div>'; }).join("");

    return V1.crumb([{ label: "Jobs - Calendar" }]) +
      '<section class="fw-section jobs-section">' +
        '<div class="fw-section__header jobs-section__header jobs-section__header--tabs">' +
          tabBar("calendar") +
        '</div>' +
        '<div class="fw-section__body jobs-section__body jobs-section__body--cal">' +
          '<div class="jobs-cal-nav">' +
            '<button class="jobs-cal-nav__btn" data-stub="Previous month" aria-label="Previous month">' + ico("ChevronLeft") + '</button>' +
            '<div class="jobs-cal-nav__title">June 2026</div>' +
            '<button class="jobs-cal-nav__btn" data-stub="Next month" aria-label="Next month">' + ico("ChevronRight") + '</button>' +
          '</div>' +
          '<div class="jobs-cal">' + dowHtml + cells + '</div>' +
        '</div>' +
      '</section>';
  }

  // ============================================================
  //  Attention Required view
  // ============================================================
  function renderAttention() {
    var head = '<tr>' +
      '<th class="jobs-att-c-marker"></th>' +
      th("Client", "jobs-att-c-client", true) +
      th("Date", "jobs-att-c-date", true) +
      th("Shifts Requiring Attention", "jobs-att-c-shifts") +
      th("Approver", "jobs-att-c-approver") +
      th("Status", "jobs-att-c-status") +
      '<th class="jobs-att-c-spacer"></th>' +
      '<th class="jobs-att-c-menu"></th>' +
    '</tr>';

    var body = ATTENTION.map(function (r, i) {
      var gid = "att-" + i;
      var row = '<tr class="jobs-att-row' + (i % 2 === 1 ? " is-even" : "") + '" data-jobrow data-jobopen="' + i + '" data-jobtab="attention">' +
        '<td class="jobs-att-c-marker">' + markerCell(r, gid) + '</td>' +
        '<td class="jobs-att-c-client"><span class="jobs-cell-unit">' + esc(r.client) + '</span></td>' +
        '<td class="jobs-att-c-date">' + dateCell(r) + '</td>' +
        '<td class="jobs-att-c-shifts">' + r.shifts + '</td>' +
        '<td class="jobs-att-c-approver">' + esc(r.approver) + '</td>' +
        '<td class="jobs-att-c-status jobs-att-status">' + esc(r.status) + '</td>' +
        '<td class="jobs-att-c-spacer"></td>' +
        '<td class="jobs-att-c-menu"><button class="jobs-att-menu" data-stub="Row actions" aria-label="Actions">' + ico("Ellipsis") + '</button></td>' +
      '</tr>';
      return row + (r.expand ? attChildRows(r, gid) : "");
    }).join("");

    return V1.crumb([{ label: "Jobs - Attention Required" }]) +
      '<section class="fw-section jobs-section jobs-att-section">' +
        '<div class="fw-section__header jobs-section__header">' +
          '<span class="jobs-section__icon">' + ico("TriangleWarning") + '</span>' +
          '<span class="jobs-section__title">Jobs Requiring Attention</span>' +
        '</div>' +
        '<div class="fw-section__body jobs-section__body">' +
          '<div class="jobs-table-wrap"><table class="jobs-table jobs-att-table"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>' +
          listFooter(V1.org().jobs.attentionTotal, 10, true) +
        '</div>' +
      '</section>';
  }
  // ============================================================
  //  Render + wire
  // ============================================================
  function render() {
    var tab = V1.state.jobsTab;
    if (tab === "calendar") return renderCalendar();
    if (tab === "attention") return renderAttention();
    return renderList(tab);
  }

  function wire(app) {
    // Expand / collapse a multi-day booking into its per-shift child rows.
    app.querySelectorAll("[data-jobexpand]").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        var gid = btn.getAttribute("data-jobexpand");
        var open = btn.getAttribute("aria-expanded") === "true";
        btn.setAttribute("aria-expanded", open ? "false" : "true");
        btn.classList.toggle("is-open", !open);
        var glyph = btn.querySelector(".proto-fa");
        if (glyph) glyph.textContent = open ? V1.FA.Plus : V1.FA.Minus;
        app.querySelectorAll('[data-jobchild="' + gid + '"]').forEach(function (tr) {
          tr.hidden = open;
        });
      });
    });

    // list-view pager (Past / Active / Future / Attention) — page nav + size
    // are inert chrome, answered with a toast.
    app.querySelectorAll("[data-jobspage]").forEach(function (b) {
      b.addEventListener("click", function () {
        toast("Page " + b.getAttribute("data-jobspage") + " isn’t part of this prototype");
      });
    });
    var psize = app.querySelector("[data-jobspagesize]");
    if (psize) psize.addEventListener("click", function () {
      toast("Changing the page size isn’t part of this prototype");
    });
    // job rows → detail. Past / Active / Future rows open the job record
    // detail in that tab's state; Attention Required rows open the future
    // job record for the booking (the shifts haven't happened yet), with
    // the breadcrumb rooted back at the Attention list.
    app.querySelectorAll("[data-jobrow]").forEach(function (tr) {
      tr.addEventListener("click", function (e) {
        if (e.target.closest("[data-stub],[data-jobexpand]")) return; // let the +/filter buttons act
        var idx = tr.getAttribute("data-jobopen");
        if (idx !== null && V1.openJob) {
          var t = tr.getAttribute("data-jobtab") || "past";
          if (t === "attention") {
            var r = ATTENTION[parseInt(idx, 10)];
            V1.openJob({
              unit: r.client, alt: "", date: r.date, multi: r.multi,
              loc: r.loc, fill: [["red", "0/" + r.shifts]],
            }, "future", "Jobs - Attention Required");
            return;
          }
          var arr = t === "active" ? ACTIVE : (t === "future" ? FUTURE : PAST);
          V1.openJob(arr[parseInt(idx, 10)], t);
          return;
        }
        toast("Job detail isn’t part of this prototype");
      });
    });
  }

  // rangeDays + splitFill are shared with the Agency Member jobs lists
  // (pages/agency-jobs.js) so both surfaces synthesize identical
  // per-day shift breakdowns.
  V1.pages.jobs = { id: "jobs", render: render, wire: wire, rangeDays: rangeDays, splitFill: splitFill };
})(window.V1);
