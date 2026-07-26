// =====================================================================
//  FLEX WORK V1 · pages/company  (IA version: V1)
//  ---------------------------------------------------------------------
//  Clients → Companies → company record detail. Reached by clicking a
//  row in the Companies table (pages/clients.js). Renders the V1 client
//  record hero (NO-PHOTO avatar, name, copyable GUID, activation date,
//  Gross Bookings / Divisions / Units stat trio and the colored Past /
//  Active / Future Jobs clipboard counters) followed by the collapsible
//  record sections, each in its production state:
//    Company Details (field grid) · Contract Specific Agreements (empty
//    + Create Rules) · Talent Conversion Rules (field grid) · Divisions
//    (table) · Units (searchable table) · Internal Managers (field grid)
//    · Accreditations (sub-header + search + table) · Comments (thread +
//    composer) · Logs (search + filter chips + table).
//
//  Reuses the agency-detail accordion + hero vocabulary (.proto-acc /
//  .proto-hero) from styles-agencies.css, the Flex Work V1 Design System
//  Table/Section vocabulary (.fw-table / .cli-table / .fw-table__footer)
//  from styles-clients.css, plus company-specific styling in
//  styles-company.css. Registers window.V1.pages.company.
//  Loaded AFTER core.js + pages/clients.js.
// =====================================================================
(function (V1) {
  "use strict";
  var ico = V1.ico, esc = V1.escapeHtml;

  // Sample GUID for the record (display only, matches the reference).
  var GUID_FULL = "532c5c28-2c18-46e1-bb20-9c3f8a1b2c3d";
  var GUID_SHORT = "532c5c28-2c18-46…";

  function moneyVal(s) {
    var n = parseFloat(String(s).replace(/[^0-9.\-]/g, ""));
    return isNaN(n) ? 0 : n;
  }
  // Derive a believable past-jobs count from gross bookings (~£57k/job —
  // the SSA reference, $20,708,358.84 → 363, lands exactly here).
  function pastJobsFor(gross) {
    var n = moneyVal(gross);
    return n > 0 ? Math.round(n / 57000) : 0;
  }

  // Colored clipboard counter (Past / Active / Future Jobs).
  function jobStat(count, label, tone) {
    return '<div class="cmp-job cmp-job--' + tone + '">' +
        '<span class="cmp-job-badge">' +
          ico("Clipboard", "cmp-job-ico") +
          '<span class="cmp-job-count">' + esc(String(count)) + '</span>' +
        '</span>' +
        '<button class="cmp-job-label" data-act="company-jobs">' + esc(label) + '</button>' +
      '</div>';
  }

  // ---------- Record data, threaded from the active org ----------------
  var ORG = V1.org();
  var ORG_CITY = ORG.cities[0].split(",")[0].trim();
  var ORG_STATE = (ORG.cities[0].split(",")[1] || "US").trim();
  var DETAILS = [
    ["Status", "Active"], ["Backups", "Enabled"], ["State/Zip", ORG_STATE + " / " + (10000 + (ORG_CITY.length * 1371) % 89999)],
    ["Account Size", "Mid-Market"], ["Cost Center", ORG.initials + "-001"], ["Country", "USA"],
    ["Break", "30"], ["Street", "600 Commerce Ave"], ["City", ORG_CITY],
  ];

  var TALENT_RULES = [
    ["Threshold (hrs)", "320"], ["Unit Exemption", "N/A"],
  ];

  var MANAGERS = [
    ["Account Manager", ORG.staff[0]], ["Activation Rep", ORG.staff[1]], ["Sales Rep", ORG.staff[2]],
  ];

  // Divisions roll up to the hero, named from this org's division list.
  var DIVISIONS = [
    [ORG.clients.divisions.rows[0][1], "3", "1", "0", "0", "$31,540.30", "07/30/2025", "5b142809-bde8-4c78-b494-c84f8b896865"],
    [ORG.clients.divisions.rows[1][1], "2", "0", "0", "0", "$17,380.20", "08/12/2025", "a91f2c34-77de-4b10-9c52-1ee8b3a45d20"],
  ];

  // Units (5), named from this org's unit list.
  var UNITS = [
    [ORG.clients.units.rows[0][1], "2", "4.6", "1", "0", "0", "$19,240.10", "07/30/2025", "71354de0-d85b-4015-98d0-c9808c8baf00"],
    [ORG.clients.units.rows[1][1], "1", "4.8", "0", "0", "0", "$11,260.40", "08/12/2025", "fdf099d2-5be0-4db5-8f97-a1e3b6f5d234"],
    [ORG.clients.units.rows[2][1], "1", "4.4", "0", "0", "0", "$7,180.00",  "08/05/2025", "93695abc-2cc6-4315-929e-8407f2ac5575"],
    [ORG.clients.units.rows[3][1], "0", "—", "0", "0", "0", "$6,119.80",  "09/01/2025", "c0a8f1e2-3b4d-4e6f-8a90-12b3c4d5e6f7"],
    [ORG.clients.units.rows[4][1], "0", "—", "0", "0", "0", "$5,120.20",  "08/20/2025", "7d2e9b10-4c5a-4f8b-9e1d-2a3b4c5d6e7f"],
  ];

  var LOGS = [
    { time: ["07/30/2025", "02:14 PM"], action: "Add Pricing Agreement", user: ORG.staff[0],
      meta: [["ID", "0fd82801-4207-400c-800d-5ec351508eb3"], ["Kind", "markup"], ["Units", "currency"], ["Amount", "10.0"], ["District IDs", "—"]] },
    { time: ["07/30/2025", "02:02 PM"], action: "Company Activated", user: ORG.staff[1],
      meta: [["ID", "532c5c28-2c18-46e1-bb20-9c3f8a1b2c3d"], ["Status", "active"], ["Market", ORG_CITY]] },
    { time: ["07/29/2025", "04:48 PM"], action: "Company Created", user: ORG.staff[2],
      meta: [["ID", "532c5c28-2c18-46e1-bb20-9c3f8a1b2c3d"], ["Source", "Sales"]] },
  ];

  // ---------- Section content builders ---------------------------------
  function fieldGrid(pairs, cols) {
    return '<div class="cmp-fields' + (cols === 2 ? " cmp-fields--2" : "") + '">' +
      pairs.map(function (p) {
        return '<div class="cmp-field"><div class="cmp-f-k">' + esc(p[0]) + '</div>' +
          '<div class="cmp-f-v">' + esc(p[1]) + '</div></div>';
      }).join("") + '</div>';
  }

  function cta(text, label, act) {
    return '<div class="cmp-cta"><p>' + esc(text) + '</p>' +
      '<button class="proto-btn proto-btn--primary" data-act="' + act + '">' + esc(label) + '</button></div>';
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

  // cols: [{ label, sortable }]; rows: arrays of HTML-safe cell strings.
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

  // ---- Per-section bodies ----------------------------------------------
  function divisionsBody() {
    var cols = [
      { label: "Name", sortable: true }, { label: "Units" }, { label: "Past" },
      { label: "Active" }, { label: "Future" }, { label: "Gross Bookings" },
      { label: "Joined", sortable: true }, { label: "ID" },
    ];
    var rows = DIVISIONS.map(function (d) {
      return [esc(d[0]), d[1], d[2], d[3], d[4], esc(d[5]), esc(d[6]),
        '<span class="mono">' + esc(d[7]) + '</span>'];
    });
    return dataTable(cols, rows, { cellClass: { 0: "cmp-c-name" } }) + tableFoot(DIVISIONS.length);
  }

  function unitsBody() {
    var cols = [
      { label: "Unit", sortable: true }, { label: "Sub-Units", sortable: true }, { label: "Rating" },
      { label: "Past" }, { label: "Active" }, { label: "Future" }, { label: "Gross bookings" },
      { label: "Joined", sortable: true }, { label: "ID" },
    ];
    var rows = UNITS.map(function (u) {
      return [esc(u[0]), u[1], esc(u[2]), u[3], u[4], u[5], esc(u[6]), esc(u[7]),
        '<span class="mono">' + esc(u[8]) + '</span>'];
    });
    return searchBox("Units") + dataTable(cols, rows, { cellClass: { 0: "cmp-c-name" } }) + tableFoot(UNITS.length);
  }

  function accreditationsBody() {
    var cols = [
      { label: "Accreditation", sortable: true }, { label: "No. Divisions Applicable" },
      { label: "No. Unit Applicable" }, { label: "No. Sub-Unit Applicable" },
    ];
    return '<div class="cmp-sub-title">Company Specific Accreditations</div>' +
      '<p class="cmp-sub-help">Accreditations required to work within this company.</p>' +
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
      dataTable(cols, rows, {
        tableClass: "cmp-logs",
        cellClass: { 0: "cmp-time-cell", 3: "cmp-meta-cell" },
      }) + tableFoot(LOGS.length);
  }

  // ---------- The collapsible record sections ----------
  function sections() {
    return [
      { id: "details",   title: "Company Details",              icon: "Briefcase",     action: "edit",
        body: fieldGrid(DETAILS, 3) },
      { id: "contract",  title: "Contract Specific Agreements", icon: "FileSignature",
        body: cta("No contract specific rules exist for this company.", "Create Rules", "company-create-rules") },
      { id: "talent",    title: "Talent Conversion Rules",      icon: "FileSignature", action: "edit",
        body: fieldGrid(TALENT_RULES, 2) },
      { id: "divisions", title: "Divisions",                    icon: "Utensils",
        body: divisionsBody() },
      { id: "units",     title: "Units",                        icon: "Utensils",
        body: unitsBody() },
      { id: "managers",  title: "Internal Managers",            icon: "PenNib",
        body: fieldGrid(MANAGERS, 3) },
      { id: "accred",    title: "Accreditations",               icon: "Award",         action: "add-accred",
        body: accreditationsBody() },
      { id: "comments",  title: "Comments",                     icon: "Comments",
        body: commentsBody() },
      { id: "logs",      title: "Logs",                         icon: "ListAlt",
        body: logsBody() },
    ];
  }

  function actionHtml(action) {
    if (action === "edit") {
      return '<button class="cmp-edit" data-edit="1">' + ico("EditPencil", "cmp-edit-ico") + '<span>Edit</span></button>';
    }
    if (action === "add-accred") {
      return '<button class="proto-btn proto-btn--primary cmp-add" data-add-accred="1">' +
        ico("CirclePlus") + '<span>Add Accreditation</span></button>';
    }
    return "";
  }

  function render() {
    var state = V1.state;
    var c = state.companyDetail || { name: "Company", gross: "$0.00", divisions: "0", units: "0", activation: "" };
    var acc = state.companyAcc || (state.companyAcc = {});

    var past = pastJobsFor(c.gross);

    var accHtml = sections().map(function (s) {
      return '<div class="proto-acc-item' + (acc[s.id] ? " is-open" : "") + '" data-acc="' + s.id + '">' +
        '<div class="proto-acc-head cmp-acc-head" data-acctoggle="' + s.id + '" role="button" tabindex="0">' +
          ico(s.icon, "lead") +
          '<span class="proto-acc-title">' + esc(s.title) + '</span>' +
          (s.action ? '<span class="cmp-acc-action">' + actionHtml(s.action) + '</span>' : "") +
          '<span class="proto-acc-chev proto-ico" data-icon="ChevronDown"></span>' +
        '</div>' +
        '<div class="proto-acc-body">' + s.body + '</div>' +
      '</div>';
    }).join("");

    return V1.crumb([
      { label: "Companies", act: "company-back" },
      { label: c.name },
    ]) +
    // hero / record header
    '<div class="proto-card cmp-hero">' +
      '<div class="cmp-hero-avatar">NO PHOTO</div>' +
      '<div class="cmp-hero-id">' +
        '<h2 class="cmp-hero-name">' + esc(c.name) + '</h2>' +
        '<div class="cmp-hero-line"><span class="cmp-k">GUID:</span> <span class="mono" title="' + GUID_FULL + '">' + GUID_SHORT + '</span>' +
          '<button class="proto-copy" data-act="copy-company-guid" aria-label="Copy GUID">' + ico("Copy") + '</button></div>' +
        '<div class="cmp-hero-line"><span class="cmp-k">Activation Date:</span> <b>' + esc(c.activation || "—") + '</b></div>' +
      '</div>' +
      '<div class="cmp-hero-stats">' +
        '<div class="cmp-stat"><span class="v">' + esc(c.gross) + '</span><span class="l">Gross Bookings</span></div>' +
        '<div class="cmp-stat"><span class="v">' + esc(c.divisions) + '</span><span class="l">Divisions</span></div>' +
        '<div class="cmp-stat"><span class="v">' + esc(c.units) + '</span><span class="l">Units</span></div>' +
      '</div>' +
      '<div class="cmp-hero-jobs">' +
        jobStat(past, "Past Jobs", "past") +
        jobStat(0, "Active Jobs", "active") +
        jobStat(0, "Future Jobs", "future") +
      '</div>' +
    '</div>' +
    '<div class="proto-acc cmp-acc">' + accHtml + '</div>' +
    '<button class="proto-linkbtn cmp-remove" data-act="company-remove">Remove</button>';
  }

  function wire(app) {
    var state = V1.state;

    // section toggles (open state persisted so re-renders keep panels open)
    app.querySelectorAll("[data-acctoggle]").forEach(function (head) {
      head.addEventListener("click", function (e) {
        // clicks on the section's own controls shouldn't toggle it
        if (e.target.closest("[data-edit],[data-add-accred]")) return;
        var id = head.getAttribute("data-acctoggle");
        state.companyAcc[id] = !state.companyAcc[id];
        V1.render();
      });
      head.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          var id = head.getAttribute("data-acctoggle");
          state.companyAcc[id] = !state.companyAcc[id];
          V1.render();
        }
      });
    });

    // per-section Edit buttons — inert chrome
    app.querySelectorAll("[data-edit]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        var title = b.closest(".proto-acc-head").querySelector(".proto-acc-title");
        V1.toast("Editing " + (title ? title.textContent.trim() : "this section") + " isn’t part of this prototype");
      });
    });
    // Add Accreditation — inert chrome
    app.querySelectorAll("[data-add-accred]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        V1.toast("Add Accreditation isn’t part of this prototype");
      });
    });
    // Create Rules — inert chrome
    app.querySelectorAll('[data-act="company-create-rules"]').forEach(function (b) {
      b.addEventListener("click", function () { V1.toast("Create Rules isn’t part of this prototype"); });
    });
    // filter chips + page-size — inert chrome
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
        row.innerHTML = '<span class="cmp-comment-avatar">AC</span>' +
          '<div class="cmp-comment-body"><div class="cmp-comment-top">' +
            '<span class="cmp-comment-author">Avery Collins</span>' +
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

  V1.pages.company = { id: "company", render: render, wire: wire };
})(window.V1);
