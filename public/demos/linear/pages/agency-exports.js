// =====================================================================
//  FLEX WORK V1 · pages/agency-exports  (IA version: V1)
//  ---------------------------------------------------------------------
//  Agency Member role — Jobs → Exports. The agency portal's timesheets
//  export: a single V1 card (shared proto-acc vocabulary from the
//  Agencies record) with a Dates form — Period Begins / Period Ends
//  date fields on the shared contract input styles (ctr-input /
//  ctr-datewrap) and a primary Generate pill that stays disabled until
//  the typed range is valid. Generate downloads a real .csv of the
//  agency's timesheet rows (past + in-progress bookings from the org's
//  agencyJobs data) whose dates fall inside the period.
//  Registers window.V1.pages.agencyExports = { render, wire }.
// =====================================================================
(function (V1) {
  "use strict";
  var ico = V1.ico, esc = V1.escapeHtml, toast = V1.toast;

  var RE_DATE = /^\d{1,2}\/\d{1,2}\/\d{4}$/;

  // ---------- date helpers ----------------------------------------------
  function parseDate(v) {
    v = (v || "").trim();
    if (!RE_DATE.test(v)) return null;
    var d = new Date(v);
    return isNaN(d.getTime()) ? null : d;
  }
  // Valid when both fields parse and the period doesn't end before it
  // begins. Returns { begin, end } or null.
  function validRange() {
    var a = parseDate(V1.state.amExpBegin), b = parseDate(V1.state.amExpEnd);
    return a && b && a.getTime() <= b.getTime() ? { begin: a, end: b } : null;
  }
  function pad2(n) { return n < 10 ? "0" + n : "" + n; }
  function stamp(d) { return pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) + "-" + d.getFullYear(); }

  // ---------- fragments --------------------------------------------------
  function dateField(label, key, val) {
    return '<div class="aex-field">' +
      '<label class="aex-label" for="aex-' + key + '">' + label + '</label>' +
      '<div class="ctr-datewrap aex-datewrap">' +
        '<input class="ctr-input ctr-date" id="aex-' + key + '" type="text" autocomplete="off" ' +
          'value="' + esc(val || "") + '" placeholder="mm/dd/yyyy" data-aexdate="' + key + '" aria-label="' + label + '">' +
        ico("CalendarDays", "ctr-date-ico") +
      '</div>' +
    '</div>';
  }

  // ---------- render ------------------------------------------------------
  function render() {
    var state = V1.state;
    return V1.crumb([{ label: "Exports" }]) +
      '<section class="proto-acc-item aex-card" data-screen-label="Agency Jobs Exports">' +
        '<div class="proto-acc-head aex-head">' +
          ico("Settings", "lead") +
          '<span class="proto-acc-title">Timesheets</span>' +
        '</div>' +
        '<div class="aex-body">' +
          '<h3 class="aex-title">Dates</h3>' +
          '<p class="aex-desc">Please select the start and end date to generate your timesheets list to be exported</p>' +
          '<div class="aex-grid">' +
            dateField("Period Begins", "begin", state.amExpBegin) +
            dateField("Period Ends", "end", state.amExpEnd) +
          '</div>' +
          '<button class="proto-btn proto-btn--primary" data-aexgen' + (validRange() ? "" : " disabled") + '>Generate</button>' +
        '</div>' +
      '</section>';
  }

  // ---------- export ------------------------------------------------------
  // Timesheet rows = the agency's past + in-progress bookings whose date
  // (first day, for multi-day ranges) falls inside the period.
  function csvCell(v) { return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; }

  function exportCsv(range) {
    var jobs = V1.org().agencyJobs || {};
    var rows = [];
    ["past", "active"].forEach(function (t) {
      (jobs[t] || []).forEach(function (r) {
        var d = parseDate((r.date || "").split(" - ")[0]);
        if (!d || d.getTime() < range.begin.getTime() || d.getTime() > range.end.getTime()) return;
        rows.push([r.est, r.name || "", r.date, r.loc, (r.fill && r.fill[0] ? r.fill[0][1] : ""), r.bill || "", r.status || ""]);
      });
    });
    if (!rows.length) { toast("No timesheets found in the selected period"); return; }

    var csv = [["Establishment", "Job Name", "Date", "Location", "Fulfilled", "Bill", "Status"]]
      .concat(rows)
      .map(function (r) { return r.map(csvCell).join(","); })
      .join("\r\n");
    var blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "timesheets_" + stamp(range.begin) + "_" + stamp(range.end) + ".csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    toast("Timesheets export generated");
  }

  // ---------- wire ----------------------------------------------------------
  function wire(app) {
    var btn = app.querySelector("[data-aexgen]");

    // typed dates persist in state; the button follows range validity
    app.querySelectorAll("[data-aexdate]").forEach(function (inp) {
      inp.addEventListener("input", function () {
        if (inp.getAttribute("data-aexdate") === "begin") V1.state.amExpBegin = inp.value;
        else V1.state.amExpEnd = inp.value;
        if (btn) btn.disabled = !validRange();
      });
    });

    if (btn) btn.addEventListener("click", function () {
      var range = validRange();
      if (range) exportCsv(range);
    });
  }

  V1.pages.agencyExports = { id: "agency-exports", render: render, wire: wire };
})(window.V1);
