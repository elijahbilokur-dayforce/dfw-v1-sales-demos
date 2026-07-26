// =====================================================================
//  FLEX WORK V1 · pages/talent-detail  (IA version: V1)
//  ---------------------------------------------------------------------
//  Workforce → Talent → talent record detail. Reached by clicking the
//  open-in-new action (or any row) in the Talent roster (pages/talent.js).
//  Mirrors the company-record detail vocabulary (pages/company.js +
//  styles-company.css): a NO-PHOTO hero with a Status badge, identity
//  block (name / Employment ID / Hired Date), three half-donut gauges
//  (Total On Time · Avg. Rating · Worked/Cancelled/No Show) and the
//  colored Past / Active / Future Jobs clipboard counters, followed by
//  the collapsible record sections — all collapsed by default:
//    Talent Details · Career, Positions & Sectors · Leave · Payments ·
//    Schedule · Notifications · Background Checks · Accreditations ·
//    Job Invites · Blocked · Warnings & Suspensions · Referrals ·
//    Comments · Logs.
//
//  Reuses the .proto-acc accordion (styles-agencies.css), the company
//  field-grid / table / composer / log vocabulary (styles-company.css)
//  and adds the gauge hero + schedule grid in styles-talent-detail.css.
//  Registers window.V1.pages.talentDetail. Loaded AFTER core.js +
//  pages/talent.js.
// =====================================================================
(function (V1) {
  "use strict";
  var ico = V1.ico, esc = V1.escapeHtml;

  var GUID_FULL = "8c41f9a2-71b4-4e0c-9d3f-2a6b5c8e1f04";

  // -------- deterministic per-talent variation (stable across renders) --
  function hash(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h * 16777619) >>> 0; }
    return h;
  }

  // -------- half-donut gauge (single value) -----------------------------
  // frac 0..1, color. viewBox 0 0 200 116, semicircle r=80.
  var ARC = "M 20 100 A 80 80 0 0 1 180 100";
  var ARC_LEN = Math.PI * 80; // ≈ 251.33

  function gauge(frac, color, centerHtml, label) {
    frac = Math.max(0, Math.min(1, frac));
    var off = ARC_LEN * (1 - frac);
    return '<div class="tal-gauge">' +
      '<div class="tal-gauge-svg">' +
        '<svg viewBox="0 0 200 116" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
          '<path d="' + ARC + '" fill="none" stroke="#e9ecef" stroke-width="22" stroke-linecap="round"/>' +
          '<path d="' + ARC + '" fill="none" stroke="' + color + '" stroke-width="22" stroke-linecap="round" ' +
            'stroke-dasharray="' + ARC_LEN.toFixed(2) + '" stroke-dashoffset="' + off.toFixed(2) + '"/>' +
        '</svg>' +
        '<div class="tal-gauge-center">' + centerHtml + '</div>' +
      '</div>' +
      '<div class="tal-gauge-label">' + label + '</div>' +
    '</div>';
  }

  // multi-segment gauge: blue (worked) + amber (cancelled) + red (no show)
  function gaugeMulti(worked, cancelled, noshow, centerHtml, label) {
    var total = worked + cancelled + noshow || 1;
    var wf = worked / total, cf = cancelled / total, nf = noshow / total;
    function seg(start, len, color) {
      if (len <= 0) return "";
      return '<path d="' + ARC + '" fill="none" stroke="' + color + '" stroke-width="22" ' +
        'stroke-dasharray="' + (len * ARC_LEN).toFixed(2) + ' ' + ARC_LEN.toFixed(2) + '" ' +
        'stroke-dashoffset="' + (-start * ARC_LEN).toFixed(2) + '"/>';
    }
    return '<div class="tal-gauge">' +
      '<div class="tal-gauge-svg">' +
        '<svg viewBox="0 0 200 116" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
          '<path d="' + ARC + '" fill="none" stroke="#e9ecef" stroke-width="22" stroke-linecap="round"/>' +
          seg(0, wf, "var(--primary-0)") +
          seg(wf, cf, "var(--warning-0)") +
          seg(wf + cf, nf, "#e13336") +
        '</svg>' +
        '<div class="tal-gauge-center">' + centerHtml + '</div>' +
      '</div>' +
      '<div class="tal-gauge-label">' + label + '</div>' +
    '</div>';
  }

  // -------- colored clipboard counter (Past / Active / Future) ----------
  function jobStat(count, label, tone) {
    return '<div class="tal-job tal-job--' + tone + '">' +
        ico("Clipboard", "tal-job-ico") +
        '<span class="tal-job-count">' + esc(String(count)) + '</span>' +
        '<button class="tal-job-label" data-act="talent-jobs">' + esc(label) + '</button>' +
      '</div>';
  }

  // ---------- realistic record data -------------------------------------
  // Career summary — positions worked, tier, shift count, avg rating.
  // Career summary — positions this org staffs, with believable history.
  var CAREER = (function () {
    var P = V1.org().positions, tiers = ["Solid", "Outstanding", "Solid", "Solid", "Solid"];
    return P.slice(0, 8).map(function (pos, i) {
      return [pos, tiers[i % tiers.length], i === 0 ? "64" : (i < 4 ? String((4 - i) * 3 + 1) : "0"), "0"];
    });
  })();

  var ACCREDS = [
    ["Human Betterment", "Expired", "API Automation", "QA Automation Engineer", "NY", "02/28/2025", "N/A"],
  ];

  var BLOCKED = [
    ["Saul Emmerich Ltd", "Never rating"],
    ["Roslyn Kozey Ltd", "Never rating"],
    ["Rebeca Hyatt Ltd", "Never rating"],
    ["Porter Block Ltd", "Never rating"],
    ["Tania Little Ltd", "Never rating"],
    ["Zoila Brakus Ltd", "Never rating"],
    ["Jerod Hilll Ltd", "Never rating"],
  ];

  // Job invites (one production page; full set is paginated like the ref).
  var INVITES = [
    ["RY Unit", "Bar Back", "04/10/2026", "4 Hrs", "N/A", "Accepted"],
    ["NY Location", "Barback", "11/24/2025", "4 Hrs", "03:50 PM, 11/19/2025", "Invitation Expired"],
    ["NY Location", "Cashier", "11/24/2025", "4 Hrs", "03:50 PM, 11/19/2025", "Invitation Expired"],
    ["NY Location", "Cook I", "11/24/2025", "4 Hrs", "09:15 AM, 11/24/2025", "Pending"],
    ["NY Location", "Barback", "11/21/2025", "4 Hrs", "03:50 PM, 11/19/2025", "Invitation Expired"],
    ["NY Location", "Cashier", "11/21/2025", "4 Hrs", "09:52 AM, 11/12/2025", "Invitation Expired"],
    ["NY Location", "Barback", "11/20/2025", "4 Hrs", "N/A", "Pending"],
    ["NY Location", "Barback", "11/20/2025", "4.25 Hrs", "03:50 PM, 11/19/2025", "Invitation Expired"],
    ["NY Location", "Barback", "11/20/2025", "4 Hrs", "04:02 PM, 11/19/2025", "Invitation Expired"],
    ["NY Location", "Barback", "11/20/2025", "4 Hrs", "04:02 PM, 11/19/2025", "Invitation Expired"],
  ];

  var LOGS = [
    { time: ["11/19/2025", "04:02 PM"], action: "Job Invite Sent", user: "System",
      meta: [["Job", "NY Location"], ["Position", "Barback"], ["Status", "pending"]] },
    { time: ["04/12/2024", "09:30 AM"], action: "Accreditation Added", user: "Priya Nair",
      meta: [["Name", "Human Betterment"], ["Sector", "API Automation"], ["State", "NY"]] },
    { time: ["12/16/2020", "04:03 PM"], action: "Talent Hired", user: "Marcus Reilly",
      meta: [["ID", "8c41f9a2-71b4-4e0c-9d3f-2a6b5c8e1f04"], ["Status", "active"], ["Market", "Denver"]] },
  ];

  // ---------- shared builders (match company.js vocabulary) -------------
  function fieldGrid(pairs, cols) {
    return '<div class="cmp-fields' + (cols === 2 ? " cmp-fields--2" : "") + '">' +
      pairs.map(function (p) {
        return '<div class="cmp-field"><div class="cmp-f-k">' + esc(p[0]) + '</div>' +
          '<div class="cmp-f-v">' + p[1] + '</div></div>';
      }).join("") + '</div>';
  }

  function searchBox(label) {
    return '<div class="cli-search">' +
        '<input class="cli-search-input" type="text" placeholder="Search" aria-label="' + esc(label) + '" />' +
        '<button class="cli-search-btn" data-search-btn aria-label="Search">' + ico("Search") + '</button>' +
      '</div>';
  }

  function tableFoot(n) {
    return '<div class="cmp-foot">' +
        '<span class="fw-table__records">Showing 1 to ' + n + ' of ' + n + ' entries</span>' +
        '<div class="fw-table__show"><span>Show</span>' +
          '<span class="fw-select" data-pagesize tabindex="0" role="button">10' + ico("ChevronDown") + '</span>' +
          '<span>entries</span></div>' +
      '</div>';
  }

  function dataTable(cols, rows, opts) {
    opts = opts || {};
    var heads = cols.map(function (c) {
      return '<th' + (c.center ? ' class="tal-c-center"' : "") + '><span class="fw-th"><span class="fw-th-label">' + esc(c.label) + '</span>' +
        (c.sortable ? ico("Sort", "fw-sort") : "") + '</span></th>';
    }).join("");
    var body;
    if (opts.empty) {
      body = '<tr><td class="cmp-td-empty" colspan="' + cols.length + '">' + esc(opts.empty) + '</td></tr>';
    } else {
      body = rows.map(function (r) {
        return '<tr>' + r.map(function (cell, i) {
          var cls = opts.cellClass && opts.cellClass[i] ? ' class="' + opts.cellClass[i] + '"' : "";
          return '<td' + cls + '>' + cell + '</td>';
        }).join("") + '</tr>';
      }).join("");
    }
    return '<div class="cmp-tablewrap"><table class="fw-table cli-table cmp-table' +
        (opts.tableClass ? " " + opts.tableClass : "") + '">' +
        '<thead><tr>' + heads + '</tr></thead><tbody>' + body + '</tbody></table></div>';
  }

  // dropdown shell (Background Checks · Sector / Position selectors)
  function selectField(label, value) {
    return '<div class="tal-select-field">' +
        '<div class="tal-select-label">' + esc(label) + '</div>' +
        '<button class="tal-select" data-stub-select="' + esc(label) + '">' +
          '<span>' + esc(value) + '</span>' + ico("ChevronDown", "tal-select-chev") +
        '</button>' +
      '</div>';
  }

  // ---------- section bodies --------------------------------------------
  function detailsBody(d) {
    return fieldGrid([
      ["Email", esc(d.email)], ["SSN", esc(d.ssn)], ["City", esc(d.city)],
      ["Mobile", esc(d.mobile)], ["Status", esc(d.status)], ["State/Zip", esc(d.stateZip)],
      ["Birthday", esc(d.birthday)], ["Worker Status", esc(d.workerStatus)], ["Country", esc(d.country)],
      ["Gender", esc(d.gender)], ["Street", esc(d.street)], ["Instant Pay Compliant", esc(d.instantPay)],
      ["SignIn verification code", esc(d.signIn)],
    ], 3);
  }

  function careerBody() {
    var cols = [
      { label: "Position" }, { label: "Tier" },
      { label: "No. Shifts", center: true }, { label: "Avg. Rating", center: true },
    ];
    var rows = CAREER.map(function (r) {
      return [esc(r[0]), esc(r[1]), r[2], r[3]];
    });
    var sectorCols = [{ label: "Sector" }, { label: "Positions", center: true }];
    return '<div class="cmp-sub-title">Career Summary</div>' +
      dataTable(cols, rows, { tableClass: "tal-career", cellClass: { 0: "cmp-c-name", 2: "tal-c-center", 3: "tal-c-center" } }) +
      '<div class="cmp-sub-title tal-sub-gap">Sectors &amp; Positions</div>' +
      dataTable(sectorCols, [], { empty: "No Data", cellClass: { 1: "tal-c-center" } }) +
      '<button class="tal-add-link" data-stub="Add Sector &amp; Position Interest">' +
        ico("CirclePlus", "tal-add-link-ico") + '<span>Add Sector &amp; Position Interest</span></button>';
  }

  function leaveBody() {
    return '<div class="tal-leave">' +
        '<div class="tal-leave-block">' +
          '<div class="cmp-sub-title">Sick Leave Accrued</div>' +
          '<div class="cmp-f-k tal-leave-k">Sick Leave Total Hours Accrued</div>' +
          '<div class="tal-leave-v">0</div>' +
        '</div>' +
        '<div class="tal-leave-block">' +
          '<div class="cmp-sub-title">PTO Accrued</div>' +
          '<div class="cmp-f-k tal-leave-k">PTO Hours Accrued</div>' +
          '<div class="tal-leave-v">0</div>' +
        '</div>' +
      '</div>';
  }

  function paymentsBody(d) {
    return fieldGrid([
      ["Name on Account", esc(d.name)], ["Name on Card", esc(d.name)],
      ["Account Type", "checking"], ["Card #", "\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u20225556"],
      ["Account #", "000123456789"], ["Expiry", "11/29"],
      ["Routing #", "110000000"],
    ], 2);
  }

  // -------- Schedule (week grid) ----------------------------------------
  var DAYS = ["08 Mon", "09 Tue", "10 Wed", "11 Thu", "12 Fri", "13 Sat", "14 Sun"];
  var HOURS = 21; // 12 AM .. 8 PM visible
  var HROW = 34;  // px per hour row
  function hourLabel(h) {
    var ap = h < 12 ? "AM" : "PM"; var hh = (h % 12) || 12;
    return hh + ":00 " + ap;
  }
  function rangeLabel(s, e) {
    function f(h) { var ap = h < 12 ? "AM" : "PM"; var hh = (h % 12) || 12; return hh + ":00 " + ap; }
    return f(s) + " \u2014 " + f(e);
  }
  function scheduleBody() {
    var weekday = [{ s: 0, e: 5 }, { s: 5, e: 11 }, { s: 11, e: 17 }];
    var weekend = [{ s: 0, e: 5 }];
    var labels = "";
    for (var h = 0; h < HOURS; h++) {
      labels += '<div class="tal-cal-hour" style="height:' + HROW + 'px">' + hourLabel(h) + '</div>';
    }
    var dayCols = DAYS.map(function (d, i) {
      var events = (i <= 4 ? weekday : weekend);
      var blocks = events.map(function (ev) {
        var top = ev.s * HROW + 2, hgt = (ev.e - ev.s) * HROW - 4;
        return '<div class="tal-cal-event" style="top:' + top + 'px;height:' + hgt + 'px">' +
          rangeLabel(ev.s, ev.e) + '</div>';
      }).join("");
      return '<div class="tal-cal-col' + (i === 1 ? " is-today" : "") + '" style="height:' + (HOURS * HROW) + 'px">' +
        blocks + '</div>';
    }).join("");
    var heads = DAYS.map(function (d, i) {
      return '<div class="tal-cal-dayhead' + (i === 1 ? " is-today" : "") + '">' + esc(d) + '</div>';
    }).join("");
    return '<div class="tal-cal">' +
      '<div class="tal-cal-toolbar">' +
        '<div class="tal-cal-nav">' +
          '<button class="tal-cal-btn" data-stub="Back">Back</button>' +
          '<button class="tal-cal-btn" data-stub="Today">Today</button>' +
          '<button class="tal-cal-btn" data-stub="Next">Next</button>' +
        '</div>' +
        '<div class="tal-cal-range">June 08 - 14</div>' +
      '</div>' +
      '<div class="tal-cal-grid">' +
        '<div class="tal-cal-times"><div class="tal-cal-corner"></div>' + labels + '</div>' +
        '<div class="tal-cal-days">' +
          '<div class="tal-cal-heads">' + heads + '</div>' +
          '<div class="tal-cal-body">' + dayCols + '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function notificationsBody() {
    return fieldGrid([
      ["Availability Reminder", "Monday"], ["Positive Feedback", "On"],
      ["Availability in Calendar", "Off"], ["Payment Notifications", "On"],
      ["Gigs in Calendar", "On"], ["Motivational Quotes", "On"],
      ["Next Gig Reminder", "2 hours"],
    ], 2);
  }

  // -------- Checklists (workerCompliance flag) --------------------------
  // The "DFW Checklists" feature: each worker record gains a Checklists
  // section listing the onboarding / compliance checklists assigned to the
  // worker (legal entity, position, unit/sub-unit, status). Opening a
  // checklist drills into its task list — each task is one of three types:
  // a yes/no "Provide response", a "Document or credential expiry date",
  // or a predefined confirmation ("Right to work", "Background check"…).
  // Data is deterministic per worker so a record always looks the same.
  var CL_STATUS = {
    notstarted: { label: "Not started", cls: "notstarted" },
    inprogress: { label: "In progress", cls: "inprogress" },
    completed:  { label: "Completed",   cls: "completed" },
  };
  // Per-industry credential — the one role-specific check that varies by
  // org. Everything else (right to work, background check, code of conduct,
  // safety + orientation training) is universal onboarding. Keyed by org id
  // (data/industries.js) with a safe default so a newly added org renders.
  var CL_CREDENTIAL = {
    manufacturing: { confirmTitle: "Machine certification",    confirmPrompt: "Confirm that the worker is certified to operate the required plant machinery.", question: "Is this worker certified to operate the required machinery?" },
    hospitality:   { confirmTitle: "Food handler certificate", confirmPrompt: "Confirm that the worker holds a valid food handler certificate.", question: "Does this worker hold a valid food handler certificate?" },
    hotels:        { confirmTitle: "Food handler certificate", confirmPrompt: "Confirm that the worker holds a valid food handler certificate.", question: "Does this worker hold a valid food handler certificate?" },
    events:        { confirmTitle: "Event safety induction",   confirmPrompt: "Confirm that the worker has completed the event safety induction.", question: "Has this worker completed the event safety induction?" },
    retail:        { confirmTitle: "Loss prevention training", confirmPrompt: "Confirm that the worker has completed loss prevention training.", question: "Has this worker completed loss prevention training?" },
    logistics:     { confirmTitle: "Driving licence",          confirmPrompt: "Confirm that the worker holds a valid driving licence.", question: "Does this worker hold a valid driving licence?" },
    interpreting:  { confirmTitle: "Interpreter certification", confirmPrompt: "Confirm that the worker holds a valid interpreter certification.", question: "Does this worker hold a valid interpreter certification?" },
    healthcare:    { confirmTitle: "License & BLS certification", confirmPrompt: "Confirm that the worker holds a current clinical license and BLS certification.", question: "Does this worker hold a current clinical license and BLS certification?" },
    _default:      { confirmTitle: "Role certification",       confirmPrompt: "Confirm that the worker holds the certification required for this role.", question: "Does this worker hold the certification required for this role?" },
  };
  // Task templates for one checklist. confirm = acknowledgement; response =
  // yes/no question; date = a document / credential expiry date. The
  // credential-driven tasks (credConfirm / credResp) follow the active org.
  function clTaskDefs(cred) {
    return {
      rtw:         { type: "confirm",  title: "Right to work",        prompt: "Confirm that the worker has the right to work." },
      bgcheck:     { type: "confirm",  title: "Background check",     prompt: "Confirm that the worker's background check has been completed." },
      conduct:     { type: "confirm",  title: "Code of conduct",      prompt: "Confirm that the worker has reviewed and acknowledged the code of conduct." },
      safety:      { type: "confirm",  title: "Safety training",      prompt: "Confirm that the worker has reviewed and acknowledged the safety training." },
      orientation: { type: "confirm",  title: "Orientation training", prompt: "Confirm that the worker has reviewed and acknowledged the orientation training." },
      credConfirm: { type: "confirm",  title: cred.confirmTitle,      prompt: cred.confirmPrompt },
      credResp:    { type: "response", title: "Provide response",     prompt: cred.question, answer: "Yes" },
      induction:   { type: "response", title: "Provide response",     prompt: "Has the worker completed the on-site induction?", answer: "Yes" },
      expiry:      { type: "date",     title: "Document or credential expiry date", value: "12/31/2027" },
    };
  }
  // The active org's profile (companies / positions / units) — drives the
  // contextual Legal entity, Position and Unit/Sub-Unit columns.
  function clOrgProfile() {
    var id = V1.activeOrgId, list = V1.INDUSTRIES || [];
    return list.filter(function (p) { return p.id === id; })[0] || list[0] || null;
  }
  var CL_STATUS_ORDER = ["notstarted", "completed", "inprogress"];
  function clCompletedDate(h, i) {
    var mm = ((h + i * 3) % 12) + 1;
    var dd = ((h + i * 7) % 27) + 1;
    return ("0" + mm).slice(-2) + "/" + ("0" + dd).slice(-2) + "/2026";
  }
  function clBuildTasks(defs, status, h) {
    var n = defs.length;
    var doneCount = status === "completed" ? n : status === "inprogress" ? Math.max(1, Math.floor(n / 2)) : 0;
    return defs.map(function (def, i) {
      var done = i < doneCount;
      var t = { type: def.type, title: def.title, prompt: def.prompt || "", done: done };
      if (def.type === "response") t.answer = done ? def.answer : null;
      else if (def.type === "date") t.value = done ? def.value : null;
      else t.completed = done ? clCompletedDate(h, i) : null;
      return t;
    });
  }
  function workerChecklists(d) {
    var h = hash(d.name || "");
    var prof = clOrgProfile();
    var companies = (prof && prof.companies && prof.companies.length) ? prof.companies : ["Evri"];
    var positions = (prof && prof.positions && prof.positions.length) ? prof.positions : ["Warehouse Associate"];
    var units = (prof && prof.units && prof.units.length) ? prof.units : ["Warrington DC"];
    var cred = CL_CREDENTIAL[prof && prof.id] || CL_CREDENTIAL._default;
    var primaryCo = companies[h % companies.length];
    var secondaryCo = companies[(h + 3) % companies.length];
    var position = positions[h % positions.length];
    var unit = units[h % units.length];
    var t = clTaskDefs(cred);
    var defs = [
      { id: "onboarding",   name: "Onboarding",          entity: primaryCo,   tasks: [t.rtw, t.bgcheck, t.conduct, t.credResp, t.expiry] },
      { id: "healthsafety", name: "Health and safety",   entity: primaryCo,   tasks: [t.safety, t.orientation, t.induction] },
      { id: "compliance",   name: "Compliance training", entity: secondaryCo, tasks: [t.credConfirm, t.expiry, t.credResp] },
    ];
    var rot = h % 3;
    return defs.map(function (def, i) {
      var status = CL_STATUS_ORDER[(i + rot) % 3];
      return {
        id: def.id, name: def.name, legalEntity: def.entity,
        position: position, unit: unit, status: status,
        tasks: clBuildTasks(def.tasks, status, h + i),
      };
    });
  }
  function clStatusChip(key) {
    var s = CL_STATUS[key] || CL_STATUS.notstarted;
    return '<span class="tal-cl-status tal-cl-status--' + s.cls + '">' + esc(s.label) + '</span>';
  }
  function clHead(cols) {
    return cols.map(function (c) {
      return '<th' + (c.blank ? ' class="tal-cl-th-blank"' : "") + '><span class="fw-th"><span class="fw-th-label">' + esc(c.label || "") + '</span></span></th>';
    }).join("");
  }
  function checklistList(cls) {
    var heads = clHead([
      { label: "Checklist" }, { label: "Legal entity" }, { label: "Position" },
      { label: "Unit/Sub-Unit" }, { label: "Status" }, { blank: true },
    ]);
    var rows = cls.map(function (c) {
      return '<tr class="tal-cl-row" data-checklist="' + esc(c.id) + '" role="button" tabindex="0">' +
        '<td class="cmp-c-name tal-cl-name">' + esc(c.name) + '</td>' +
        '<td>' + esc(c.legalEntity) + '</td>' +
        '<td>' + esc(c.position) + '</td>' +
        '<td>' + esc(c.unit) + '</td>' +
        '<td>' + clStatusChip(c.status) + '</td>' +
        '<td class="tal-cl-go">' + ico("ChevronRight") + '</td>' +
      '</tr>';
    }).join("");
    return '<p class="cmp-sub-help">Onboarding and compliance checklists assigned to this worker before they\u2019re placed on shifts. Open a checklist to view its tasks and responses.</p>' +
      '<div class="cli-filters">' +
        '<button class="cli-pill" data-filter="Legal entity">Legal entity</button>' +
        '<button class="cli-pill" data-filter="Position">Position</button>' +
        '<button class="cli-pill" data-filter="Unit/Sub-Unit">Unit/Sub-Unit</button>' +
      '</div>' +
      '<div class="cmp-tablewrap"><table class="fw-table cli-table cmp-table tal-cl-table">' +
        '<thead><tr>' + heads + '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
      tableFoot(cls.length);
  }
  function clMeta(k, v) {
    return '<div class="tal-cl-meta-item"><span class="tal-cl-meta-k">' + esc(k) + '</span><span class="tal-cl-meta-v">' + esc(v) + '</span></div>';
  }
  function clTaskCard(t, n) {
    var sub;
    if (t.type === "response") {
      sub = t.prompt + " \u2022 " + (t.answer ? t.answer : "Awaiting response");
    } else if (t.type === "date") {
      sub = t.value ? t.value : "Awaiting response";
    } else {
      sub = t.prompt + (t.done ? " \u2022 Completed " + t.completed : " \u2022 Awaiting confirmation");
    }
    var chip = t.done
      ? '<span class="tal-cl-task-chip tal-cl-task-chip--done">' + ico("CircleCheck", "tal-cl-task-chip-ico") + 'Completed</span>'
      : '<span class="tal-cl-task-chip tal-cl-task-chip--await">Awaiting</span>';
    return '<div class="tal-cl-task' + (t.done ? " is-done" : "") + '">' +
      '<div class="tal-cl-task-main">' +
        '<div class="tal-cl-task-title">' + n + ". " + esc(t.title) + '</div>' +
        '<div class="tal-cl-task-sub">' + esc(sub) + '</div>' +
      '</div>' + chip +
    '</div>';
  }
  function checklistDetail(c) {
    var doneN = c.tasks.filter(function (t) { return t.done; }).length;
    return '<button class="tal-cl-back" data-cl-back="1">' + ico("ArrowLeft", "tal-cl-back-ico") + '<span>Back to checklists</span></button>' +
      '<div class="tal-cl-detail-head">' +
        '<div class="tal-cl-detail-titlewrap">' +
          '<h3 class="tal-cl-detail-title">' + esc(c.name) + '</h3>' + clStatusChip(c.status) +
        '</div>' +
        '<div class="tal-cl-detail-meta">' +
          clMeta("Legal Entity", c.legalEntity) +
          clMeta("Unit/Sub-Unit", c.unit) +
          clMeta("Position", c.position) +
        '</div>' +
      '</div>' +
      '<div class="tal-cl-tasks-head"><span><b>' + doneN + '</b> of ' + c.tasks.length + ' tasks complete</span></div>' +
      '<div class="tal-cl-tasks">' + c.tasks.map(function (t, i) { return clTaskCard(t, i + 1); }).join("") + '</div>';
  }
  function checklistsBody(d) {
    var cls = workerChecklists(d);
    var td = V1.state.talentDetail;
    var openId = td && td._clOpen;
    var open = openId ? cls.filter(function (c) { return c.id === openId; })[0] : null;
    return open ? checklistDetail(open) : checklistList(cls);
  }

  function backgroundChecksBody() {
    var placedCols = [
      { label: "Name" }, { label: "Status" }, { label: "Sector" }, { label: "Position" },
      { label: "State" }, { label: "Cost" }, { label: "Process Date" },
    ];
    var suggestCols = [
      { label: "Name" }, { label: "Status" }, { label: "Sector" }, { label: "Position" },
      { label: "State" }, { label: "Cost" }, { label: "Process Time" },
    ];
    return '<div class="cmp-sub-title">Placed Background Checks</div>' +
      '<p class="cmp-sub-help">Background checks are determined by a talents preference in sectors as well as their current position and tier level. Select sector and position to view background check for that role.</p>' +
      '<div class="tal-selects">' + selectField("Sector", "Any") + selectField("Position", "Any") + '</div>' +
      dataTable(placedCols, [], { empty: "No Data" }) +
      '<div class="cmp-sub-title tal-sub-gap">Suggested Background Check</div>' +
      '<p class="cmp-sub-help">Suggest background checks are for talent that can easily transition into other positions based off the talents previous accreditations as well as position and tier level.</p>' +
      '<div class="tal-selects">' + selectField("Sector", "Any") + selectField("Position", "Any") + '</div>' +
      dataTable(suggestCols, [], { empty: "No Data" });
  }

  function accreditationsBody() {
    var cols = [
      { label: "Name", sortable: true }, { label: "Status", sortable: true }, { label: "Sector" },
      { label: "Skill" }, { label: "State" }, { label: "Expiry date", sortable: true }, { label: "Attached Doc" },
      { label: "" },
    ];
    var rows = ACCREDS.map(function (a) {
      return [esc(a[0]), esc(a[1]), esc(a[2]), esc(a[3]), esc(a[4]), esc(a[5]), esc(a[6]),
        '<button class="tal-row-menu" data-stub="Accreditation actions" aria-label="Actions">' + ico("Ellipsis") + '</button>'];
    });
    return searchBox("Accreditations") +
      dataTable(cols, rows, { cellClass: { 0: "cmp-c-name", 7: "tal-c-act" } }) +
      tableFoot(ACCREDS.length);
  }

  function jobInvitesBody() {
    var cols = [
      { label: "Job" }, { label: "Position" }, { label: "Work Date" }, { label: "Shift Length" },
      { label: "Invite Time" }, { label: "Status - Reason" },
    ];
    var rows = INVITES.map(function (r) {
      var job = '<span class="tal-job-cell"><span class="tal-job-mono">SSA</span>' + esc(r[0]) + '</span>';
      return [job, esc(r[1]), esc(r[2]), esc(r[3]), esc(r[4]), esc(r[5])];
    });
    var pager =
      '<div class="agd-foot">' +
        '<span class="agd-foot-summary">Showing 1 to 10 of 9318 entries</span>' +
        '<div class="agd-pager">' +
          '<button class="agd-page agd-page--nav" data-stub="Previous page" aria-label="Previous page">' + ico("ChevronLeft") + '</button>' +
          '<button class="agd-page is-on" data-stub="Page 1">1</button>' +
          '<button class="agd-page" data-stub="Page 2">2</button>' +
          '<button class="agd-page" data-stub="Page 3">3</button>' +
          '<button class="agd-page" data-stub="Page 4">4</button>' +
          '<button class="agd-page" data-stub="Page 5">5</button>' +
          '<span class="fw-pg-dots">\u2026</span>' +
          '<button class="agd-page" data-stub="Page 932">932</button>' +
          '<button class="agd-page agd-page--nav" data-stub="Next page" aria-label="Next page">' + ico("ChevronRight") + '</button>' +
        '</div>' +
        '<div class="agd-foot-show"><span>Show</span>' +
          '<span class="fw-select" data-pagesize tabindex="0" role="button">10' + ico("ChevronDown") + '</span>' +
          '<span>entries</span></div>' +
      '</div>';
    return '<div class="cli-filters">' +
        '<button class="cli-pill" data-filter="Job Date">Job Date</button>' +
        '<button class="cli-pill" data-filter="Status">Status</button>' +
        '<button class="cli-pill" data-filter="Invite Time">Invite Time</button>' +
      '</div>' +
      dataTable(cols, rows, { cellClass: { 0: "cmp-c-name" } }) + pager;
  }

  function blockedBody() {
    var cols = [{ label: "Unit" }, { label: "Reason" }];
    var rows = BLOCKED.map(function (b) { return [esc(b[0]), esc(b[1])]; });
    return dataTable(cols, rows, { tableClass: "tal-blocked", cellClass: { 0: "cmp-c-name" } });
  }

  function warningsBody() {
    var cols = [
      { label: "Date of Penalty/Infraction" }, { label: "Penalty/Infraction" }, { label: "Action" },
      { label: "Job" }, { label: "Admin" }, { label: "Exception Received" }, { label: "Status" },
    ];
    return '<div class="tal-subtabs">' +
        '<button class="tal-subtab is-active" data-subtab="penalty">Penalty/Infractions</button>' +
        '<button class="tal-subtab" data-subtab="obsolete">Obsolete infractions</button>' +
      '</div>' +
      '<div class="cli-filters">' +
        '<button class="cli-pill" data-filter="Created On">Created On</button>' +
        '<button class="cli-pill" data-filter="Infraction Type">Infraction Type</button>' +
        '<button class="cli-pill" data-filter="Penalty Type">Penalty Type</button>' +
        '<button class="cli-pill" data-filter="Review Status">Review Status</button>' +
        '<button class="cli-pill" data-filter="Exception Reason">Exception Reason</button>' +
      '</div>' +
      dataTable(cols, [], { empty: "No Data" }) +
      '<div class="cmp-foot"><div class="fw-table__show"><span>Show</span>' +
        '<span class="fw-select" data-pagesize tabindex="0" role="button">10' + ico("ChevronDown") + '</span>' +
        '<span>entries</span></div></div>';
  }

  function referralsBody() {
    return fieldGrid([["Referred By", "N/A"]], 2) +
      '<div class="tal-empty-note">No Referrals to display</div>';
  }

  function commentsBody() {
    return '<div class="cmp-comments-list"><div class="cmp-comments-empty">No messages to display</div></div>' +
      '<div class="cmp-comment-label">Comment</div>' +
      '<textarea class="cmp-comment-area" placeholder="Type Something"></textarea>' +
      '<div class="cmp-comment-actions">' +
        '<button class="proto-btn proto-btn--primary cmp-comment-submit" disabled>Submit</button>' +
      '</div>';
  }

  function logsBody() {
    var cols = [
      { label: "Time", sortable: true }, { label: "Action" },
      { label: "User", sortable: true }, { label: "Meta", sortable: true },
    ];
    var rows = LOGS.map(function (l) {
      var time = '<span class="cmp-log-time">' + esc(l.time[0]) + '<br>' + esc(l.time[1]) + '</span>';
      var meta = '<ul class="cmp-meta-list">' + l.meta.map(function (m) {
        return '<li><b>' + esc(m[0]) + ':</b> ' + esc(m[1]) + '</li>';
      }).join("") + '</ul>';
      return [time, esc(l.action), esc(l.user), meta];
    });
    return searchBox("Logs") +
      '<div class="cli-filters"><button class="cli-pill" data-filter="Action">Action</button>' +
        '<button class="cli-pill" data-filter="User">User</button></div>' +
      dataTable(cols, rows, { tableClass: "cmp-logs", cellClass: { 0: "cmp-time-cell", 3: "cmp-meta-cell" } }) +
      tableFoot(LOGS.length);
  }

  // ---------- section list ----------------------------------------------
  // -------- Contractor Invoices (Contractors flag) ----------------------
  // A direct-contractor worker's worked shifts roll up into a single
  // consolidated invoice (one work record). Look the contractor up in the
  // generated org by name; render their consolidated summary + line items.
  function ctrMoney(n) { return Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function contractorFor(name) {
    var list = (V1.org().contractors) || [];
    for (var i = 0; i < list.length; i++) {
      if ((list[i].first + " " + list[i].last) === name) return list[i];
    }
    return null;
  }
  function ctrStat(v, l) {
    return '<div class="tal-ctr-stat"><span class="v">' + v + '</span><span class="l">' + esc(l) + '</span></div>';
  }
  function contractorInvoicesBody(c) {
    var done = !!c.consolidated;
    var summary = '<div class="tal-ctr-summary' + (done ? " is-consolidated" : "") + '">' +
        '<div class="tal-ctr-sum-main">' +
          '<span class="tal-ctr-sum-badge">' + (done ? "Consolidated invoice" : "Not yet consolidated") + '</span>' +
          (done
            ? '<div class="tal-ctr-sum-line"><span class="cmp-k">Invoice ID:</span> <b>' + esc(c.invoiceId) + '</b></div>' +
              '<div class="tal-ctr-sum-line"><span class="cmp-k">Period:</span> <b>' + esc(c.period) + '</b></div>' +
              '<div class="tal-ctr-sum-line"><span class="cmp-k">Status:</span> <b>' + esc(c.payStatus || "Pending") + '</b></div>'
            : '<p class="tal-ctr-sum-help">This contractor’s ' + c.items.length + ' worked shifts can be consolidated into a single invoice from Invoices → Invoice Line Items → Contractors.</p>') +
        '</div>' +
        '<div class="tal-ctr-sum-stats">' +
          ctrStat(String(c.items.length), "Shifts") +
          ctrStat(c.hours.toFixed(2), "Hours") +
          ctrStat("1", "Work Record") +
          ctrStat((V1.csym ? V1.csym() : "$") + ctrMoney(c.amount), "Amount") +
        '</div>' +
      '</div>';
    var cols = [
      { label: "Unit" }, { label: "Work Date" }, { label: "Clock In" }, { label: "Clock Out" },
      { label: "Hours", center: true }, { label: "Amount" },
    ];
    var rows = c.items.map(function (it) {
      return [esc(it.unit), esc(it.date), esc(it.clockIn), esc(it.clockOut), it.hours.toFixed(2), (V1.csym ? V1.csym() : "$") + ctrMoney(it.amount)];
    });
    return summary +
      '<div class="cmp-sub-title tal-sub-gap">Line Items</div>' +
      dataTable(cols, rows, { cellClass: { 0: "cmp-c-name", 4: "tal-c-center" } });
  }

  function sections(d) {
    var list = [
      { id: "details",  title: "Talent Details",               icon: "IdCard",   action: "details", body: detailsBody(d) },
      { id: "career",   title: "Career, Positions & Sectors",  icon: "Utensils",                    body: careerBody() },
      { id: "leave",    title: "Leave",                        icon: "Clock",                       body: leaveBody() },
      { id: "payments", title: "Payments",                     icon: "CreditCard",                  body: paymentsBody(d) },
      { id: "schedule", title: "Schedule",                     icon: "Calendar",                    body: scheduleBody() },
      { id: "notifs",   title: "Notifications",                icon: "Bell",                        body: notificationsBody() },
      { id: "bgchecks", title: "Background Checks",            icon: "Scroll",                      body: backgroundChecksBody() },
      { id: "accred",   title: "Accreditations",               icon: "Award",    action: "add-accred", body: accreditationsBody() },
      { id: "invites",  title: "Job Invites",                  icon: "EnvelopeOpenText",            body: jobInvitesBody() },
      { id: "blocked",  title: "Blocked",                      icon: "UserSlash",                   body: blockedBody() },
      { id: "warnings", title: "Warnings & Suspensions",       icon: "UserSlash",                   body: warningsBody() },
      { id: "referrals",title: "Referrals",                    icon: "PenNib",   action: "add-referral", body: referralsBody() },
      { id: "comments", title: "Comments",                     icon: "Comments",                    body: commentsBody() },
      { id: "logs",     title: "Logs",                         icon: "ListAlt",                     body: logsBody() },
    ];
    // Compliance Checklist for Worker flag: surface the worker's clearance
    // status right under Talent Details.
    if (V1.flagOn("workerCompliance")) {
      list.splice(1, 0, { id: "compliance", title: "Checklists", icon: "ListCheck", body: checklistsBody(d) });
    }
    // Contractors flag: surface this contractor's consolidated invoices
    // (and the line items that roll into them) right after Payments.
    if (V1.flagOn("contractors")) {
      var ctr = contractorFor(d.name);
      if (ctr) {
        var payIdx = list.map(function (s) { return s.id; }).indexOf("payments");
        list.splice(payIdx >= 0 ? payIdx + 1 : list.length, 0,
          { id: "ctrinv", title: "Contractor Invoices", icon: "FileInvoiceDollar", body: contractorInvoicesBody(ctr) });
      }
    }
    return list;
  }

  function actionHtml(action) {
    if (action === "details") {
      return '<button class="tal-act tal-act--ghost" data-stub="Change Status">' + ico("Ellipsis", "tal-act-ico") + '<span>Change Status</span></button>' +
        '<button class="cmp-edit" data-edit="1">' + ico("EditPencil", "cmp-edit-ico") + '<span>Edit</span></button>' +
        '<button class="tal-act tal-act--ghost" data-stub="Applicant Record">' + ico("IdCard", "tal-act-ico tal-act-ico--blue") + '<span>Applicant Record</span></button>';
    }
    if (action === "add-accred") {
      return '<button class="proto-btn proto-btn--primary cmp-add" data-add-accred="1">' +
        ico("CirclePlus") + '<span>Add Accreditation</span></button>';
    }
    if (action === "add-referral") {
      return '<button class="proto-btn proto-btn--primary cmp-add" data-add-referral="1">' +
        ico("CirclePlus") + '<span>Add Referral</span></button>';
    }
    return "";
  }

  function render() {
    var state = V1.state;
    var t = state.talentDetail || { first: "Jarod", last: "Kautzer", rating: 0, past: 0, active: 0, future: 0 };
    var acc = state.talentAcc || (state.talentAcc = {});
    // Compliance Checklist flag: open the new section the first time it's
    // shown so the feature is visible; the user can collapse it after.
    if (V1.flagOn("workerCompliance") && acc.compliance === undefined) acc.compliance = true;
    var name = (t.first + " " + t.last).trim();
    // Contractors flag: detect a direct-contractor worker, and open the
    // Contractor Invoices section the first time the record is shown.
    var isContractor = V1.flagOn("contractors") && !!contractorFor(name);
    if (isContractor && acc.ctrinv === undefined) acc.ctrinv = true;
    var h = hash(name);

    // origin list (Talent / Denied / Terminated) drives the crumb root,
    // the back action target and the record's status vocabulary.
    var origin = t.origin || state.view || "talent";
    var ROOT = { talent: "Talent", denied: "Denied", terminated: "Terminated" };
    var rootLabel = ROOT[origin] || "Talent";
    var badgeStatus = t.workerStatus || (origin === "denied" ? "Denied" : origin === "terminated" ? "Terminated" : "Active");
    var empId = t.empId || "N/A";
    var hiredLabel = origin === "terminated" ? "Termination Date" : "Hired Date";
    var hiredValue = origin === "terminated" ? (t.term || "N/A") : "12/16/2020 04:03\u2026";

    // derived hero data (deterministic per talent)
    var past = (t.past != null ? t.past : (t.jobs != null ? t.jobs : 0)) || 0;
    var active = t.active || 0, future = t.future || 0;
    var noshow = past > 0 ? Math.max(1, Math.round(past * (0.10 + (h % 9) / 100))) : 0;
    var worked = past;
    var cancelled = 0;
    var onTime = past > 0 ? 88 + (h % 9) : 0;
    var avgRating = past > 0 ? (0.6 + (h % 38) / 100) : 0; // 0..1 scale shown as decimal

    var d = {
      name: name,
      email: (t.first + "." + t.last).toLowerCase().replace(/[^a-z.]/g, "") + "@autotest.com",
      ssn: "630-0" + (h % 9) + "-" + (3000 + (h % 7000)),
      city: t.city || "Denver", stateZip: "CO / 80216", country: "USA",
      mobile: "+1 312-404-" + (1000 + (h % 9000)),
      status: t.status || (origin === "denied" ? "Denied" : origin === "terminated" ? "Terminated" : "Hired"),
      workerStatus: badgeStatus,
      birthday: "07/08/1987", gender: "Male",
      street: "4655 N Humboldt St", instantPay: "True",
      signIn: String(300000 + (h % 99999)),
    };

    var accHtml = sections(d).map(function (s) {
      return '<div class="proto-acc-item' + (acc[s.id] ? " is-open" : "") + '" data-acc="' + s.id + '">' +
        '<div class="proto-acc-head cmp-acc-head" data-acctoggle="' + s.id + '" role="button" tabindex="0">' +
          ico(s.icon, "lead") +
          '<span class="proto-acc-title">' + esc(s.title) + '</span>' +
          (s.action ? '<span class="cmp-acc-action tal-acc-action">' + actionHtml(s.action) + '</span>' : "") +
          '<span class="proto-acc-chev proto-ico" data-icon="ChevronDown"></span>' +
        '</div>' +
        '<div class="proto-acc-body">' + s.body + '</div>' +
      '</div>';
    }).join("");

    return V1.crumb([
      { label: rootLabel, act: "talent-back" },
      { label: name },
    ]) +
    // hero / record header
    '<div class="proto-card tal-hero">' +
      '<div class="tal-hero-avatar">' +
        '<span class="tal-hero-avatar-label">NO PHOTO</span>' +
        '<span class="tal-status-badge">Status: ' + esc(badgeStatus) + '</span>' +
      '</div>' +
      '<div class="tal-hero-id">' +
        '<h2 class="tal-hero-name">' + esc(name) + '</h2>' +
        '<div class="tal-hero-line"><span class="cmp-k">Employment ID:</span> <b>' + esc(empId) + '</b></div>' +
        '<div class="tal-hero-line"><span class="cmp-k">' + hiredLabel + ':</span> <b>' + esc(hiredValue) + '</b></div>' +
        (isContractor ? '<div class="tal-hero-line"><span class="cmp-k">Engagement:</span> <span class="wf-tag wf-tag--contractor">Contractor</span></div>' : "") +
      '</div>' +
      '<div class="tal-hero-gauges">' +
        gauge(onTime / 100, "var(--primary-0)", '<span class="tal-gauge-num">' + onTime + '%</span>', "Total On Time") +
        gauge(avgRating, "var(--primary-0)", '<span class="tal-gauge-num">' + avgRating.toFixed(2) + '</span>', "Avg. Rating") +
        gaugeMulti(worked, cancelled, noshow, '<span class="tal-gauge-num tal-gauge-num--sm">' + worked + "/" + cancelled + "/" + noshow + '</span>',
          "Worked vs Cancelled vs No Show") +
      '</div>' +
      '<div class="tal-hero-jobs">' +
        jobStat(past, "Past Jobs", "past") +
        jobStat(active, "Active Jobs", "active") +
        jobStat(future, "Future Jobs", "future") +
      '</div>' +
    '</div>' +
    '<div class="proto-acc cmp-acc tal-acc">' + accHtml + '</div>';
  }

  function wire(app) {
    var state = V1.state;

    // section toggles (open state persisted across re-renders)
    app.querySelectorAll("[data-acctoggle]").forEach(function (head) {
      head.addEventListener("click", function (e) {
        if (e.target.closest("[data-edit],[data-add-accred],[data-add-referral],[data-stub],[data-stub-select]")) return;
        var id = head.getAttribute("data-acctoggle");
        state.talentAcc[id] = !state.talentAcc[id];
        V1.render();
      });
      head.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          var id = head.getAttribute("data-acctoggle");
          state.talentAcc[id] = !state.talentAcc[id];
          V1.render();
        }
      });
    });

    // per-section Edit — inert chrome
    app.querySelectorAll("[data-edit]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        V1.toast("Editing Talent Details isn\u2019t part of this prototype");
      });
    });
    app.querySelectorAll("[data-add-accred]").forEach(function (b) {
      b.addEventListener("click", function (e) { e.stopPropagation(); V1.toast("Add Accreditation isn\u2019t part of this prototype"); });
    });
    app.querySelectorAll("[data-add-referral]").forEach(function (b) {
      b.addEventListener("click", function (e) { e.stopPropagation(); V1.toast("Add Referral isn\u2019t part of this prototype"); });
    });

    // generic stub buttons (calendar nav, Change Status, Applicant Record, sub-actions)
    app.querySelectorAll(".tal-acc [data-stub], .tal-acc [data-stub-select]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        var label = b.getAttribute("data-stub") || b.getAttribute("data-stub-select");
        V1.toast(label + " isn\u2019t part of this prototype");
      });
    });

    // filter chips + page-size — inert chrome
    app.querySelectorAll(".tal-acc [data-filter]").forEach(function (b) {
      b.addEventListener("click", function () { V1.toast(b.getAttribute("data-filter") + " filter isn\u2019t part of this prototype"); });
    });
    app.querySelectorAll(".tal-acc [data-pagesize]").forEach(function (b) {
      b.addEventListener("click", function () { V1.toast("Page size isn\u2019t part of this prototype"); });
    });

    // Checklists (workerCompliance) — open a checklist's task list, or go back.
    // The open checklist is stashed on the talentDetail record so it resets
    // to the list whenever a different worker is opened.
    app.querySelectorAll(".tal-acc [data-checklist]").forEach(function (row) {
      var open = function () {
        if (state.talentDetail) state.talentDetail._clOpen = row.getAttribute("data-checklist");
        V1.render();
      };
      row.addEventListener("click", open);
      row.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); }
      });
    });
    app.querySelectorAll(".tal-acc [data-cl-back]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        if (state.talentDetail) state.talentDetail._clOpen = null;
        V1.render();
      });
    });

    // Warnings sub-tabs — switch active in place
    app.querySelectorAll(".tal-acc [data-subtab]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        var bar = b.closest(".tal-subtabs");
        if (bar) bar.querySelectorAll(".tal-subtab").forEach(function (x) { x.classList.remove("is-active"); });
        b.classList.add("is-active");
        if (b.getAttribute("data-subtab") === "obsolete") V1.toast("Obsolete infractions isn\u2019t part of this prototype");
      });
    });

    // in-section search — filter that section's table rows in place
    app.querySelectorAll(".tal-acc .cli-search-input").forEach(function (input) {
      var run = function () {
        var body = input.closest(".proto-acc-body");
        if (!body) return;
        var q = input.value.trim().toLowerCase();
        body.querySelectorAll(".cmp-table tbody tr").forEach(function (tr) {
          if (tr.querySelector(".cmp-td-empty")) return;
          tr.style.display = (!q || tr.textContent.toLowerCase().indexOf(q) !== -1) ? "" : "none";
        });
      };
      input.addEventListener("input", run);
      var btn = input.parentNode.querySelector("[data-search-btn]");
      if (btn) btn.addEventListener("click", function () { input.focus(); run(); });
    });

    // Comments composer (mirrors company.js)
    var ta = app.querySelector(".cmp-comment-area");
    var submit = app.querySelector(".cmp-comment-submit");
    if (ta && submit) {
      var sync = function () { submit.disabled = !ta.value.trim(); };
      ta.addEventListener("input", sync); sync();
      submit.addEventListener("click", function () {
        var v = ta.value.trim(); if (!v) return;
        var list = app.querySelector(".cmp-comments-list");
        var emptyMsg = app.querySelector(".cmp-comments-empty");
        if (emptyMsg) emptyMsg.remove();
        var now = new Date();
        var hh = now.getHours(), mm = ("0" + now.getMinutes()).slice(-2);
        var ap = hh >= 12 ? "PM" : "AM"; hh = (hh % 12) || 12;
        var stamp = (now.getMonth() + 1) + "/" + now.getDate() + "/" + now.getFullYear() + " " + hh + ":" + mm + " " + ap;
        var row = document.createElement("div");
        row.className = "cmp-comment";
        row.innerHTML = '<span class="cmp-comment-avatar">EB</span>' +
          '<div class="cmp-comment-body"><div class="cmp-comment-top">' +
            '<span class="cmp-comment-author">Elijah Bilokur</span>' +
            '<span class="cmp-comment-time">' + esc(stamp) + '</span></div>' +
            '<p class="cmp-comment-text"></p></div>';
        row.querySelector(".cmp-comment-text").textContent = v;
        if (list) list.appendChild(row);
        ta.value = ""; sync();
        V1.toast("Comment posted");
      });
    }
  }

  V1.pages.talentDetail = { id: "talentDetail", render: render, wire: wire };
})(window.V1);
