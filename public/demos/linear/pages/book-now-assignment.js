// =====================================================================
//  FLEX WORK V1 · pages/book-now-assignment  (IA version: V1)
//  ---------------------------------------------------------------------
//  Long-Term Assignments configurator — the rich "When's the job?" body
//  shown in the Book Now flow when the Long-Term Assignments feature flag
//  is on (Settings → Feature Flags). Replaces the simple start/end
//  dropdowns with:
//    · Start / End date fields that can be TYPED or picked from a popover
//      calendar (type "07/01/2026", "Jul 1 2026" or "2026-07-01").
//    · A recurrence control — Daily / Every weekday / Weekly (+ day-of-week
//      picker).
//    · An Advanced configuration disclosure — repeat-every-N-weeks, an
//      "Ends on date / after N shifts" choice, skip public holidays, and
//      keep-the-same-talent.
//    · A live summary of how many shifts the configuration resolves to.
//
//  Stateless about the booking form — every entry point receives the live
//  `bn` form object from pages/book-now.js. Exposes window.V1.bnAssignment
//  = { body, badge, wire, expand, describe, defaults }. expand(bn) is the
//  single source of truth for the resolved shift dates, shared with the
//  Checkout step. Loaded AFTER core.js, before app.js boots.
// =====================================================================
(function (V1) {
  "use strict";
  var ico = V1.ico, esc = V1.escapeHtml;

  var MONTHS = ["January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"];
  var DOWS = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
  var DOWS_FULL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var DOWS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var DOW_ORDER = [1, 2, 3, 4, 5, 6, 0]; // Mon … Sun for the day picker

  // US public holidays around the demo window — "Skip public holidays"
  // drops any shift landing on one of these.
  var HOLIDAYS = {
    "2026-01-01": 1, "2026-01-19": 1, "2026-02-16": 1, "2026-05-25": 1, "2026-06-19": 1,
    "2026-07-03": 1, "2026-07-04": 1, "2026-09-07": 1, "2026-10-12": 1, "2026-11-11": 1,
    "2026-11-26": 1, "2026-11-27": 1, "2026-12-24": 1, "2026-12-25": 1,
    "2027-01-01": 1, "2027-01-18": 1,
  };

  // ---- Date helpers ----------------------------------------------------
  function isoOf(d) {
    return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
  }
  function isoToDate(iso) { var p = String(iso).split("-"); return new Date(+p[0], (+p[1]) - 1, +p[2]); }
  function fmtLabel(iso) {
    if (!iso) return "";
    var d = isoToDate(iso);
    return DOWS_SHORT[d.getDay()] + ", " + MONTHS[d.getMonth()].slice(0, 3) + " " + d.getDate() + ", " + d.getFullYear();
  }
  function today0() { var t = new Date(); t.setHours(0, 0, 0, 0); return t; }
  function sundayOf(d) { var c = new Date(d); c.setHours(0, 0, 0, 0); c.setDate(c.getDate() - c.getDay()); return c; }
  function mkDate(y, mo, da) { var x = new Date(y, mo, da); return isNaN(x.getTime()) ? null : x; }
  // Lenient typed-date parser: ISO, m/d/yyyy (or . / -), or anything Date can read.
  function parseTyped(str) {
    str = String(str || "").trim();
    if (!str) return null;
    var m;
    if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(str))) return mkDate(+m[1], +m[2] - 1, +m[3]);
    if ((m = /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})$/.exec(str))) {
      var y = +m[3]; if (y < 100) y += 2000;
      return mkDate(y, +m[1] - 1, +m[2]);
    }
    var d = new Date(str);
    return isNaN(d.getTime()) ? null : mkDate(d.getFullYear(), d.getMonth(), d.getDate());
  }
  function clampToday(d) { var t = today0(); return d < t ? t : d; }

  // ---- Defaults --------------------------------------------------------
  function defaults() {
    return {
      range: { start: "", end: "" },
      recur: {
        freq: "weekdays",          // "daily" | "weekdays" | "weekly"
        days: [1, 2, 3, 4, 5],     // weekday indices (0=Sun) for "weekly"
        interval: 1,               // every N weeks (weekly)
        endMode: "date",           // "date" | "count"
        count: 12,                 // number of shifts when endMode="count"
        skipHolidays: false,
        sameTalent: true,
      },
      ui: { openCal: null, calY: null, calM: null, advOpen: false },
    };
  }

  // ---- Resolve the configuration to a sorted list of shift Dates -------
  function expand(bn) {
    if (!bn || !bn.range || !bn.range.start) return [];
    var r = bn.recur || {};
    var startD = isoToDate(bn.range.start);
    var days = r.freq === "daily" ? [0, 1, 2, 3, 4, 5, 6]
      : r.freq === "weekdays" ? [1, 2, 3, 4, 5]
        : (r.days || []);
    if (!days.length) return [];
    var interval = r.freq === "weekly" ? Math.max(1, parseInt(r.interval, 10) || 1) : 1;
    var byCount = r.endMode === "count";
    var endD = (!byCount && bn.range.end) ? isoToDate(bn.range.end) : null;
    if (!byCount && !endD) return [];
    var want = byCount ? Math.max(1, parseInt(r.count, 10) || 1) : Infinity;
    var CAP = 400;
    var anchor = sundayOf(startD);
    var out = [];
    var d = new Date(startD);
    for (var i = 0; i < CAP * 3 && out.length < Math.min(want, CAP); i++) {
      if (endD && d > endD) break;
      var wk = Math.round((sundayOf(d) - anchor) / (7 * 86400000));
      if (days.indexOf(d.getDay()) !== -1 && wk % interval === 0) {
        var iso = isoOf(d);
        if (!(r.skipHolidays && HOLIDAYS[iso])) out.push(new Date(d));
      }
      d.setDate(d.getDate() + 1);
    }
    return out;
  }

  // ---- Human description of the recurrence -----------------------------
  function describe(bn) {
    var r = bn.recur || {};
    if (r.freq === "daily") return "Every day";
    if (r.freq === "weekdays") return "Every weekday (Mon–Fri)";
    var names = DOW_ORDER.filter(function (di) { return (r.days || []).indexOf(di) !== -1; })
      .map(function (di) { return DOWS_SHORT[di]; });
    var dayStr = names.join(", ") || "—";
    var every = (r.interval > 1) ? ("Every " + r.interval + " weeks") : "Weekly";
    return every + " on " + dayStr;
  }

  // ---- Popover month grid (reuses .bn-month-grid / .bn-day) -------------
  function popMonth(bn, field) {
    var y = bn.ui.calY, m = bn.ui.calM;
    var sel = bn.range[field];
    var today = today0();
    var minStart = (field === "end" && bn.range.start) ? isoToDate(bn.range.start) : null;
    var startDow = new Date(y, m, 1).getDay();
    var cells = "";
    for (var i = 0; i < 42; i++) {
      var d = new Date(y, m, 1 - startDow + i);
      var inMonth = d.getMonth() === m;
      var iso = isoOf(d);
      var blocked = d < today || (minStart && d < minStart);
      var isToday = d.getTime() === today.getTime();
      var selectable = inMonth && !blocked;
      var cls = "bn-day" +
        (inMonth ? "" : " is-out") +
        (inMonth && blocked ? " is-past" : "") +
        (isToday && inMonth ? " is-today" : "") +
        (selectable && iso === sel ? " is-sel" : "");
      cells += '<button type="button" class="' + cls + '"' +
        (selectable ? ' data-bn-asg="pick" data-field="' + field + '" data-iso="' + iso + '"' : ' tabindex="-1" aria-hidden="true"') +
        '>' + d.getDate() + '</button>';
    }
    return '<div class="bn-datepop" role="dialog" aria-label="Choose a date">' +
      '<div class="bn-datepop-head">' +
        '<button class="bn-datepop-nav" data-bn-asg="cal-prev" type="button" aria-label="Previous month">' + ico("ChevronLeft") + '</button>' +
        '<span class="bn-datepop-title">' + MONTHS[m] + " " + y + '</span>' +
        '<button class="bn-datepop-nav" data-bn-asg="cal-next" type="button" aria-label="Next month">' + ico("ChevronRight") + '</button>' +
      '</div>' +
      '<div class="bn-month-grid bn-month-grid--head">' +
        DOWS.map(function (w) { return '<span class="bn-dow">' + w + '</span>'; }).join("") +
      '</div>' +
      '<div class="bn-month-grid">' + cells + '</div>' +
    '</div>';
  }

  // ---- Date field (typeable input + calendar popover) ------------------
  function dateField(bn, field, label, disabled, autoIso) {
    var iso = bn.range[field];
    var val = disabled ? (autoIso ? fmtLabel(autoIso) : "") : fmtLabel(iso);
    var open = !disabled && bn.ui.openCal === field;
    return '<div class="bn-range-field">' +
      '<div class="bn-fieldlabel">' + label + '</div>' +
      '<div class="bn-datefield' + (open ? " is-open" : "") + (disabled ? " is-disabled" : "") + '" data-field="' + field + '">' +
        '<input class="bn-input bn-input--gray bn-date-input" id="bn-date-' + field + '" type="text" autocomplete="off" ' +
          'value="' + esc(val) + '" placeholder="' + (disabled ? "Auto" : "mm/dd/yyyy") + '"' + (disabled ? " disabled" : "") +
          ' aria-label="' + esc(label) + '">' +
        '<button class="bn-date-btn" data-bn-asg="cal-open" data-field="' + field + '" type="button"' +
          (disabled ? " disabled" : "") + ' aria-label="Open ' + esc(label) + ' calendar">' + ico("CalendarDays") + '</button>' +
        (open ? popMonth(bn, field) : "") +
      '</div>' +
    '</div>';
  }

  // ---- Recurrence segmented control ------------------------------------
  function recurSeg(bn) {
    var FREQ = [["daily", "Daily"], ["weekdays", "Every weekday"], ["weekly", "Weekly"]];
    return '<div class="bn-recur" role="tablist" aria-label="Recurrence">' +
      FREQ.map(function (f) {
        var on = bn.recur.freq === f[0];
        return '<button class="bn-recur-seg' + (on ? " is-on" : "") + '" data-bn-asg="freq" data-freq="' + f[0] + '" ' +
          'type="button" role="tab" aria-selected="' + on + '">' + f[1] + '</button>';
      }).join("") +
    '</div>';
  }

  // ---- Day-of-week picker (weekly only) --------------------------------
  function dowPicker(bn) {
    return '<div class="bn-dow-pills" role="group" aria-label="Days of the week">' +
      DOW_ORDER.map(function (di) {
        var on = bn.recur.days.indexOf(di) !== -1;
        return '<button class="bn-dow-pill' + (on ? " is-on" : "") + '" data-bn-asg="dow" data-dow="' + di + '" ' +
          'type="button" aria-pressed="' + on + '" aria-label="' + DOWS_FULL[di] + '">' + DOWS_SHORT[di].slice(0, 2) + '</button>';
      }).join("") +
    '</div>';
  }

  // ---- Checkbox row (local copy of the Book Now bn-check) --------------
  function checkRow(id, label, checked) {
    return '<label class="bn-check" for="' + id + '">' +
      '<input type="checkbox" id="' + id + '"' + (checked ? " checked" : "") + '>' +
      '<span class="bn-check-box">' + ico("Check") + '</span>' +
      '<span class="bn-check-label">' + esc(label) + '</span>' +
    '</label>';
  }

  // ---- Advanced configuration disclosure -------------------------------
  function advanced(bn) {
    var r = bn.recur, open = bn.ui.advOpen, rows = "";
    if (r.freq === "weekly") {
      rows += '<div class="bn-adv-row">' +
        '<span class="bn-adv-label">Repeat every</span>' +
        '<input class="bn-input bn-input--gray bn-adv-num" id="bn-asg-interval" type="text" inputmode="numeric" ' +
          'value="' + esc(String(r.interval)) + '" aria-label="Repeat every N weeks">' +
        '<span class="bn-adv-unit">week' + (r.interval === 1 ? "" : "s") + '</span>' +
      '</div>';
    }
    rows += '<div class="bn-adv-row bn-adv-row--ends">' +
      '<span class="bn-adv-label">Ends</span>' +
      '<label class="bn-radio bn-adv-radio"><input type="radio" name="bn-asg-endmode" value="date"' + (r.endMode === "date" ? " checked" : "") + '>' +
        '<span class="bn-radio-dot"></span><span class="bn-radio-label">On end date</span></label>' +
      '<label class="bn-radio bn-adv-radio"><input type="radio" name="bn-asg-endmode" value="count"' + (r.endMode === "count" ? " checked" : "") + '>' +
        '<span class="bn-radio-dot"></span><span class="bn-radio-label">After</span></label>' +
      '<input class="bn-input bn-input--gray bn-adv-num" id="bn-asg-count" type="text" inputmode="numeric" ' +
        'value="' + esc(String(r.count)) + '"' + (r.endMode === "count" ? "" : " disabled") + ' aria-label="Number of shifts">' +
      '<span class="bn-adv-unit">shifts</span>' +
    '</div>';
    rows += '<div class="bn-adv-checks">' +
      checkRow("bn-asg-holidays", "Skip public holidays", r.skipHolidays) +
      checkRow("bn-asg-sametalent", "Keep the same talent for the full assignment", r.sameTalent) +
    '</div>';
    return '<div class="bn-adv">' +
      '<button class="bn-adv-toggle' + (open ? " is-open" : "") + '" data-bn-asg="adv-toggle" type="button" aria-expanded="' + open + '">' +
        ico("ChevronRight", "bn-adv-chev") + '<span>Advanced configuration</span>' +
      '</button>' +
      (open ? '<div class="bn-adv-body">' + rows + '</div>' : "") +
    '</div>';
  }

  // ---- Live summary ----------------------------------------------------
  function hint(text) {
    return '<div class="bn-lt-hint">' + ico("Information", "bn-lt-hint-ico") + '<span>' + esc(text) + '</span></div>';
  }
  function summary(bn) {
    if (!bn.range.start) return hint("Choose a start date to begin.");
    if (bn.recur.freq === "weekly" && !bn.recur.days.length) return hint("Select at least one day of the week.");
    if (bn.recur.endMode === "date" && !bn.range.end) return hint("Choose an end date, or set “Ends” to a number of shifts.");
    var dates = expand(bn);
    if (!dates.length) return hint("No shifts match this configuration — adjust the dates or recurrence.");
    var first = isoOf(dates[0]), last = isoOf(dates[dates.length - 1]);
    var tags = "";
    if (bn.recur.skipHolidays) tags += '<span class="bn-lt-tag">' + ico("Check", "bn-lt-tag-ico") + 'Holidays skipped</span>';
    if (bn.recur.sameTalent) tags += '<span class="bn-lt-tag">' + ico("Check", "bn-lt-tag-ico") + 'Same talent</span>';
    return '<div class="bn-lt-summary">' +
      '<div class="bn-lt-summary-main">' + ico("CalendarDays", "bn-lt-summary-ico") +
        '<span><b>' + dates.length + ' shift' + (dates.length === 1 ? "" : "s") + '</b> · ' + esc(describe(bn)) + '</span></div>' +
      '<div class="bn-lt-summary-sub">' + esc(fmtLabel(first)) + ' → ' + esc(fmtLabel(last)) + '</div>' +
      (tags ? '<div class="bn-lt-tags">' + tags + '</div>' : "") +
    '</div>';
  }

  // ---- Card body + header badge ----------------------------------------
  function badge() {
    return '<span class="bn-lt-badge">' + ico("CalendarDays", "bn-lt-badge-ico") + 'Long-term assignment</span>';
  }
  function body(bn) {
    var dates = expand(bn);
    var endAuto = (bn.recur.endMode === "count" && dates.length) ? isoOf(dates[dates.length - 1]) : "";
    return '<p class="bn-help">Set the date range and how the assignment recurs. Each date can be typed or picked from the calendar.</p>' +
      '<div class="bn-range">' +
        dateField(bn, "start", "Start Date", false, "") +
        '<span class="bn-range-arrow" aria-hidden="true">' + ico("ArrowRight") + '</span>' +
        dateField(bn, "end", "End Date", bn.recur.endMode === "count", endAuto) +
      '</div>' +
      '<div class="bn-fieldlabel bn-recur-label">Repeats</div>' +
      recurSeg(bn) +
      (bn.recur.freq === "weekly" ? dowPicker(bn) : "") +
      advanced(bn) +
      summary(bn);
  }

  // ---- Wiring ----------------------------------------------------------
  // `rr` re-renders the page preserving scroll (provided by book-now.js).
  function wire(root, bn, rr) {
    // Typeable date inputs — commit on Enter / blur, revert on bad input.
    ["start", "end"].forEach(function (field) {
      var inp = root.querySelector("#bn-date-" + field);
      if (!inp || inp.disabled) return;
      function commit() {
        var parsed = parseTyped(inp.value);
        if (!parsed) { inp.value = fmtLabel(bn.range[field]); return; }
        var iso = isoOf(clampToday(parsed));
        if (field === "end" && bn.range.start && isoToDate(iso) < isoToDate(bn.range.start)) {
          V1.toast("End date can’t be before the start date");
          inp.value = fmtLabel(bn.range.end);
          return;
        }
        bn.range[field] = iso;
        if (field === "start" && bn.range.end && isoToDate(bn.range.end) < isoToDate(iso)) bn.range.end = "";
        bn.ui.openCal = null;
        rr();
      }
      inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); commit(); } });
      inp.addEventListener("blur", commit);
    });

    // Delegated click actions (calendar, recurrence, day pills, advanced).
    root.querySelectorAll("[data-bn-asg]").forEach(function (b) {
      b.addEventListener("click", function () {
        var a = b.getAttribute("data-bn-asg");
        if (a === "cal-open") {
          var field = b.getAttribute("data-field");
          if (bn.ui.openCal === field) { bn.ui.openCal = null; }
          else {
            bn.ui.openCal = field;
            var base = bn.range[field] ? isoToDate(bn.range[field])
              : (field === "end" && bn.range.start ? isoToDate(bn.range.start) : today0());
            bn.ui.calY = base.getFullYear(); bn.ui.calM = base.getMonth();
          }
          rr(); return;
        }
        if (a === "cal-prev") { bn.ui.calM--; if (bn.ui.calM < 0) { bn.ui.calM = 11; bn.ui.calY--; } rr(); return; }
        if (a === "cal-next") { bn.ui.calM++; if (bn.ui.calM > 11) { bn.ui.calM = 0; bn.ui.calY++; } rr(); return; }
        if (a === "pick") {
          var f = b.getAttribute("data-field"), iso = b.getAttribute("data-iso");
          if (f === "end" && bn.range.start && isoToDate(iso) < isoToDate(bn.range.start)) return;
          bn.range[f] = iso;
          if (f === "start" && bn.range.end && isoToDate(bn.range.end) < isoToDate(iso)) bn.range.end = "";
          bn.ui.openCal = null; rr(); return;
        }
        if (a === "freq") {
          var fq = b.getAttribute("data-freq");
          bn.recur.freq = fq;
          if (fq === "weekly" && !bn.recur.days.length) {
            bn.recur.days = [bn.range.start ? isoToDate(bn.range.start).getDay() : 1];
          }
          rr(); return;
        }
        if (a === "dow") {
          var di = parseInt(b.getAttribute("data-dow"), 10);
          var ix = bn.recur.days.indexOf(di);
          if (ix === -1) bn.recur.days.push(di); else bn.recur.days.splice(ix, 1);
          rr(); return;
        }
        if (a === "adv-toggle") { bn.ui.advOpen = !bn.ui.advOpen; rr(); return; }
      });
    });

    // Advanced numeric inputs.
    var iv = root.querySelector("#bn-asg-interval");
    if (iv) iv.addEventListener("blur", function () {
      var n = parseInt(iv.value, 10); bn.recur.interval = (isNaN(n) || n < 1) ? 1 : Math.min(12, n); rr();
    });
    var ct = root.querySelector("#bn-asg-count");
    if (ct) ct.addEventListener("blur", function () {
      var n = parseInt(ct.value, 10); bn.recur.count = (isNaN(n) || n < 1) ? 1 : Math.min(260, n); rr();
    });
    // Ends radios + advanced toggles.
    root.querySelectorAll('input[name="bn-asg-endmode"]').forEach(function (r) {
      r.addEventListener("change", function () { if (r.checked) { bn.recur.endMode = r.value; rr(); } });
    });
    var sh = root.querySelector("#bn-asg-holidays");
    if (sh) sh.addEventListener("change", function () { bn.recur.skipHolidays = sh.checked; rr(); });
    var st = root.querySelector("#bn-asg-sametalent");
    if (st) st.addEventListener("change", function () { bn.recur.sameTalent = st.checked; rr(); });
  }

  V1.bnAssignment = {
    defaults: defaults,
    body: body,
    badge: badge,
    wire: wire,
    expand: expand,
    describe: describe,
  };
})(window.V1);
