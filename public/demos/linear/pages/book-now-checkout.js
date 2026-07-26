// =====================================================================
//  FLEX WORK V1 · pages/book-now-checkout  (IA version: V1)
//  ---------------------------------------------------------------------
//  Manager role → Book Now → Checkout. The booking review step: verify
//  banner, Job Details summary, the Staffing table (per selected day,
//  with the Select Staff action and the Better Overtime Control promo
//  callout), Booking Summary with promo code + credits, Payment Method,
//  and Back / Confirm. Reads the live form via V1.pages.bookNow.getForm();
//  Confirm persists the booking to V1.bookings (data/bookings.js), resets
//  the form and lands on My Staffing where the record now lists. v0.83.
//
//  Registers window.V1.pages.bookNowCheckout = { render, wire }.
// =====================================================================
(function (V1) {
  "use strict";
  var ico = V1.ico, esc = V1.escapeHtml;

  // Demo account constants — the spine's client venue, the org timezone and
  // the spine bill rate, so the checkout math matches the booking the
  // manager created and the agency is filling.
  var SP = V1.org().spine;
  var UNIT = SP.unit;
  var TIMEZONE = SP.tz;
  var HOURLY_RATE = SP.bill;

  // "Better Overtime Control" promo callout — dismissed per session.
  var otcDismissed = false;
  // Staffing card collapse state.
  var staffingOpen = true;
  // Promo code field value (kept across re-renders of this step).
  var promo = "";
  // Select Staff modal — open flag, active step (1 Agencies / 2 Workers),
  // the agency priority order (drag to reorder), the agency / worker
  // selections (pre-seeded with the spine agency + spine worker), and the
  // Step 2 list state (search / filters / pagination).
  var modal = { open: false, step: 1, ags: null, wkrs: null, order: null,
    query: "", fAgency: "", fPos: "", menu: "", page: 1, psize: 10 };

  // Re-render preserving the window scroll position.
  function rerender() {
    var y = window.scrollY || document.documentElement.scrollTop || 0;
    V1.render();
    window.scrollTo(0, y);
  }

  function money(n) { return ((V1.csym && V1.csym()) || "$") + n.toFixed(2); }
  function initialsOf(s) {
    return String(s).split(/\s+/).map(function (w) { return w[0]; }).slice(0, 2).join("").toUpperCase();
  }
  // The partner agencies the manager can offer this booking to — the spine
  // agency first, then the org's active agencies. Each carries its agreed
  // markup (percentage or flat per-hour amount) and an avatar hue; the last
  // two are pending-activation partners (magnifier avatar, like the product).
  function agencyRows() {
    var org = V1.org(), sp = org.spine, SYM = org.currencySymbol || "$";
    var marks = [sp.markup + "%", SYM + "7.50", SYM + "10.00", "20%", "22%", "21%", "25%"];
    var list = [{ name: sp.agency }].concat((org.agencies.active || []).filter(function (a) {
      return a.name !== sp.agency;
    })).slice(0, 7);
    return list.map(function (a, i) {
      return { name: a.name, markup: marks[i % marks.length], av: i < 5 ? i : -1 };
    });
  }
  // Step 1 rows in the manager's chosen priority order.
  function orderedAgencies() {
    var rows = agencyRows();
    if (!modal.order) return rows;
    var byName = {};
    rows.forEach(function (r) { byName[r.name] = r; });
    return modal.order.map(function (n) { return byName[n]; }).filter(Boolean);
  }
  // The assignable agency workers — the spine worker first, then the talent
  // roster grouped into agency blocks. Deterministic compliance flags: every
  // 7th worker carries the daily-rest warning, every 9th the under-18 rule
  // (which blocks selection for this shift).
  function workerRows() {
    var org = V1.org(), sp = org.spine;
    var ags = agencyRows();
    var positions = org.positions || [];
    var out = [{ name: sp.worker, positions: sp.position, agency: sp.agency, flag: "" }];
    (org.talent || []).forEach(function (t, i) {
      var nm = t.first + " " + t.last;
      if (nm === sp.worker) return;
      var pos = t.position;
      if (i % 3 === 0 && positions.length > 1) {
        var extra = positions[(i + 2) % positions.length];
        if (extra && extra !== t.position) pos += ", " + extra;
      }
      out.push({
        name: nm, positions: pos,
        agency: ags[Math.floor(i / 5) % ags.length].name,
        flag: i % 7 === 2 ? "rest" : (i % 9 === 4 ? "minor" : ""),
      });
    });
    return out;
  }
  function filteredWorkers() {
    var q = modal.query.trim().toLowerCase();
    return workerRows().filter(function (w) {
      if (q && w.name.toLowerCase().indexOf(q) === -1) return false;
      if (modal.fAgency && w.agency !== modal.fAgency) return false;
      if (modal.fPos && w.positions.indexOf(modal.fPos) === -1) return false;
      return true;
    });
  }
  function parseMoney(v) {
    var n = parseFloat(String(v || "").replace(/[^0-9.\-]/g, ""));
    return isNaN(n) ? 0 : n;
  }
  // "08:00 AM" → minutes since midnight (NaN when unparseable).
  function parseTime(t) {
    var m = /^\s*(\d{1,2}):(\d{2})\s*(AM|PM)\s*$/i.exec(t || "");
    if (!m) return NaN;
    var h = parseInt(m[1], 10) % 12;
    if (/pm/i.test(m[3])) h += 12;
    return h * 60 + parseInt(m[2], 10);
  }
  function hoursBetween(start, finish) {
    var a = parseTime(start), b = parseTime(finish);
    if (isNaN(a) || isNaN(b)) return 4; // demo default shift length
    var mins = b - a;
    if (mins <= 0) mins += 24 * 60; // overnight shift
    return mins / 60;
  }
  function dayLabel(d) {
    var loc = ((V1.country && V1.country().currency) || {}).locale || "en-US";
    return d.toLocaleDateString(loc, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  }
  // Selected calendar days ("YYYY-M-D" keys, month 0-based) → sorted Dates.
  // Long-Term Assignments flag: defer to the configurator's recurrence
  // expansion (book-now-assignment.js) so the resolved shift dates here
  // match exactly what the Book Now form previewed.
  function selectedDates(bn) {
    if (V1.flagOn("longTermAssignments") && V1.bnAssignment && bn.range && bn.range.start) {
      return V1.bnAssignment.expand(bn);
    }
    return Object.keys(bn.days).map(function (k) {
      var p = k.split("-");
      return new Date(parseInt(p[0], 10), parseInt(p[1], 10), parseInt(p[2], 10));
    }).sort(function (a, b) { return a - b; });
  }
  function staffRows(bn) {
    return bn.staff.filter(function (s) { return s.pos; });
  }
  function rowTotal(s) {
    var qty = Math.max(1, parseInt(s.qty, 10) || 1);
    var hrs = hoursBetween(s.start, s.finish);
    return qty * (hrs * HOURLY_RATE + parseMoney(s.bonus));
  }
  function subtotal(bn) {
    var perDay = staffRows(bn).reduce(function (t, s) { return t + rowTotal(s); }, 0);
    return perDay * Math.max(1, selectedDates(bn).length);
  }

  // ---- Persisted booking record ------------------------------------------
  // Snapshot of the confirmed booking, written to V1.bookings so My
  // Staffing (and later the Admin / Agency / Worker views) can list it.
  function pad2(n) { return n < 10 ? "0" + n : "" + n; }
  function buildRecord(bn) {
    var dates = selectedDates(bn);
    var staff = staffRows(bn).map(function (s) {
      return { pos: s.pos, tier: s.tier || "", qty: Math.max(1, parseInt(s.qty, 10) || 1),
        start: s.start || "08:00 AM", finish: s.finish || "12:00 PM" };
    });
    var headcount = staff.reduce(function (t, s) { return t + s.qty; }, 0);
    // Offered agencies — the manager's explicit Select Staff choice, else
    // the default offer set (top 3 in priority order, spine agency first).
    var agencies = modal.ags
      ? orderedAgencies().filter(function (a) { return modal.ags[a.name]; }).map(function (a) { return a.name; })
      : orderedAgencies().slice(0, 3).map(function (a) { return a.name; });
    return {
      name: bn.name || "", unit: UNIT, address: bn.address || "", timezone: TIMEZONE,
      manager: bn.manager, bookedBy: (V1.USER && V1.USER.name) || bn.manager,
      dates: dates.map(function (d) { return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }),
      staff: staff, headcount: headcount,
      shifts: headcount * Math.max(1, dates.length),
      agencies: agencies,
      workers: Object.keys(modal.wkrs || {}),
      subtotal: Math.round(subtotal(bn) * 100) / 100,
      filled: 0,
    };
  }

  // ---- Shared card chrome (same vocabulary as the Book Now form) ---------
  function card(icon, title, body, extraHead, cls) {
    return '<section class="proto-card proto-card--section bn-card' + (cls ? " " + cls : "") + '" aria-label="' + esc(title) + '">' +
      '<header class="bn-card-head">' + ico(icon, "bn-card-ico") +
        '<h2 class="bn-card-title">' + esc(title) + '</h2>' + (extraHead || "") +
      '</header>' +
      '<div class="bn-card-body">' + body + '</div>' +
    '</section>';
  }
  function field(label, value) {
    return '<div class="bnc-field"><div class="bnc-field-k">' + esc(label) + '</div>' +
      '<div class="bnc-field-v">' + value + '</div></div>';
  }

  // ---- Job Details ---------------------------------------------------------
  function jobDetailsCard(bn) {
    var dates = selectedDates(bn);
    var longTerm = V1.flagOn("longTermAssignments") && V1.bnAssignment && bn.range && bn.range.start && dates.length;
    var dateHtml;
    if (longTerm) {
      dateHtml = '<div>' + esc(dayLabel(dates[0])) + ' → ' + esc(dayLabel(dates[dates.length - 1])) + '</div>' +
        '<div class="bnc-dim">' + dates.length + (dates.length === 1 ? " shift" : " shifts") + ' · ' + esc(V1.bnAssignment.describe(bn)) + '</div>';
    } else {
      dateHtml = dates.map(function (d) { return '<div>' + esc(dayLabel(d)) + '</div>'; }).join("");
    }
    var title = "Job Details" + (bn.name ? " - " + bn.name : "");
    var body = '<div class="bnc-fields">' +
      '<div class="bnc-fields-col">' +
        field("Date", dateHtml) +
        field("Address", esc(bn.address)) +
        field("Unit/Sub-Unit", esc(UNIT)) +
      '</div>' +
      '<div class="bnc-fields-col">' +
        field("Timezone", esc(TIMEZONE)) +
        field("Primary Contact", esc(bn.manager)) +
      '</div>' +
    '</div>';
    return card("Clipboard", title, body);
  }

  // ---- Staffing --------------------------------------------------------------
  function overtimeCallout() {
    if (otcDismissed) return "";
    return '<div class="bnc-otc" role="status">' +
      '<span class="bnc-otc-arrow" aria-hidden="true"></span>' +
      '<div class="bnc-otc-title">Better Overtime Control</div>' +
      '<div class="bnc-otc-text">Identify My Team Members approaching Overtime</div>' +
      '<button class="bnc-otc-dismiss" data-bnc="otc-dismiss" type="button">Dismiss</button>' +
    '</div>';
  }
  function staffingRow(s) {
    var qty = Math.max(1, parseInt(s.qty, 10) || 1);
    var hrs = hoursBetween(s.start, s.finish);
    var who = qty + "x " + s.pos + (s.tier ? " - " + s.tier : "");
    var span = (s.start || "08:00 AM") + " - " + (s.finish || "12:00 PM");
    return '<div class="bnc-srow">' +
      '<span class="bnc-scell">' + esc(who) + '</span>' +
      '<span class="bnc-scell">' + esc(span) + '</span>' +
      '<span class="bnc-scell">Hourly Rate <span class="bnc-dim">(' + esc(span) + ')</span></span>' +
      '<span class="bnc-scell">' + hrs.toFixed(2) + ' x ' + money(HOURLY_RATE) + '</span>' +
      '<span class="bnc-scell bnc-scell--num">' + money(rowTotal(s)) + '</span>' +
    '</div>';
  }
  function staffHeadRow() {
    return '<div class="bnc-srow bnc-srow--head">' +
        '<span class="bnc-scell">Position/Tier</span>' +
        '<span class="bnc-scell">Start/Finish <span class="bnc-dim">(' + esc(TIMEZONE) + ')</span></span>' +
        '<span class="bnc-scell">Rates</span>' +
        '<span class="bnc-scell">Hours</span>' +
        '<span class="bnc-scell bnc-scell--num">Total</span>' +
      '</div>';
  }
  function staffingCard(bn) {
    var dates = selectedDates(bn);
    var rows = staffRows(bn);
    // Long-Term Assignments: one block for the whole range (per-day rates,
    // subtotal × day count) instead of one block per individual day.
    var longTerm = V1.flagOn("longTermAssignments") && V1.bnAssignment && bn.range && bn.range.start && dates.length;
    var groups;
    if (longTerm) {
      var header = dayLabel(dates[0]) + '  –  ' + dayLabel(dates[dates.length - 1]) +
        '  ·  ' + dates.length + (dates.length === 1 ? " shift" : " shifts");
      groups = '<div class="bnc-sday">' + esc(header) + '</div>' +
        '<div class="bnc-lt-note">' + ico("Information", "bnc-lt-note-ico") +
          esc(V1.bnAssignment.describe(bn)) + ' · rates shown per shift, subtotal covers all ' + dates.length + ' shifts.</div>' +
        staffHeadRow() + rows.map(staffingRow).join("");
    } else {
      groups = dates.map(function (d) {
        return '<div class="bnc-sday">' + esc(dayLabel(d)) + '</div>' +
          staffHeadRow() + rows.map(staffingRow).join("");
      }).join("");
    }
    var body = groups +
      '<div class="bnc-srow bnc-srow--subtotal">' +
        '<span class="bnc-scell">Subtotal</span>' +
        '<span class="bnc-scell bnc-scell--num">' + money(subtotal(bn)) + '</span>' +
      '</div>';
    var headRight =
      '<div class="bnc-staffhead">' +
        '<button class="proto-btn proto-btn--primary bnc-selectstaff" data-bnc="select-staff" type="button">' +
          ico("Employees", "bnc-selectstaff-ico") + 'Select Staff</button>' +
        '<button class="bnc-collapse" data-bnc="staffing-toggle" type="button" aria-label="' +
          (staffingOpen ? "Collapse staffing" : "Expand staffing") + '" aria-expanded="' + staffingOpen + '">' +
          ico(staffingOpen ? "ChevronUp" : "ChevronDown") + '</button>' +
        overtimeCallout() +
      '</div>';
    return card("Employees", "Staffing",
      staffingOpen ? body : "",
      headRight,
      "bnc-card-staffing" + (staffingOpen ? "" : " is-collapsed"));
  }

  // ---- Booking Summary ----------------------------------------------------------
  function summaryCard(bn) {
    var sub = subtotal(bn);
    var body =
      '<div class="bn-fieldlabel">Promo code</div>' +
      '<div class="bnc-promo">' +
        '<input id="bnc-promo" class="bn-input bn-input--gray bnc-promo-input" type="text" value="' + esc(promo) + '" autocomplete="off" aria-label="Promo code">' +
        '<button class="proto-btn proto-btn--primary bnc-apply' + (promo.trim() ? "" : " is-idle") + '" data-bnc="apply-promo" type="button">Apply</button>' +
      '</div>' +
      '<div class="bnc-summary">' +
        '<div class="bnc-sumrow"><span class="bnc-sumrow-k">Subtotal</span><span class="bnc-sumrow-v">' + money(sub) + '</span></div>' +
        '<div class="bnc-sumrow"><span class="bnc-sumrow-k">Credits</span><span class="bnc-sumrow-v">-' + money(sub) + '</span></div>' +
        '<div class="bnc-sumrow bnc-sumrow--total"><span class="bnc-sumrow-k">Total</span><span class="bnc-sumrow-v">' + money(0) + '</span></div>' +
      '</div>';
    return card("ListAlt", "Booking Summary", body);
  }

  // ---- Payment Method --------------------------------------------------------------
  function paymentCard() {
    var body =
      '<div class="bnc-note">' + ico("Information", "bnc-note-ico") +
        '<span>Note: An invoice will be sent to the Accounts Manager for this job</span>' +
      '</div>' +
      '<label class="bn-radio">' +
        '<input type="radio" name="bnc-pay" value="invoicing" checked>' +
        '<span class="bn-radio-dot"></span>' +
        '<span class="bn-radio-label">Invoicing Account</span>' +
      '</label>';
    return card("PiggyBank", "Payment Method", body);
  }

  // ---- Select Staff modal ---------------------------------------------------
  // Step 1 ranks the partner agencies (drag the handle to reorder priority,
  // check a row to require that agency); Step 2 picks named agency workers
  // with search, agency / position filters and a paged table.
  function modalTab(n, label, tip) {
    return '<button class="bnm-tab' + (modal.step === n ? " is-on" : "") + '" data-bnc="modal-step" data-step="' + n + '" type="button" role="tab" aria-selected="' + (modal.step === n) + '">' +
      '<span class="bnm-tab-label">' + esc(label) + '</span>' +
      '<span class="proto-ico bnm-tab-info" data-icon="Information" title="' + esc(tip) + '" aria-hidden="true"></span>' +
    '</button>';
  }
  // Rounded-square checkbox (24px, blue check). Disabled boxes render
  // without an action so the wire never binds them.
  function checkbox(act, id, on, disabled, label) {
    return '<button type="button" class="bnm-check' + (on ? " is-on" : "") + (disabled ? " is-disabled" : "") + '"' +
      (disabled ? " disabled" : ' data-bnc="' + act + '"' + (id ? ' data-id="' + esc(id) + '"' : "")) +
      ' role="checkbox" aria-checked="' + !!on + '" aria-label="' + esc(label || "") + '">' +
      ico("Check") + '</button>';
  }
  // ---- Step 1 — Agencies (priority + required) ----------------------------
  function agenciesStep() {
    var rows = orderedAgencies();
    var allOn = rows.length > 0 && rows.every(function (a) { return !!(modal.ags && modal.ags[a.name]); });
    return '<div class="bnm-table bnm-table--ag" role="table" aria-label="Agencies">' +
      '<div class="bnm-tr bnm-tr--aghead">' +
        '<span class="bnm-th bnm-th--agencies">Agencies</span>' +
        '<span class="bnm-th">Markup</span>' +
        '<span class="bnm-th">Required</span>' +
        checkbox("select-all-ag", "", allOn, false, "Require all agencies") +
      '</div>' +
      rows.map(function (a, i) {
        var on = !!(modal.ags && modal.ags[a.name]);
        return '<div class="bnm-tr bnm-tr--ag' + (on ? " is-on" : "") + '" data-agrow="' + i + '">' +
          '<span class="bnm-drag" data-draghandle title="Drag to reorder priority" aria-hidden="true">' + ico("Bars") + '</span>' +
          '<span class="bnm-idx">' + (i + 1) + '</span>' +
          (a.av >= 0
            ? '<span class="bnm-agav bnm-agav--' + a.av + '" aria-hidden="true">' + esc(initialsOf(a.name)) + '</span>'
            : '<span class="bnm-agav bnm-agav--pending" aria-hidden="true">' + ico("Search") + '</span>') +
          '<span class="bnm-name">' + esc(a.name) + '</span>' +
          '<span class="bnm-cell">' + esc(a.markup) + '</span>' +
          '<span class="bnm-cell">' + (on ? '<span class="bnm-required">Required</span>' : "") + '</span>' +
          checkbox("toggle-ag", a.name, on, false, "Require " + a.name) +
        '</div>';
      }).join("") +
    '</div>';
  }
  // ---- Step 2 — Agency Workers (search / filters / paged table) -----------
  function chipMenu(kind) {
    var opts = kind === "agency"
      ? agencyRows().map(function (a) { return a.name; })
      : (V1.org().positions || []).slice();
    var cur = kind === "agency" ? modal.fAgency : modal.fPos;
    return '<div class="bnm-chipmenu" role="listbox">' + opts.map(function (o) {
      return '<button type="button"' + (o === cur ? ' class="is-on"' : "") +
        ' data-bnc="chip-pick" data-kind="' + kind + '" data-val="' + esc(o) + '" role="option" aria-selected="' + (o === cur) + '">' +
        esc(o) + '</button>';
    }).join("") + '</div>';
  }
  function chip(kind, label) {
    var val = kind === "agency" ? modal.fAgency : modal.fPos;
    return '<div class="bnm-chipwrap">' +
      '<button type="button" class="bnm-chip' + (val ? " is-active" : "") + '" data-bnc="chip" data-kind="' + kind + '" aria-haspopup="listbox" aria-expanded="' + (modal.menu === kind) + '">' +
        esc(val || label) +
        (val ? '<span class="bnm-chip-x" data-bnc="chip-clear" data-kind="' + kind + '" role="button" aria-label="Clear ' + kind + ' filter">' + ico("X") + '</span>' : "") +
      '</button>' +
      (modal.menu === kind ? chipMenu(kind) : "") +
    '</div>';
  }
  // Compliance flag beside a worker's name — hover / focus shows the rule.
  function flagIcon(flag) {
    if (!flag) return "";
    var rest = flag === "rest";
    var text = rest
      ? "11 hours of daily rest is preferred. Requesting this worker may not leave enough rest between shifts."
      : "Workers under 18 cannot work between midnight and 4am. This worker can’t be selected for this shift.";
    return '<span class="bnm-flag bnm-flag--' + flag + '" tabindex="0">' +
      ico(rest ? "ExclamationCircle" : "Information") +
      '<span class="bnm-tip" role="tooltip">' + text + '</span>' +
    '</span>';
  }
  function workersPager(pages) {
    var nums = "";
    for (var n = 1; n <= Math.min(pages, 5); n++) {
      nums += '<button class="leads-pg' + (n === modal.page ? " is-active" : "") + '" data-bnc="modal-page" data-page="' + n + '" type="button">' + n + '</button>';
    }
    if (pages > 5) nums += '<span class="leads-pg-dots">' + ico("Ellipsis") + '</span>';
    return '<div class="leads-pagination">' +
      '<button class="leads-pg-icon' + (modal.page <= 1 ? " is-disabled" : "") + '" data-bnc="modal-page" data-page="' + (modal.page - 1) + '" type="button" aria-label="Previous page">' + ico("ChevronLeft") + '</button>' +
      nums +
      '<button class="leads-pg-icon' + (modal.page >= pages ? " is-disabled" : "") + '" data-bnc="modal-page" data-page="' + (modal.page + 1) + '" type="button" aria-label="Next page">' + ico("ChevronRight") + '</button>' +
    '</div>';
  }
  function workersStep() {
    var all = filteredWorkers();
    var total = all.length;
    var pages = Math.max(1, Math.ceil(total / modal.psize));
    if (modal.page > pages) modal.page = pages;
    var slice = all.slice((modal.page - 1) * modal.psize, modal.page * modal.psize);
    var tools = '<div class="bnm-tools">' +
      '<div class="bnm-search">' +
        '<input id="bnm-search" class="bnm-search-input" type="text" placeholder="Search by name" value="' + esc(modal.query) + '" autocomplete="off" aria-label="Search workers by name">' +
        ico("Search", "bnm-search-ico") +
      '</div>' +
      '<div class="bnm-chips">' + chip("agency", "Agency") + chip("position", "Position") + '</div>' +
    '</div>';
    var table = '<div class="bnm-table bnm-table--wk" role="table" aria-label="Agency workers">' +
      '<div class="bnm-tr bnm-tr--wkhead">' +
        '<span class="bnm-th">Name</span>' +
        '<span class="bnm-th">Position</span>' +
        '<span class="bnm-th">Agency</span>' +
        '<span class="bnm-th"></span>' +
      '</div>' +
      (slice.length ? slice.map(function (w) {
        var disabled = w.flag === "minor";
        return '<div class="bnm-tr bnm-tr--wk">' +
          '<span class="bnm-name">' + esc(w.name) + flagIcon(w.flag) + '</span>' +
          '<span class="bnm-cell">' + esc(w.positions) + '</span>' +
          '<span class="bnm-cell">' + esc(w.agency) + '</span>' +
          checkbox("toggle-wk", w.name, !!(modal.wkrs && modal.wkrs[w.name]), disabled, "Select " + w.name) +
        '</div>';
      }).join("") : '<div class="bnm-none">No workers match your search.</div>') +
    '</div>';
    var foot = '<div class="bnm-tfoot">' +
      '<span class="leads-records">Showing ' + slice.length + ' of ' + total + ' entries</span>' +
      workersPager(pages) +
      '<div class="leads-show"><span>Show</span>' +
        '<span class="leads-select"><select class="leads-select-el" id="bnm-psize" aria-label="Rows per page">' +
          [10, 25, 50].map(function (s) { return '<option value="' + s + '"' + (s === modal.psize ? " selected" : "") + '>' + s + '</option>'; }).join("") +
        '</select><span class="leads-select-chev">' + ico("ChevronDown") + '</span></span>' +
        '<span>entries</span></div>' +
    '</div>';
    return tools + table + foot;
  }
  function selectStaffModal() {
    var foot = modal.step === 1
      ? '<div class="bnm-foot">' +
          '<button class="proto-btn proto-btn--secondary bnm-skip" data-bnc="modal-skip" type="button">Skip</button>' +
          '<button class="proto-btn proto-btn--primary bnm-continue" data-bnc="modal-continue" type="button">Continue</button>' +
        '</div>'
      : '<div class="bnm-foot bnm-foot--split">' +
          '<button class="bnm-back" data-bnc="modal-back" type="button">' + ico("ArrowLeft") + '<span>Back</span></button>' +
          '<button class="proto-btn proto-btn--primary bnm-continue" data-bnc="modal-continue" type="button">Save Selection</button>' +
        '</div>';
    return '<div class="bnm-overlay" id="bnm-overlay">' +
      '<div class="bnm-modal" role="dialog" aria-modal="true" aria-label="Select Staff">' +
        '<button class="bnm-close" data-bnc="modal-close" type="button" aria-label="Close">' + ico("X") + '</button>' +
        '<h2 class="bnm-title">Select Staff</h2>' +
        '<div class="bnm-tabs" role="tablist">' +
          modalTab(1, "Step 1 - Agencies", "Choose the agencies you want to offer this booking to.") +
          modalTab(2, "Step 2 - Agency Workers", "Pick named agency workers for this booking.") +
        '</div>' +
        '<div class="bnm-body bnm-body--table">' + (modal.step === 1 ? agenciesStep() : workersStep()) + '</div>' +
        foot +
      '</div>' +
    '</div>';
  }

  // ---- Page ----------------------------------------------------------------------
  function render() {
    var bn = V1.pages.bookNow.getForm();
    return '<div class="bn-page bnc-page" data-screen-label="Manager · Book Now · Checkout">' +
      V1.crumb([{ label: "New Booking", act: "bn-back" }, { label: "Checkout" }]) +
      '<div class="bnc-banner">Please verify your job details and confirm your booking.</div>' +
      jobDetailsCard(bn) +
      staffingCard(bn) +
      summaryCard(bn) +
      paymentCard() +
      '<div class="bnc-actions">' +
        '<button class="proto-btn proto-btn--secondary bnc-back" data-act="bn-back" type="button">Back</button>' +
        '<button class="proto-btn proto-btn--primary bnc-confirm" data-bnc="confirm" type="button">Confirm</button>' +
      '</div>' +
      (modal.open ? selectStaffModal() : "") +
    '</div>';
  }

  // ---- Wiring ----------------------------------------------------------------------
  function wire(root) {
    var rr = rerender;

    // Promo code — Apply wakes up once the field has a value.
    var promoEl = root.querySelector("#bnc-promo");
    if (promoEl) promoEl.addEventListener("input", function () {
      promo = promoEl.value;
      var btn = root.querySelector('[data-bnc="apply-promo"]');
      if (btn) btn.classList.toggle("is-idle", !promo.trim());
    });

    // Select Staff modal — worker search keeps focus + caret across the
    // re-render each keystroke triggers.
    var searchEl = root.querySelector("#bnm-search");
    if (searchEl) searchEl.addEventListener("input", function () {
      modal.query = searchEl.value;
      modal.page = 1;
      var caret = searchEl.selectionStart;
      rr();
      var again = document.querySelector("#bnm-search");
      if (again) {
        again.focus();
        try { again.setSelectionRange(caret, caret); } catch (err) {}
      }
    });
    // Rows-per-page select.
    var psizeEl = root.querySelector("#bnm-psize");
    if (psizeEl) psizeEl.addEventListener("change", function () {
      modal.psize = parseInt(psizeEl.value, 10) || 10;
      modal.page = 1;
      rr();
    });
    // Step 1 drag-to-reorder — grabbing the handle arms the row for HTML5
    // drag; dropping on another row moves it to that priority slot.
    var dragFrom = null;
    root.querySelectorAll("[data-agrow]").forEach(function (row) {
      var handle = row.querySelector("[data-draghandle]");
      if (handle) handle.addEventListener("mousedown", function () {
        row.setAttribute("draggable", "true");
      });
      row.addEventListener("dragstart", function (e) {
        dragFrom = parseInt(row.getAttribute("data-agrow"), 10);
        row.classList.add("is-dragging");
        try {
          e.dataTransfer.setData("text/plain", String(dragFrom));
          e.dataTransfer.effectAllowed = "move";
        } catch (err) {}
      });
      row.addEventListener("dragend", function () {
        dragFrom = null;
        row.classList.remove("is-dragging");
        row.removeAttribute("draggable");
        root.querySelectorAll(".is-dragover").forEach(function (x) { x.classList.remove("is-dragover"); });
      });
      row.addEventListener("dragover", function (e) {
        if (dragFrom == null) return;
        e.preventDefault();
        row.classList.add("is-dragover");
      });
      row.addEventListener("dragleave", function () { row.classList.remove("is-dragover"); });
      row.addEventListener("drop", function (e) {
        e.preventDefault();
        if (dragFrom == null) return;
        var to = parseInt(row.getAttribute("data-agrow"), 10);
        if (to !== dragFrom && modal.order) {
          var moved = modal.order.splice(dragFrom, 1)[0];
          modal.order.splice(to, 0, moved);
          rr();
        }
      });
    });

    root.querySelectorAll("[data-bnc]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        var a = b.getAttribute("data-bnc");
        switch (a) {
          case "otc-dismiss":
            otcDismissed = true;
            rr();
            break;
          case "staffing-toggle":
            staffingOpen = !staffingOpen;
            rr();
            break;
          case "select-staff":
            modal.open = true;
            modal.step = 1;
            modal.query = ""; modal.fAgency = ""; modal.fPos = ""; modal.menu = "";
            modal.page = 1; modal.psize = 10;
            if (!modal.order) modal.order = agencyRows().map(function (x) { return x.name; });
            if (!modal.ags) {
              modal.ags = {};
              // pre-select the top 3 priority agencies (spine agency first)
              orderedAgencies().slice(0, 3).forEach(function (x) { modal.ags[x.name] = true; });
            }
            if (!modal.wkrs) {
              modal.wkrs = {};
              modal.wkrs[workerRows()[0].name] = true;   // pre-select spine worker
            }
            rr();
            break;
          case "select-all-ag": {
            var rows = orderedAgencies();
            var everyOn = rows.every(function (x) { return !!(modal.ags && modal.ags[x.name]); });
            modal.ags = {};
            if (!everyOn) rows.forEach(function (x) { modal.ags[x.name] = true; });
            rr();
            break;
          }
          case "toggle-ag": {
            var agId = b.getAttribute("data-id");
            if (!modal.ags) modal.ags = {};
            if (modal.ags[agId]) delete modal.ags[agId]; else modal.ags[agId] = true;
            rr();
            break;
          }
          case "toggle-wk": {
            var wkId = b.getAttribute("data-id");
            if (!modal.wkrs) modal.wkrs = {};
            if (modal.wkrs[wkId]) delete modal.wkrs[wkId]; else modal.wkrs[wkId] = true;
            rr();
            break;
          }
          case "chip": {
            var kind = b.getAttribute("data-kind");
            modal.menu = modal.menu === kind ? "" : kind;
            rr();
            break;
          }
          case "chip-pick": {
            var pKind = b.getAttribute("data-kind"), pVal = b.getAttribute("data-val");
            if (pKind === "agency") modal.fAgency = pVal; else modal.fPos = pVal;
            modal.menu = "";
            modal.page = 1;
            rr();
            break;
          }
          case "chip-clear": {
            e.stopPropagation();   // don't re-open the chip menu underneath
            if (b.getAttribute("data-kind") === "agency") modal.fAgency = ""; else modal.fPos = "";
            modal.menu = "";
            modal.page = 1;
            rr();
            break;
          }
          case "modal-page": {
            var pg = parseInt(b.getAttribute("data-page"), 10) || 1;
            var pmax = Math.max(1, Math.ceil(filteredWorkers().length / modal.psize));
            var next = Math.min(Math.max(1, pg), pmax);
            if (next !== modal.page) { modal.page = next; rr(); }
            break;
          }
          case "modal-step":
            modal.step = parseInt(b.getAttribute("data-step"), 10) || 1;
            rr();
            break;
          case "modal-back":
            modal.step = 1;
            rr();
            break;
          case "modal-continue":
            if (modal.step === 1) { modal.step = 2; rr(); }
            else {
              var nW = Object.keys(modal.wkrs || {}).length;
              var nA = Object.keys(modal.ags || {}).length;
              modal.open = false;
              rr();
              V1.toast(nW
                ? "Selection saved — " + nW + (nW === 1 ? " worker" : " workers") + " requested across " + nA + (nA === 1 ? " agency" : " agencies")
                : "Selection saved — booking offered to " + nA + (nA === 1 ? " agency" : " agencies"));
            }
            break;
          case "modal-skip":
          case "modal-close":
            modal.open = false;
            rr();
            break;
          case "apply-promo":
            if (!promo.trim()) break;
            V1.toast("Promo code “" + promo.trim() + "” isn’t valid for this account");
            break;
          case "confirm": {
            // Persist the booking, then land on the My Staffing window
            // (usually Future) where the saved record now lists.
            var savedRec = V1.bookings ? V1.bookings.add(buildRecord(V1.pages.bookNow.getForm())) : null;
            V1.pages.bookNow.resetForm();
            promo = "";
            modal = { open: false, step: 1, ags: null, wkrs: null, order: null,
              query: "", fAgency: "", fPos: "", menu: "", page: 1, psize: 10 };
            V1.state.staffingTab = savedRec ? V1.bookings.windowOf(savedRec) : "future";
            V1.state.view = "m-staffing";
            V1.render();
            window.scrollTo(0, 0);
            V1.toast("Booking confirmed — staffing in progress");
            break;
          }
          default: break;
        }
      });
    });

    // Clicking the dark scrim (not the dialog) closes the modal.
    var overlay = root.querySelector("#bnm-overlay");
    if (overlay) overlay.addEventListener("mousedown", function (e) {
      if (e.target === overlay) { modal.open = false; rr(); }
    });
  }

  // Escape closes the Select Staff modal — bound ONCE at the document so
  // it survives re-renders.
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && modal.open && V1.state && V1.state.view === "m-checkout") {
      modal.open = false;
      rerender();
    }
  });

  V1.pages.bookNowCheckout = { render: render, wire: wire };
  // Linear demo: snapshot the booking exactly as entered — the persisted
  // record shape (buildRecord) PLUS the raw form — so the walkthrough can
  // carry it through later beats without confirming / resetting the form.
  V1.pages.bookNowCheckout.snapshot = function () {
    var bn = V1.pages.bookNow.getForm();
    var rec = buildRecord(bn);
    rec.form = JSON.parse(JSON.stringify(bn));
    return rec;
  };
})(window.V1);
