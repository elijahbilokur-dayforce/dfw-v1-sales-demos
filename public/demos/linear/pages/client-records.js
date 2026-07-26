// =====================================================================
//  FLEX WORK V1 · pages/client-records  (IA version: V1)
//  ---------------------------------------------------------------------
//  Clients → Divisions / Units / Sub-Units → record detail. Reached by
//  clicking a row in the corresponding list (pages/clients.js). Renders
//  the same V1 client-record hero + collapsible-section vocabulary the
//  Company Details page uses (.cmp-hero / .proto-acc / .cmp-* from
//  styles-company.css), in each record's production state:
//
//    Division Details — NO-PHOTO hero, parent-company link, Gross /
//      Divisions / Units stat trio + Past/Active/Future job clipboards;
//      sections: Division Details · Units · Internal Managers ·
//      Accreditations · Comments · Logs.
//    Unit / Sub-Unit Details — photo hero, Gross / Fulfillment / Rating
//      stat trio; sections: Unit Details · Unit Specific Price List ·
//      My Team · Agencies · Internal Managers · Managers · Accreditations
//      · Referral · Blocked Talent · Payment Details · Comments · Logs,
//      plus a Remove link. Sub-Unit is identical to Unit (only the crumb
//      + section titles say "Sub-Unit").
//
//  Registers window.V1.pages.division and window.V1.pages.unit (the unit
//  module renders both Unit and Sub-Unit). Loaded AFTER core.js +
//  pages/clients.js + pages/company.js.
// =====================================================================
(function (V1) {
  "use strict";
  var ico = V1.ico, esc = V1.escapeHtml;
  var ORG = V1.org();
  var ORG_CITY = ORG.cities[0].split(",")[0].trim();
  var ORG_STATE = (ORG.cities[0].split(",")[1] || "US").trim();
  var ORG_DISTRICT = (ORG.districts && ORG.districts[0]) || "Metro";
  function orgEmail(name) { return String(name).toLowerCase().replace(/[^a-z]+/g, ".").replace(/^\.|\.$/g, "") + "@example.com"; }

  // ---- Deterministic uuid-ish GUID from a record name (stable per row) -
  function hashStr(s) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  function guidFor(seed) {
    var h = hashStr(seed), hex = "";
    for (var i = 0; i < 16; i++) {
      h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
      hex += ("0" + (h & 0xff).toString(16)).slice(-2);
    }
    return hex.slice(0, 8) + "-" + hex.slice(8, 12) + "-4" + hex.slice(13, 16) +
      "-a" + hex.slice(17, 20) + "-" + hex.slice(20, 32);
  }
  function guidShort(g) { return g.slice(0, 16) + "…"; }

  function moneyVal(s) {
    var n = parseFloat(String(s).replace(/[^0-9.\-]/g, ""));
    return isNaN(n) ? 0 : n;
  }
  function ratingVal(s) {
    var n = parseFloat(String(s).replace(/[^0-9.]/g, ""));
    return isNaN(n) ? 0 : n;
  }
  // Believable fulfillment rate derived from rating (40–98%); records
  // without a rating fall back to a mid value.
  function fulfillmentFor(rating) {
    var r = ratingVal(rating);
    if (!r) return "62%";
    return Math.max(40, Math.min(98, Math.round((r / 5) * 100))) + "%";
  }

  // Colored clipboard counter (Past / Active / Future Jobs).
  function jobStat(count, label, tone) {
    return '<div class="cmp-job cmp-job--' + tone + '">' +
        '<span class="cmp-job-badge">' +
          ico("Clipboard", "cmp-job-ico") +
          '<span class="cmp-job-count">' + esc(String(count)) + '</span>' +
        '</span>' +
        '<button class="cmp-job-label" data-rec-act="jobs" data-rec-label="' + esc(label) + '">' + esc(label) + '</button>' +
      '</div>';
  }

  // =====================================================================
  //  Shared section-content builders (reuse the company .cmp-* styling)
  // =====================================================================
  function fieldGrid(pairs, cols) {
    return '<div class="cmp-fields' + (cols === 2 ? " cmp-fields--2" : "") + '">' +
      pairs.map(function (p) {
        return '<div class="cmp-field"><div class="cmp-f-k">' + esc(p[0]) + '</div>' +
          '<div class="cmp-f-v">' + esc(p[1]) + '</div></div>';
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
      return '<th><span class="fw-th"><span class="fw-th-label">' + esc(c.label) + '</span>' +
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

  function accreditationsBody(scope) {
    var cols = [
      { label: "Accreditation", sortable: true }, { label: "No. Divisions Applicable" },
      { label: "No. Unit Applicable" }, { label: "No. Sub-Unit Applicable" },
    ];
    return '<div class="cmp-sub-title">' + esc(scope) + ' Specific Accreditations</div>' +
      '<p class="cmp-sub-help">Accreditations required to work within this ' + scope.toLowerCase() + '.</p>' +
      searchBox("Accreditations") +
      dataTable(cols, [], { empty: "No Data" });
  }

  function commentsBody() {
    return '<div class="cmp-comments-list"><div class="cmp-comments-empty">No messages to display</div></div>' +
      '<div class="cmp-comment-label">Comment</div>' +
      '<textarea class="cmp-comment-area" placeholder="Type Something"></textarea>' +
      '<div class="cmp-comment-actions">' +
        '<button class="proto-btn proto-btn--primary cmp-comment-submit" disabled>Submit</button>' +
      '</div>';
  }

  function logsBody(logs) {
    var cols = [
      { label: "Time", sortable: true }, { label: "Action" },
      { label: "User", sortable: true }, { label: "Meta", sortable: true },
    ];
    var rows = logs.map(function (l) {
      var time = '<span class="cmp-log-time">' + esc(l.time[0]) + '<br>' + esc(l.time[1]) + '</span>';
      var meta = '<ul class="cmp-meta-list">' + l.meta.map(function (m) {
        return '<li><b>' + esc(m[0]) + ':</b> ' + esc(m[1]) + '</li>';
      }).join("") + '</ul>';
      return [time, esc(l.action), esc(l.user), meta];
    });
    return searchBox("Logs") +
      '<div class="cli-filters"><button class="cli-pill" data-filter="Action">Action</button>' +
        '<button class="cli-pill" data-filter="User">User</button></div>' +
      dataTable(cols, rows, {
        tableClass: "cmp-logs",
        cellClass: { 0: "cmp-time-cell", 3: "cmp-meta-cell" },
      }) + tableFoot(logs.length);
  }

  // ---- Section header action buttons (all inert chrome → toast) --------
  // descriptor: { kind: "green"|"pill", icon, label }
  function actionsHtml(actions) {
    return actions.map(function (a) {
      if (a.kind === "pill") {
        return '<button class="proto-btn proto-btn--primary cmp-add" data-rec-act="action" data-rec-label="' + esc(a.label) + '">' +
          ico(a.icon || "CirclePlus") + '<span>' + esc(a.label) + '</span></button>';
      }
      return '<button class="cmp-edit" data-rec-act="action" data-rec-label="' + esc(a.label) + '">' +
        ico(a.icon || "EditPencil", "cmp-edit-ico") + '<span>' + esc(a.label) + '</span></button>';
    }).join("");
  }

  // =====================================================================
  //  Generic record renderer — hero + collapsible sections + optional
  //  Remove link. Shared by the Division and Unit/Sub-Unit pages.
  // =====================================================================
  function renderRecord(o) {
    var acc = V1.state.recordAcc || (V1.state.recordAcc = {});

    var avatar = o.photo
      ? '<div class="cmp-hero-avatar cmp-hero-avatar--photo" aria-label="Record photo"></div>'
      : '<div class="cmp-hero-avatar">NO PHOTO</div>';

    var statsHtml = o.stats.map(function (s) {
      return '<div class="cmp-stat"><span class="v">' + esc(s.v) +
        (s.star ? '<i class="proto-fa cmp-star" aria-hidden="true">' + V1.FA.Star + '</i>' : "") +
        '</span><span class="l">' + esc(s.l) + '</span></div>';
    }).join("");

    var accHtml = o.sections.map(function (s) {
      return '<div class="proto-acc-item' + (acc[s.id] ? " is-open" : "") + '" data-acc="' + s.id + '">' +
        '<div class="proto-acc-head cmp-acc-head" data-acctoggle="' + s.id + '" role="button" tabindex="0">' +
          ico(s.icon, "lead") +
          '<span class="proto-acc-title">' + esc(s.title) + '</span>' +
          (s.actions && s.actions.length ? '<span class="cmp-acc-action">' + actionsHtml(s.actions) + '</span>' : "") +
          '<span class="proto-acc-chev proto-ico" data-icon="ChevronDown"></span>' +
        '</div>' +
        '<div class="proto-acc-body">' + s.body + '</div>' +
      '</div>';
    }).join("");

    var parentHtml = o.parent
      ? '<button class="cmp-hero-parent" data-rec-act="parent" data-rec-label="' + esc(o.parent) + '">' +
          esc(o.parent) + ico("ChevronRight") + '</button>'
      : "";

    return V1.crumb(o.crumb) +
      '<div class="proto-card cmp-hero">' +
        avatar +
        '<div class="cmp-hero-id">' +
          parentHtml +
          '<h2 class="cmp-hero-name">' + esc(o.name) + '</h2>' +
          '<div class="cmp-hero-line"><span class="cmp-k">GUID:</span> <span class="mono" title="' + esc(o.guid) + '">' + esc(guidShort(o.guid)) + '</span>' +
            '<button class="proto-copy" data-rec-copy aria-label="Copy GUID">' + ico("Copy") + '</button></div>' +
          '<div class="cmp-hero-line"><span class="cmp-k">Activation Date:</span> <b>' + esc(o.activation || "—") + '</b></div>' +
        '</div>' +
        '<div class="cmp-hero-stats">' + statsHtml + '</div>' +
        '<div class="cmp-hero-jobs">' +
          jobStat(o.jobs.past, "Past Jobs", "past") +
          jobStat(o.jobs.active, "Active Jobs", "active") +
          jobStat(o.jobs.future, "Future Jobs", "future") +
        '</div>' +
      '</div>' +
      '<div class="proto-acc cmp-acc">' + accHtml + '</div>' +
      (o.remove ? '<button class="proto-linkbtn cmp-remove" data-rec-act="remove" data-rec-label="Remove">Remove</button>' : "");
  }

  // =====================================================================
  //  DIVISION DETAIL
  // =====================================================================
  function divisionUnitsTable(d) {
    var cols = [
      { label: "Unit", sortable: true }, { label: "Sub-Units", sortable: true }, { label: "Rating" },
      { label: "Past" }, { label: "Active" }, { label: "Future" }, { label: "Gross bookings" },
      { label: "Joined", sortable: true }, { label: "ID" },
    ];
    // Sample units that roll up to this division (count = hero "Units").
    var CSY = (V1.csym && V1.csym()) || "$";
    var SAMPLE = [
      [ORG.clients.subunits.rows[0][1], "3", "4.6", "62",  "0", "0", CSY + "14,820.40", "08/02/2025"],
      [ORG.clients.subunits.rows[1][1], "1", "4.4", "48",  "0", "0", CSY + "9,640.10",  "08/05/2025"],
      [ORG.clients.subunits.rows[2][1], "2", "4.8", "55",  "0", "0", CSY + "11,230.00", "08/09/2025"],
      [ORG.clients.subunits.rows[3][1], "0", "—", "31", "0", "0", CSY + "6,410.50",  "08/14/2025"],
      [ORG.clients.subunits.rows[4][1], "1", "4.2", "39",  "0", "0", CSY + "8,810.00",  "08/20/2025"],
      [ORG.clients.subunits.rows[5][1], "0", "—", "27", "0", "0", CSY + "5,205.30",  "08/27/2025"],
    ];
    var n = Math.max(0, Math.min(SAMPLE.length, parseInt(d.units, 10) || 0));
    if (!n) return dataTable(cols, [], { empty: "No Data" }) + tableFoot(0);
    var rows = SAMPLE.slice(0, n).map(function (u, i) {
      return [esc(u[0]), u[1], esc(u[2]), u[3], u[4], u[5], esc(u[6]), esc(u[7]),
        '<span class="mono">' + esc(guidShort(guidFor(u[0] + i))) + '</span>'];
    });
    return searchBox("Units") + dataTable(cols, rows, { cellClass: { 0: "cmp-c-name" } }) + tableFoot(n);
  }

  var DIVISION_LOGS = [
    { time: ["08/01/2025", "11:26 AM"], action: "Add Accreditation Requirement", user: ORG.staff[1],
      meta: [["ID", "8c4d1a02-77ef-4b91-9a23-1ee8b3a45d20"], ["Accreditation", "Compliance"], ["Scope", "division"]] },
    { time: ["07/30/2025", "02:14 PM"], action: "Division Activated", user: ORG.staff[0],
      meta: [["Status", "active"], ["Market", ORG_CITY]] },
    { time: ["07/29/2025", "09:02 AM"], action: "Division Created", user: ORG.staff[2],
      meta: [["Source", "Sales"], ["Parent", ORG.clients.companies.rows[0][1]]] },
  ];

  function divisionRender() {
    var d = V1.state.clientDetail;
    var details = [
      ["Status", "Active"], ["Backups", "Enabled"], ["State/Zip", ORG_STATE + " / " + (10000 + (ORG_CITY.length * 1371) % 89999)],
      ["Sector", ORG.sectors[0]], ["District", ORG_DISTRICT], ["Country", "USA"],
      ["Cost Center", ORG.initials + "-DIV-04"], ["Street", "600 Commerce Ave"], ["City", ORG_CITY],
    ];
    var managers = [
      ["Account Manager", ORG.staff[0]], ["Activation Rep", ORG.staff[1]], ["Sales Rep", ORG.staff[2]],
    ];
    return renderRecord({
      crumb: [{ label: "Divisions", act: "rec-back" }, { label: d.name }],
      photo: false,
      parent: d.parent,
      name: d.name,
      guid: d.guid,
      activation: d.activation,
      stats: [
        { v: d.gross, l: "Gross Bookings" },
        { v: "0", l: "Divisions" },
        { v: d.units, l: "Units" },
      ],
      jobs: { past: d.past, active: d.active, future: d.future },
      sections: [
        { id: "details",  title: "Division Details", icon: "Briefcase",
          actions: [{ kind: "green", icon: "EditPencil", label: "Edit" }], body: fieldGrid(details, 3) },
        { id: "units",    title: "Units",            icon: "Utensils", body: divisionUnitsTable(d) },
        { id: "managers", title: "Internal Managers", icon: "PenNib", body: fieldGrid(managers, 3) },
        { id: "accred",   title: "Accreditations",   icon: "Award",
          actions: [{ kind: "pill", icon: "CirclePlus", label: "Add Accreditation" }], body: accreditationsBody("Division") },
        { id: "comments", title: "Comments",         icon: "Comments", body: commentsBody() },
        { id: "logs",     title: "Logs",             icon: "ListAlt", body: logsBody(DIVISION_LOGS) },
      ],
    });
  }

  // =====================================================================
  //  UNIT / SUB-UNIT DETAIL  (Sub-Unit is identical, label only differs)
  // =====================================================================
  function priceListBody() {
    var cols = [
      { label: "Position", sortable: true }, { label: "Pay Rate" }, { label: "Bill Rate" },
      { label: "OT Rate" }, { label: "Effective" },
    ];
    var P = ORG.positions, lo = ORG.rate.lo, span = ORG.rate.hi - ORG.rate.lo;
    var CSY = (V1.csym && V1.csym()) || "$";
    var rows = P.slice(0, 5).map(function (pos, i) {
      var pay = Math.round((lo + span * (0.3 + i * 0.15)) * 100) / 100;
      return [pos, CSY + pay.toFixed(2), CSY + (Math.round(pay * 1.7 * 100) / 100).toFixed(2),
        CSY + (Math.round(pay * 1.5 * 100) / 100).toFixed(2), i < 3 ? "07/01/2025" : "07/15/2025"];
    }).map(function (r) {
      return [esc(r[0]), esc(r[1]), esc(r[2]), esc(r[3]), esc(r[4])];
    });
    return dataTable(cols, rows, { cellClass: { 0: "cmp-c-name" } }) + tableFoot(rows.length);
  }

  function myTeamBody() {
    var cols = [
      { label: "Talent", sortable: true }, { label: "Position" }, { label: "Rating" }, { label: "Last Worked" },
    ];
    var T = ORG.talent, lw = ["06/02/2026", "06/05/2026", "06/04/2026", "05/29/2026"], rt = ["4.8", "4.6", "4.9", "4.7"];
    var rows = T.slice(0, 4).map(function (t, i) {
      return [t.first + " " + t.last, t.position || ORG.positions[i % ORG.positions.length], rt[i], lw[i]];
    }).map(function (r) {
      return ['<span class="cmp-c-name">' + esc(r[0]) + '</span>', esc(r[1]), esc(r[2]), esc(r[3])];
    });
    return searchBox("Team") + dataTable(cols, rows) + tableFoot(rows.length);
  }

  function unitAgenciesBody() {
    var cols = [
      { label: "Agency", sortable: true }, { label: "Tier" }, { label: "Fill Rate" }, { label: "Status" },
    ];
    var A = ORG.agencies.active;
    var rows = [
      [A[0].name,        "Preferred", "91%", "Active"],
      [A[3 % A.length].name, "Standard",  "78%", "Active"],
    ].map(function (r) {
      return [esc(r[0]), esc(r[1]), esc(r[2]), esc(r[3])];
    });
    return dataTable(cols, rows, { cellClass: { 0: "cmp-c-name" } }) + tableFoot(rows.length);
  }

  function managersBody() {
    var cols = [
      { label: "Name", sortable: true }, { label: "Title" }, { label: "Email" }, { label: "Phone" },
    ];
    var rows = [
      [ORG.staff[0], "General Manager", orgEmail(ORG.staff[0]), "(555) 555-0142"],
      [ORG.staff[1], "Operations Lead", orgEmail(ORG.staff[1]), "(555) 555-0188"],
    ].map(function (r) {
      return [esc(r[0]), esc(r[1]), esc(r[2]), esc(r[3])];
    });
    return dataTable(cols, rows, { cellClass: { 0: "cmp-c-name" } }) + tableFoot(rows.length);
  }

  function referralBody() {
    return fieldGrid([
      ["Referral Code", ORG.initials + "-2023"], ["Referred By", ORG.staff[0]], ["Referral Date", "11/28/2023"],
    ], 3);
  }

  function paymentBody() {
    return fieldGrid([
      ["Payment Method", "Invoice"], ["Billing Contact", ORG.staff[0]], ["Terms", "Net 30"],
      ["Billing Email", "ap@example.com"], ["PO Required", "Yes"], ["Currency", "USD"],
    ], 3);
  }

  var UNIT_LOGS = [
    { time: ["06/04/2026", "03:41 PM"], action: "Add Custom Pricing", user: ORG.staff[0],
      meta: [["Position", ORG.positions[0]], ["Pay", "26.00"], ["Bill", "44.20"], ["Effective", "07/15/2025"]] },
    { time: ["11/28/2023", "10:12 AM"], action: "Unit Activated", user: ORG.staff[1],
      meta: [["Status", "active"], ["Market", ORG_CITY]] },
    { time: ["11/27/2023", "04:55 PM"], action: "Unit Created", user: ORG.staff[2],
      meta: [["Source", "Sales"]] },
  ];

  function unitRender() {
    var u = V1.state.clientDetail;
    var isSub = u.kind === "subunit";
    var noun = isSub ? "Sub-Unit" : "Unit";
    var details = [
      ["Status", "Active"], ["Sector", ORG.sectors[0]], ["District", ORG_DISTRICT],
      ["Account Size", u.size || "Mid-Market"], ["Country", "USA"], ["Break", "30"],
      ["Street", "600 Commerce Ave"], ["City", ORG_CITY],
    ];
    // Budgeting & Compliance flag: attribute unit spend to a cost center.
    if (V1.flagOn("budgetingCompliance")) {
      details.splice(4, 0, ["Cost Center", ORG.initials + "-U-118"]);
    }
    var managers = [
      ["Account Manager", u.manager || ORG.staff[0]], ["Activation Rep", ORG.staff[1]], ["Sales Rep", ORG.staff[2]],
    ];
    return renderRecord({
      crumb: [{ label: isSub ? "Sub-Units" : "Units", act: "rec-back" }, { label: u.name }],
      photo: false,
      parent: u.parent,
      name: u.name,
      guid: u.guid,
      activation: u.activation,
      stats: [
        { v: u.gross, l: "Gross Bookings" },
        { v: fulfillmentFor(u.rating), l: "Fulfillment Rate" },
        { v: (u.rating && u.rating !== "—") ? u.rating : "—", l: "Rating", star: !!(u.rating && u.rating !== "—") },
      ],
      jobs: { past: u.past, active: u.active, future: u.future },
      sections: [
        { id: "details", title: noun + " Details", icon: "Briefcase",
          actions: [{ kind: "green", icon: "EditPencil", label: "Edit" }], body: fieldGrid(details, 3) },
        { id: "pricing", title: noun + " Specific Price List", icon: "Coins",
          actions: [
            { kind: "green", icon: "CirclePlus", label: "Add Custom Pricing" },
            { kind: "green", icon: "FileDownload", label: "Export CSV" },
          ], body: priceListBody() },
        { id: "team", title: "My Team", icon: "UserGroup",
          actions: [{ kind: "pill", icon: "CirclePlus", label: "Add Talent" }], body: myTeamBody() },
        { id: "agencies", title: "Agencies", icon: "StreetView",
          actions: [{ kind: "green", icon: "EditPencil", label: "Edit" }], body: unitAgenciesBody() },
        { id: "imanagers", title: "Internal Managers", icon: "PenNib", body: fieldGrid(managers, 3) },
        { id: "managers", title: "Managers", icon: "ListAlt",
          actions: [{ kind: "pill", icon: "CirclePlus", label: "Add Manager" }], body: managersBody() },
        { id: "accred", title: "Accreditations", icon: "Award",
          actions: [{ kind: "pill", icon: "CirclePlus", label: "Add Accreditation" }], body: accreditationsBody(noun) },
        { id: "referral", title: "Referral", icon: "PenNib", body: referralBody() },
        { id: "blocked", title: "Blocked Talent", icon: "UserSlash",
          body: dataTable([{ label: "Talent", sortable: true }, { label: "Blocked On" }, { label: "Blocked By" }], [], { empty: "No Data" }) },
        { id: "payment", title: "Payment Details", icon: "CreditCard",
          actions: [{ kind: "green", icon: "EditPencil", label: "Edit Payment Details" }], body: paymentBody() },
        { id: "comments", title: "Comments", icon: "Comments", body: commentsBody() },
        { id: "logs", title: "Logs", icon: "ListAlt", body: logsBody(UNIT_LOGS) },
      ],
      remove: true,
    });
  }

  // =====================================================================
  //  Shared wiring — section toggles, inert chrome, in-section search,
  //  copy-GUID, comments composer. Mirrors pages/company.js.
  // =====================================================================
  function wire(app) {
    var state = V1.state;

    // section toggles (persist open state across re-renders)
    app.querySelectorAll("[data-acctoggle]").forEach(function (head) {
      function toggle() {
        var id = head.getAttribute("data-acctoggle");
        state.recordAcc[id] = !state.recordAcc[id];
        V1.render();
      }
      head.addEventListener("click", function (e) {
        if (e.target.closest("[data-rec-act]")) return; // header controls don't toggle
        toggle();
      });
      head.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); }
      });
    });

    // header action buttons (Edit / Export CSV / Add … / parent / Remove / jobs) — inert
    app.querySelectorAll("[data-rec-act]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        var act = b.getAttribute("data-rec-act");
        var label = b.getAttribute("data-rec-label") || "";
        if (act === "parent") { V1.toast(label + " detail isn’t part of this prototype"); return; }
        if (act === "remove") { V1.toast("Remove isn’t part of this prototype"); return; }
        if (act === "jobs") { V1.toast("Jobs list isn’t part of this prototype"); return; }
        V1.toast(label + " isn’t part of this prototype");
      });
    });

    // copy GUID — uses the active record's full GUID
    app.querySelectorAll("[data-rec-copy]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        try { navigator.clipboard.writeText((state.clientDetail || {}).guid || ""); } catch (er) {}
        V1.toast("GUID copied");
      });
    });

    // filter chips + page-size — inert
    app.querySelectorAll(".cmp-acc [data-filter]").forEach(function (b) {
      b.addEventListener("click", function () {
        V1.toast(b.getAttribute("data-filter") + " filter isn’t part of this prototype");
      });
    });
    app.querySelectorAll(".cmp-acc [data-pagesize]").forEach(function (b) {
      b.addEventListener("click", function () { V1.toast("Page size isn’t part of this prototype"); });
    });

    // in-section search — filter that section's table rows in place
    app.querySelectorAll(".cmp-acc .cli-search-input").forEach(function (input) {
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

    // Comments composer — Submit enables with text and posts to the thread
    var ta = app.querySelector(".cmp-comment-area");
    var submit = app.querySelector(".cmp-comment-submit");
    if (ta && submit) {
      var sync = function () { submit.disabled = !ta.value.trim(); };
      ta.addEventListener("input", sync);
      sync();
      submit.addEventListener("click", function () {
        var v = ta.value.trim();
        if (!v) return;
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
        ta.value = "";
        sync();
        V1.toast("Comment posted");
      });
    }
  }

  V1.pages.division = { id: "division", render: divisionRender, wire: wire };
  V1.pages.unit = { id: "unit", render: unitRender, wire: wire };

  // Helper shared with pages/clients.js to build a record from a clicked
  // list row's data attributes.
  V1.openRecord = function (data) {
    data.guid = guidFor((data.kind || "") + "|" + (data.name || ""));
    V1.state.clientDetail = data;
    V1.state.companyDetail = null;
    V1.state.recordAcc = {};
    V1.render();
  };
})(window.V1);
