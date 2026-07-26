// =====================================================================
//  FLEX WORK V1 · pages/agencies  (IA version: V1)
//  ---------------------------------------------------------------------
//  Agencies → Bright Staffing agency detail: contract-dates bar, agency hero
//  (logo, address, copyable GUID, activation date, stat trio) and the
//  expandable cards — Agency Details (status / states / districts /
//  address fields), Pricing Configuration Contract (district + positions
//  selects, district agency markup and the tiered Solid / Outstanding /
//  Epic rate table, with the rate-automation entry point), Cancellation
//  Policy (setup empty state), Users (searchable directory table),
//  Comments (thread + composer) and Logs (audit table).
//
//  Registers window.V1.pages.agencies = { render, wire }.
//  Loaded AFTER core.js + pages/rate-engine.js.
// =====================================================================
(function (V1) {
  "use strict";
  var ico = V1.ico, esc = V1.escapeHtml, field = V1.field, stat = V1.stat;

  function usd(n) { return ((V1.csym && V1.csym()) || "$") + n.toFixed(2); }
  // Contract end — always ~10 months out from the real today, never stale.
  function contractEnd() {
    var d = new Date(); d.setMonth(d.getMonth() + 10);
    var mm = d.getMonth() + 1, dd = d.getDate();
    return (mm < 10 ? "0" : "") + mm + "/" + (dd < 10 ? "0" : "") + dd + "/" + d.getFullYear();
  }

  // ---------- Detail variants -------------------------------------------
  // The same record template renders the Active, Invited and Deactivated
  // agency details; the variant drives the Status field, the breadcrumb
  // root, the contract-bar Update action and the bottom contract button.
  var VARIANTS = {
    active:      { status: "Active",      listLabel: "Active Agencies",      update: true,
                   btn: { label: "Deactivate Agency Contract", act: "deactivate" } },
    invited:     { status: "Invited",     listLabel: "Agency Invites",       update: true,
                   btn: { label: "Deactivate Agency Contract", act: "deactivate" } },
    deactivated: { status: "Deactivated", listLabel: "Deactivated Agencies", update: false,
                   btn: { label: "Reactivate Agency Contract", act: "reactivate" } },
  };
  function agencyCtx() {
    var state = V1.state;
    if (!state.agencyDetail) {
      var sp = V1.org().spine;
      state.agencyDetail = { variant: "active", name: sp.agency, domain: sp.agencyDomain };
    }
    return state.agencyDetail;
  }

  // ---------- Org-derived agency record data ----------------------------
  // Everything below the hero (pricing rate card, users, comments, logs,
  // address / states / districts) is generated for the ACTIVE org — so a
  // hospitality or interpreting org shows its own positions, markets and
  // account managers instead of warehouse forklift pricing in Dallas.
  var AP = V1.org().agencyProfile;

  // ---------- Shared table fragments (same visuals as client records) ---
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
      return '<th><span class="fw-th"><span class="fw-th-label">' + c.label + '</span>' +
        (c.sortable ? ico("Sort", "fw-sort") : "") + '</span></th>';
    }).join("");
    var body = rows.map(function (r) {
      return '<tr>' + r.map(function (cell, i) {
        var cls = opts.cellClass && opts.cellClass[i] ? ' class="' + opts.cellClass[i] + '"' : "";
        return '<td' + cls + '>' + cell + '</td>';
      }).join("") + '</tr>';
    }).join("");
    return '<div class="cmp-tablewrap"><table class="fw-table cli-table cmp-table' +
        (opts.tableClass ? " " + opts.tableClass : "") + '">' +
        '<thead><tr>' + heads + '</tr></thead><tbody>' + body + '</tbody></table></div>';
  }

  // ---------- Section bodies --------------------------------------------
  function detailsBody(status) {
    var reg = (V1.country && V1.country().id) || "us";
    var statesLabel = reg === "uk" ? "Operating Regions" : "Operating States";
    var zipLabel = (reg === "uk" || reg === "au") ? "Postcode" : "ZIP";
    return '<div class="proto-fieldgrid">' +
      field("Status", esc(status)) +
      field("Address", esc(AP.address)) +
      field(statesLabel, esc(AP.states)) +
      field(zipLabel, esc(AP.zip)) +
      field("Districts", esc(AP.districts)) +
    '</div>';
  }

  function pricingBody() {
    var ps = V1.state.agencyPricing;
    var d = AP.pricing[ps.district];

    var distOpts = Object.keys(AP.pricing).map(function (k) {
      return '<option value="' + k + '"' + (k === ps.district ? " selected" : "") + '>' + esc(AP.pricing[k].label) + '</option>';
    }).join("");
    var posOpts = '<option value="all"' + (ps.position === "all" ? " selected" : "") + '>All</option>' +
      d.rows.map(function (r) {
        return '<option value="' + esc(r[0]) + '"' + (ps.position === r[0] ? " selected" : "") + '>' + esc(r[0]) + '</option>';
      }).join("");

    var visible = d.rows.filter(function (r) { return ps.position === "all" || r[0] === ps.position; });
    var rowsHtml = visible.map(function (r) {
      var mk = r[1] == null ? d.markup : r[1];
      var bill = function (pay) { return usd(pay * (1 + mk / 100)); };
      return '<tr>' +
        '<td>' + esc(r[0]) + '</td>' +
        '<td class="num">' + mk + '%</td>' +
        '<td class="num">' + usd(r[2]) + '</td><td class="num">' + bill(r[2]) + '</td>' +
        '<td class="num">' + usd(r[3]) + '</td><td class="num">' + bill(r[3]) + '</td>' +
        '<td class="num">' + usd(r[4]) + '</td><td class="num">' + bill(r[4]) + '</td>' +
        '<td>' + (r[5] ? "On" : "Off") + '</td>' +
      '</tr>';
    }).join("");

    return '<div class="proto-pricing-controls">' +
        '<div class="pc-field"><div class="pc-label">District</div>' +
          '<span class="proto-select"><select id="ag-district" aria-label="District">' + distOpts + '</select></span></div>' +
        '<div class="pc-field"><div class="pc-label">Positions</div>' +
          '<span class="proto-select"><select id="ag-position" aria-label="Positions">' + posOpts + '</select></span></div>' +
      '</div>' +
      '<div class="proto-markup"><div class="pc-label">District Agency Markup</div>' +
        '<div class="pc-value">' + d.markup + '%</div></div>' +
      '<div class="proto-table-wrap"><table class="proto-table"><thead><tr>' +
        '<th>Position</th><th>Markup</th>' +
        '<th>Solid<br>Pay Rate</th><th>Solid<br>Bill Rate</th>' +
        '<th>Outstanding<br>Pay Rate</th><th>Outstanding<br>Bill Rate</th>' +
        '<th>Epic<br>Pay Rate</th><th>Epic<br>Bill Rate</th>' +
        '<th>Accepting</th>' +
      '</tr></thead><tbody>' + rowsHtml + '</tbody></table></div>' +
      '<div class="proto-set-actions">' +
        '<button class="proto-btn proto-btn--secondary" data-act="go-pricing">' + ico("Export") + 'Open rate automation</button>' +
      '</div>';
  }

  function cancelBody() {
    return '<div class="proto-empty-cta">' +
      '<h3>Setup cancellation policy</h3>' +
      '<p>Define the minimum and maximum talent for bookings, adjust notice periods for cancellations, and apply fees as a percentage.</p>' +
      '<button class="proto-btn proto-btn--primary" data-create-policy="1">Create policy</button>' +
    '</div>';
  }

  function usersBody(domain) {
    var cols = [
      { label: "First Name", sortable: true }, { label: "Last Name", sortable: true },
      { label: "Created On", sortable: true }, { label: "Role" },
      { label: "Email" }, { label: "Phone" },
    ];
    var rows = AP.users.map(function (u) {
      var email = (u.first + "." + u.last).toLowerCase().replace(/[^a-z.]/g, "") + "@" + domain;
      return [esc(u.first), esc(u.last), esc(u.created), esc(u.role), esc(email), esc(u.phone)];
    });
    return searchBox("Users") + dataTable(cols, rows) + tableFoot(AP.users.length);
  }

  function commentsBody() {
    var thread = AP.comments.map(function (c) {
      return '<div class="cmp-comment">' +
        '<span class="cmp-comment-avatar">' + esc(c.initials) + '</span>' +
        '<div class="cmp-comment-body"><div class="cmp-comment-top">' +
          '<span class="cmp-comment-author">' + esc(c.author) + '</span>' +
          '<span class="cmp-comment-time">' + esc(c.time) + '</span></div>' +
          '<p class="cmp-comment-text">' + esc(c.text) + '</p></div>' +
      '</div>';
    }).join("");
    return '<div class="cmp-comments-list">' + thread + '</div>' +
      '<div class="cmp-comment-label">Comment</div>' +
      '<textarea class="cmp-comment-area" placeholder="Type Something"></textarea>' +
      '<div class="cmp-comment-actions">' +
        '<button class="proto-btn proto-btn--primary cmp-comment-submit" disabled>Submit</button>' +
      '</div>';
  }

  function logsBody() {
    var cols = [
      { label: "Time", sortable: true }, { label: "Action" },
      { label: "User", sortable: true }, { label: "Meta" },
    ];
    var rows = AP.logs.map(function (l) {
      var time = '<span class="cmp-log-time">' + esc(l.time[0]) + '<br>' + esc(l.time[1]) + '</span>';
      var meta = '<ul class="cmp-meta-list">' + l.meta.map(function (m) {
        return '<li><b>' + esc(m[0]) + ':</b> ' + esc(m[1]) + '</li>';
      }).join("") + '</ul>';
      return [time, esc(l.action), esc(l.user), meta];
    });
    return searchBox("Logs") +
      dataTable(cols, rows, {
        tableClass: "cmp-logs",
        cellClass: { 0: "cmp-time-cell", 3: "cmp-meta-cell" },
      }) + tableFoot(AP.logs.length);
  }

  // ---------- Agencies → Bright Staffing detail ----------
  function render() {
    var state = V1.state;
    if (!state.agencyPricing) state.agencyPricing = { district: Object.keys(AP.pricing)[0], position: "all" };
    var ag = agencyCtx();
    var v = VARIANTS[ag.variant] || VARIANTS.active;

    var acc = [
      { id: "details", title: "Agency Details", icon: "Briefcase", body: detailsBody(v.status) },
      { id: "pricing", title: "Pricing Configuration Contract", icon: "FileSignature", body: pricingBody() },
      { id: "cancel",  title: "Cancellation Policy", icon: "Settings", body: cancelBody() },
      { id: "users",   title: "Users", icon: "Employees", body: usersBody(ag.domain) },
      { id: "comments",title: "Comments", icon: "Comments", body: commentsBody() },
      { id: "logs",    title: "Logs", icon: "ListAlt", body: logsBody() },
    ];
    var accHtml = acc.map(function (a) {
      return '<div class="proto-acc-item' + (state.openAcc[a.id] ? " is-open" : "") + '" data-acc="' + a.id + '">' +
        '<button class="proto-acc-head cmp-acc-head" data-acctoggle="' + a.id + '">' +
          ico(a.icon, "lead") +
          '<span class="proto-acc-title">' + a.title + '</span>' +
          '<span class="proto-acc-chev proto-ico" data-icon="ChevronDown"></span>' +
        '</button>' +
        '<div class="proto-acc-body">' + a.body + '</div>' +
      '</div>';
    }).join("");

    return V1.crumb([
      { label: "Agencies", act: "noop" },
      { label: v.listLabel, act: "agency-list" },
      { label: esc(ag.name) },
    ]) +
    // contract dates bar
    '<div class="proto-card proto-contract-bar">' +
      '<span class="label">Contract Dates:</span>' +
      '<span class="proto-contract-tab">Current – ' + contractEnd() + '</span>' +
      '<span class="spacer"></span>' +
      (v.update ? '<button class="proto-linkbtn" data-act="update-contract" style="margin-top:0">Update this contract</button>' : "") +
    '</div>' +
    // hero
    '<div class="proto-card proto-hero">' +
      '<div class="proto-hero-logo proto-hero-logo--nophoto">NO PHOTO</div>' +
      '<div class="proto-hero-main">' +
        '<h2>' + esc(ag.name) + '</h2>' +
        '<div class="proto-hero-line">' + esc(AP.address) + '</div>' +
        '<div class="proto-hero-line">GUID: <span class="mono" title="' + esc(AP.guid) + '">' + esc(AP.guid.slice(0, 8)) + '…</span>' +
          '<button class="proto-copy" data-act="copy-guid" data-guid-value="' + esc(AP.guid) + '" aria-label="Copy GUID">' + ico("Copy") + '</button></div>' +
        '<div class="proto-hero-line">Activation Date: <b>' + esc(AP.activation) + '</b></div>' +
      '</div>' +
      '<div class="proto-hero-stats">' +
        stat(AP.stats.talent, "Talent") + stat(AP.stats.clients, "Clients") + stat(AP.stats.shifts, "Shift Filled") +
      '</div>' +
    '</div>' +
    '<div class="proto-acc cmp-acc">' + accHtml + '</div>' +
    '<button class="proto-linkbtn" data-act="' + v.btn.act + '">' + v.btn.label + '</button>';
  }

  // ---------- Page-specific event wiring ----------
  function wire(app) {
    var state = V1.state;

    // accordion toggles (open state lives in state so live re-renders keep panels open)
    app.querySelectorAll("[data-acctoggle]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-acctoggle");
        state.openAcc[id] = !state.openAcc[id];
        V1.render();
      });
    });

    // pricing — district / positions selects re-render the rate table
    var dist = app.querySelector("#ag-district");
    if (dist) dist.addEventListener("change", function () {
      state.agencyPricing.district = dist.value;
      state.agencyPricing.position = "all";
      V1.render();
    });
    var pos = app.querySelector("#ag-position");
    if (pos) pos.addEventListener("change", function () {
      state.agencyPricing.position = pos.value;
      V1.render();
    });

    // cancellation policy — inert chrome
    app.querySelectorAll("[data-create-policy]").forEach(function (b) {
      b.addEventListener("click", function () {
        V1.toast("Cancellation policy setup isn’t part of this prototype");
      });
    });

    // in-section search — filter that section's table rows in place
    app.querySelectorAll(".cli-search-input").forEach(function (input) {
      var run = function () {
        var body = input.closest(".proto-acc-body");
        if (!body) return;
        var q = input.value.trim().toLowerCase();
        var shown = 0, total = 0;
        body.querySelectorAll(".cmp-table tbody tr").forEach(function (tr) {
          total++;
          var hit = !q || tr.textContent.toLowerCase().indexOf(q) !== -1;
          tr.style.display = hit ? "" : "none";
          if (hit) shown++;
        });
        var rec = body.querySelector(".fw-table__records");
        if (rec) rec.textContent = "Showing " + (shown ? 1 : 0) + " to " + shown + " of " + total + " entries";
      };
      input.addEventListener("input", run);
      var btn = input.parentNode.querySelector("[data-search-btn]");
      if (btn) btn.addEventListener("click", function () { input.focus(); run(); });
    });

    // page-size select — inert chrome
    app.querySelectorAll("[data-pagesize]").forEach(function (b) {
      b.addEventListener("click", function () { V1.toast("Page size isn’t part of this prototype"); });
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
        var now = new Date();
        var hh = now.getHours(), mm = ("0" + now.getMinutes()).slice(-2);
        var ap = hh >= 12 ? "PM" : "AM"; hh = (hh % 12) || 12;
        var stamp = (now.getMonth() + 1) + "/" + now.getDate() + "/" + now.getFullYear() + " " + hh + ":" + mm + " " + ap;
        var row = document.createElement("div");
        row.className = "cmp-comment";
        row.innerHTML = '<span class="cmp-comment-avatar">' + esc(V1.USER.initials) + '</span>' +
          '<div class="cmp-comment-body"><div class="cmp-comment-top">' +
            '<span class="cmp-comment-author">' + esc(V1.USER.fullName) + '</span>' +
            '<span class="cmp-comment-time">' + esc(stamp) + '</span></div>' +
            '<p class="cmp-comment-text"></p></div>';
        row.querySelector(".cmp-comment-text").textContent = v;
        var list = app.querySelector(".cmp-comments-list");
        if (list) list.appendChild(row);
        ta.value = "";
        sync();
        V1.toast("Comment posted");
      });
    }
  }

  V1.pages.agencies = { id: "agencies", render: render, wire: wire };
})(window.V1);
