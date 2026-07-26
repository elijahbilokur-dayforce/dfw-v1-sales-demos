// =====================================================================
//  FLEX WORK V1 · pages/agency-job-detail  (IA version: V1)
//  ---------------------------------------------------------------------
//  Agency Member role — Jobs → Past / Active / Future → job record.
//  Reached by clicking a row (or its external-link glyph) in the agency
//  booking lists (pages/agency-jobs.js → V1.openAgencyJob(row, kind)).
//  Rebuilt 1:1 from the supplied screenshots on the Admin job-detail
//  vocabulary (.jd-hero map card, .proto-acc / .cmp-* accordion cards,
//  .jd-table roster, .jd-box field boxes) with the agency-scoped
//  structure: a kind pill (Past / Active / Future Job) + establishment
//  hero with Job ID, a trimmed Job Details grid (Invitation Type /
//  Receipt # / Bill / Invoice(s), Rosters button), the position roster
//  (Add Workers, agency columns incl. Bill Rate / Pay rate / Rating by
//  Talent, Reported + Position Description + Attire / Instructions),
//  and collapsed Manager Details + Logs. Job Details and the position
//  open by default, per the screenshots.
//  Add Workers opens the Assign Worker modal (.awm-*) — the agency
//  assigns named workers from its bench to the booking's open
//  positions (requested minus filled); selection is capped at the
//  open count and assigned workers join the roster as Booked. A
//  record's optional benchFirst field pins that worker to the top of
//  the bench (the linear demo leads with the booking's worker).
//  Registers window.V1.pages.agencyJobDetail (+ setRecord for callers
//  that build their own record) + V1.openAgencyJob.
//  Loaded AFTER pages/job-detail.js (shares its hash/guid helpers).
// =====================================================================
(function (V1) {
  "use strict";
  var ico = V1.ico, esc = V1.escapeHtml;

  function money(n) {
    return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  // ---- shift times (agency bookings) ---------------------------------
  var TIMES = [
    { start: "07:00 AM", end: "03:00 PM", hours: 8 },
    { start: "08:00 AM", end: "12:00 PM", hours: 4 },
    { start: "10:00 AM", end: "02:00 PM", hours: 4 },
    { start: "06:00 PM", end: "10:00 PM", hours: 4 },
    { start: "03:00 PM", end: "11:00 PM", hours: 8 },
  ];
  // Active list rows carry their own start time — map it to a shift end.
  var ACTIVE_END = {
    "07:00 AM": ["03:00 PM", 8], "07:45 AM": ["03:45 PM", 8], "08:00 AM": ["04:00 PM", 8],
    "11:00 AM": ["07:00 PM", 8], "03:00 PM": ["11:00 PM", 8], "05:00 PM": ["11:00 PM", 6],
  };

  var KIND_PILL = { past: "Past Job", active: "Active Job", future: "Future Job" };
  var CRUMB_ROOT = { past: "Jobs - Past", active: "Jobs - Active", future: "Jobs - Future" };

  // ============================================================
  //  Build the agency job record from a booking list row
  // ============================================================
  function derive(row, kind) {
    var jd = V1.pages.jobDetail; // shared hash / guid / date helpers
    var org = V1.org();
    var h = jd.hashStr(row.est + "|" + row.date + "|" + kind);

    var filled = 0, needed = 0;
    (row.fill || []).forEach(function (b) {
      var p = String(b[1]).split("/");
      filled += parseInt(p[0], 10) || 0; needed += parseInt(p[1], 10) || 0;
    });

    var t = TIMES[h % TIMES.length];
    if (kind === "active" && row.start && ACTIVE_END[row.start]) {
      t = { start: row.start, end: ACTIVE_END[row.start][0], hours: ACTIVE_END[row.start][1] };
    }
    var posName = row.name || org.positions[(h >>> 3) % org.positions.length];

    // pay / bill rates — org rate band, quarter-rounded; bill = 3x pay
    var pay = Math.round((org.rate.lo + ((h % 97) / 97) * (org.rate.hi - org.rate.lo)) * 4) / 4;
    var billRate = pay * 3;

    // roster — the booked workers (org talent, deterministic pick)
    var pool = org.talent;
    var count = Math.min(filled, 8);
    var roster = [];
    for (var i = 0; i < count; i++) {
      var w = pool[(h + i * 5) % pool.length];
      var late = kind !== "future" && (h + i) % 5 === 0;
      var r = {
        first: w.first, last: w.last,
        tier: ["Solid", "Rising Star", "New"][(h + i) % 3],
        billRate: money(billRate), pay: money(pay), other: "$0.00",
      };
      if (kind === "future") {
        r.status = "Booked"; r.start = "N/A"; r.brk = "N/A"; r.end = "N/A";
        r.timing = "N/A"; r.rating = "N/A";
      } else if (kind === "active") {
        r.status = "Working";
        r.start = late ? "15m past " + t.start : t.start;
        r.brk = "N/A"; r.end = "N/A";
        r.timing = late ? "15m Late" : "On-Time"; r.rating = "N/A";
      } else {
        r.status = "Business Paid";
        r.start = late ? "15m past " + t.start : t.start;
        r.brk = t.hours >= 8 ? "30 mins" : "N/A"; r.end = t.end;
        r.timing = late ? "15m Late" : "On-Time";
        r.rating = (h + i) % 2 === 0 ? "Sure" : "N/A";
      }
      roster.push(r);
    }

    // manager — the client's booking manager (org staff, deterministic)
    var mgrName = org.staff[h % org.staff.length];
    var mgrParts = mgrName.toLowerCase().split(" ");
    var mgrEmail = (mgrParts[0][0] || "") + (mgrParts[1] || mgrParts[0]) + "@" +
      String(row.est).toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 12) + ".com";
    var mgrPhone = "+1 " + (200 + (h % 700)) + "-" + (200 + ((h >>> 5) % 700)) + "-" + ("000" + (h % 10000)).slice(-4);

    // position description — tier-summary prose, like production
    var sector = (org.sectors && org.sectors[0]) ? org.sectors[0].toLowerCase() : "site";
    var descShort = posName + " - Experience performing the core duties of the position reliably and safely. " +
      "Solid Summary Experience working in a " + sector + " environment. " +
      "Outstanding Summary Experience or knowledge of the equipment, preparation and techniques of the role, and a professional standard of service.…";
    var descExtra = " Rising Star Summary Some experience in the position and eager to grow. " +
      "New Summary New to the position; completes the required orientation before the first shift.";

    return {
      kind: kind,
      est: row.est,
      address: row.loc,
      date: row.date,
      dateEnd: jd.endDate(row.date),
      time: t.start + " - " + t.end,
      guid: jd.guidFor(row.est + row.date + kind),
      receipt: "JOB-" + ("000" + (h % 65536).toString(16)).slice(-4).toUpperCase() +
        "-" + ("000" + ((h >>> 7) % 65536).toString(16)).slice(-4).toUpperCase(),
      bill: row.bill,
      need: needed,
      filled: filled,
      payStr: money(pay),
      billStr: money(billRate),
      posTitle: posName + " (Solid) " + t.start + " – " + t.end + " (" + t.hours + "hrs) (" + org.tz + ")",
      posName: posName,
      posStart: t.start,
      roster: roster,
      descShort: descShort,
      descExtra: descExtra,
      mgr: { name: mgrName, email: mgrEmail, phone: mgrPhone },
    };
  }

  // Open the agency job record (called from the Past / Active / Future
  // agency booking tables).
  V1.openAgencyJob = function (row, kind) {
    if (!row) return;
    V1.state.amJobDetail = derive(row, kind || "past");
    V1.state.amJobAcc = { position: true }; // Job Details collapsed by default
    asn.open = false; asn.sel = {};                        // fresh record, fresh modal
    V1.state.view = "am-job-detail";
    V1.render();
  };

  // ============================================================
  //  Assign Worker modal — opened by Add Workers on the position
  //  section. Lists the agency's bench (org talent not already on
  //  the roster; client-blocked workers hidden per the Blocked: No
  //  default filter). Selection is capped at the booking's open
  //  positions; Assign adds the picks to the roster as Booked.
  // ============================================================
  var asn = { open: false, sel: {}, query: "", page: 1, psize: 10, justOpened: false };

  function asnHash(s) { return V1.pages.jobDetail.hashStr(s); }
  function asnOpenCount(j) { return Math.max(0, (j.need || 0) - (j.filled || 0)); }

  // The assignable bench — deterministic per-worker tier, past-gig
  // counts and External / Talent IDs derive from name + establishment.
  function asnPool(j) {
    var on = {};
    (j.roster || []).forEach(function (w) { on[w.first + " " + w.last] = 1; });
    var rows = [];
    (V1.org().talent || []).forEach(function (w) {
      var name = w.first + " " + w.last;
      if (on[name]) return;
      if (name !== j.benchFirst && asnHash(name) % 11 === 0) return; // blocked for this client — hidden
      var h = asnHash(name + "|" + j.est);
      var wc = w.past > 0 ? Math.min(w.past, [0, 2, 4, 5, 8, 12, 15, 0, 3, 1][h % 10]) : 0;
      var ext = "";
      if (h % 4 === 0) {
        ext = ((h >>> 1).toString(36) + ((h * 2654435761) >>> 0).toString(36) + "jhjxk")
          .toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 11);
      }
      rows.push({
        first: w.first, last: w.last, name: name,
        tier: w.past >= 40 ? "Solid" : (w.past >= 8 ? "Rising Star" : "New"),
        withClient: wc, overall: w.past, ext: ext,
        tid: (w.first.charAt(0) + w.last.charAt(0)).toUpperCase().replace(/[^A-Z]/g, "X") + (100 + (h % 900)),
      });
    });
    rows.sort(function (a, b) {
      return b.withClient - a.withClient || b.overall - a.overall || a.name.localeCompare(b.name);
    });
    // benchFirst pins that worker's record to the top — no flag, no
    // extra column; the row simply leads the list.
    if (j.benchFirst) for (var bi = 0; bi < rows.length; bi++) {
      if (rows[bi].name === j.benchFirst) { rows.unshift(rows.splice(bi, 1)[0]); break; }
    }
    return rows;
  }
  function asnFiltered(j) {
    var q = asn.query.trim().toLowerCase();
    if (!q) return asnPool(j);
    return asnPool(j).filter(function (w) {
      return (w.name + " " + w.tid + " " + w.ext).toLowerCase().indexOf(q) !== -1;
    });
  }

  function openAssign() {
    var j = V1.state.amJobDetail;
    var open = asnOpenCount(j);
    if (open <= 0) {
      V1.toast(j.need > 0 ? "All " + j.need + " requested positions are filled" : "This booking has no open positions");
      return;
    }
    asn.open = true; asn.justOpened = true;
    asn.sel = {}; asn.query = ""; asn.page = 1; asn.psize = 10;
    document.removeEventListener("keydown", onAsnEsc);
    document.addEventListener("keydown", onAsnEsc);
    V1.render();
  }

  // Animated dismissal — same scrim-fade + panel-slide-down pattern as
  // the Consolidated Invoice modal; reduced-motion closes instantly.
  var ASN_OUT_MS = 210; // keep in step with the 200ms exit animation
  function closeAssign() {
    var ov = document.querySelector("[data-awm-overlay]");
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var done = function () { asn.open = false; V1.render(); };
    if (ov && !reduce) { ov.classList.add("is-closing"); setTimeout(done, ASN_OUT_MS); }
    else done();
  }
  function onAsnEsc(e) {
    if (e.key !== "Escape") return;
    document.removeEventListener("keydown", onAsnEsc);
    if (document.querySelector("[data-awm-overlay]")) closeAssign();
  }

  function asnBadge(w) {
    if (w.tier === "Solid") return '<span class="awm-badge awm-badge--solid" title="Solid tier">' + ico("Award") + '</span>';
    if (w.tier === "Rising Star") return '<span class="awm-badge awm-badge--rising" title="Rising Star tier">' + ico("Star") + '</span>';
    return "";
  }
  function asnCopy(val, label) {
    return '<button class="proto-copy" type="button" data-awm-copy="' + esc(val) + '" data-awm-copylabel="' + esc(label) + '" aria-label="Copy ' + esc(label) + '">' + ico("Copy") + '</button>';
  }

  function assignModalHtml(j) {
    var open = asnOpenCount(j);
    var all = asnFiltered(j);
    var total = all.length;
    var pages = Math.max(1, Math.ceil(total / asn.psize));
    if (asn.page > pages) asn.page = pages;
    var slice = all.slice((asn.page - 1) * asn.psize, asn.page * asn.psize);
    var selCount = Object.keys(asn.sel).length;
    var capped = selCount >= open;

    var head = '<tr>' +
      '<th class="awm-c-check"></th>' +
      th("First Name") + th("Last Name") + th("External ID") +
      th("No. Past Gigs (w/ this Client)") + th("No. Past Gigs (Overall)") + th("Talent ID") +
    '</tr>';
    var body = slice.length ? slice.map(function (w) {
      var on = !!asn.sel[w.name];
      var dis = !on && capped;
      return '<tr' + (on ? ' class="is-selected"' : "") + '>' +
        '<td class="awm-c-check"><button type="button" class="awm-check' + (on ? " is-on" : "") + (dis ? " is-disabled" : "") + '"' +
          (dis ? " disabled" : ' data-awm="toggle" data-id="' + esc(w.name) + '"') +
          ' role="checkbox" aria-checked="' + on + '" aria-label="Select ' + esc(w.name) + '">' + ico("Check") + '</button></td>' +
        '<td><span class="awm-name">' + esc(w.first) + asnBadge(w) + '</span></td>' +
        '<td>' + esc(w.last) + '</td>' +
        '<td>' + (w.ext ? '<span class="awm-id">' + esc(w.ext) + asnCopy(w.ext, "External ID") + '</span>' : '<span class="awm-dash">—</span>') + '</td>' +
        '<td>' + w.withClient + '</td>' +
        '<td>' + w.overall + '</td>' +
        '<td><span class="awm-id">' + esc(w.tid) + asnCopy(w.tid, "Talent ID") + '</span></td>' +
      '</tr>';
    }).join("") : '<tr><td class="amjd-nodata" colspan="7">No Data</td></tr>';

    var nums = "";
    for (var n = 1; n <= Math.min(pages, 5); n++) {
      nums += '<button class="leads-pg' + (n === asn.page ? " is-active" : "") + '" data-awm="page" data-page="' + n + '" type="button">' + n + '</button>';
    }
    if (pages > 5) nums += '<span class="leads-pg-dots">' + ico("Ellipsis") + '</span>';
    var pager = '<div class="leads-pagination">' +
      '<button class="leads-pg-icon' + (asn.page <= 1 ? " is-disabled" : "") + '" data-awm="page" data-page="' + (asn.page - 1) + '" type="button" aria-label="Previous page">' + ico("ChevronLeft") + '</button>' +
      nums +
      '<button class="leads-pg-icon' + (asn.page >= pages ? " is-disabled" : "") + '" data-awm="page" data-page="' + (asn.page + 1) + '" type="button" aria-label="Next page">' + ico("ChevronRight") + '</button>' +
    '</div>';

    return '<div class="awm-overlay' + (asn.justOpened ? " awm-enter" : "") + '" data-awm-overlay data-screen-label="Agency Job Detail · Assign Worker modal">' +
      '<div class="awm-modal" role="dialog" aria-modal="true" aria-label="Assign Worker">' +
        '<div class="awm-scroll">' +
          '<h2 class="awm-title">Assign Worker - ' + open + 'x ' + esc(j.posName) + ' (Solid) ' + esc(j.time) + '</h2>' +
          '<div class="awm-tools">' +
            '<div class="cli-search awm-search">' +
              '<input id="awm-search" class="cli-search-input" type="text" placeholder="Search" value="' + esc(asn.query) + '" autocomplete="off" aria-label="Search workers" />' +
              '<button class="cli-search-btn" data-awm="search-btn" aria-label="Search">' + ico("Search") + '</button>' +
            '</div>' +
            '<button class="proto-btn proto-btn--primary awm-create" data-awm="create" type="button">Create Worker</button>' +
          '</div>' +
          '<div class="awm-filterrow"><span class="awm-flag" title="Workers blocked by this client are hidden">Blocked: No</span></div>' +
          '<div class="cmp-tablewrap awm-tablewrap"><table class="fw-table cli-table cmp-table awm-table">' +
            '<thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>' +
          '<div class="awm-tfoot">' +
            '<span class="leads-records">Showing ' + slice.length + ' of ' + total + ' entries</span>' +
            pager +
            '<div class="leads-show"><span>Show</span>' +
              '<span class="leads-select"><select class="leads-select-el" id="awm-psize" aria-label="Rows per page">' +
                [10, 25, 50].map(function (s) { return '<option value="' + s + '"' + (s === asn.psize ? " selected" : "") + '>' + s + '</option>'; }).join("") +
              '</select><span class="leads-select-chev">' + ico("ChevronDown") + '</span></span>' +
              '<span>entries</span></div>' +
          '</div>' +
        '</div>' +
        '<div class="awm-foot">' +
          '<button class="proto-btn proto-btn--secondary awm-cancel" data-awm="cancel" type="button">Cancel</button>' +
          '<button class="proto-btn proto-btn--primary awm-assign' + (selCount ? "" : " is-idle") + '" data-awm="assign" type="button">Assign ' + selCount + '/' + open + '</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  // ============================================================
  //  Fragments
  // ============================================================
  function searchBox(label) {
    return '<div class="cli-search">' +
        '<input class="cli-search-input" type="text" placeholder="Search" aria-label="' + esc(label) + '" />' +
        '<button class="cli-search-btn" data-search-btn aria-label="Search">' + ico("Search") + '</button>' +
      '</div>';
  }

  function th(label) {
    return '<th><span class="fw-th"><span class="fw-th-label">' + esc(label) + '</span></span></th>';
  }

  function showSelect() {
    return '<div class="fw-table__show"><span>Show</span>' +
      '<span class="fw-select" data-amjd-pagesize tabindex="0" role="button">10' + ico("ChevronDown") + '</span>' +
      '<span>entries</span></div>';
  }

  function pillBtn(label, icon, act) {
    return '<button class="proto-btn proto-btn--primary cmp-add" data-amjd-act="' + act + '" data-amjd-label="' + esc(label) + '">' +
      ico(icon) + '<span>' + esc(label) + '</span></button>';
  }

  // ---------- Hero ------------------------------------------------------
  function hero(j) {
    return '<div class="proto-card jd-hero amjd-hero">' +
      '<div class="jd-hero-main amjd-hero-main">' +
        '<div class="jd-hero-body">' +
          '<span class="amjd-kind">' + (KIND_PILL[j.kind] || "Past Job") + '</span>' +
          '<h2 class="jd-title amjd-title">' + esc(j.est) + '</h2>' +
          '<div class="amjd-addr">' + esc(j.address) + '</div>' +
          '<div class="amjd-when"><b>' + esc(j.date) + '</b><b>' + esc(j.time) + '</b></div>' +
          '<div class="jd-line amjd-jobid"><span class="jd-k">Job ID:</span> ' +
            '<span class="mono" title="' + esc(j.guid) + '">' + esc(j.guid.slice(0, 15)) + '…</span>' +
            '<button class="proto-copy" data-amjd-copy aria-label="Copy Job ID">' + ico("Copy") + '</button></div>' +
        '</div>' +
      '</div>' +
      '<div class="jd-hero-map">' +
        '<iframe class="jd-map-frame" title="Job location map" loading="lazy" ' +
          'referrerpolicy="no-referrer-when-downgrade" ' +
          'src="https://maps.google.com/maps?q=' + encodeURIComponent(j.address) + '&z=16&output=embed"></iframe>' +
      '</div>' +
    '</div>';
  }

  // ---------- Section bodies -------------------------------------------
  function detailsBody(j) {
    function f(k, v) {
      return '<div class="cmp-field"><div class="cmp-f-k">' + esc(k) + '</div>' +
        '<div class="cmp-f-v">' + v + '</div></div>';
    }
    return '<div class="cmp-fields amjd-fields">' +
      f("Invitation Type", "Competitive " + ico("Information", "amjd-info")) +
      f("Receipt #", esc(j.receipt)) +
      f("Bill", esc(j.bill)) +
      f("Invoice(s)", "N/A") +
    '</div>';
  }

  function rosterTable(j) {
    var head = '<tr><th><span class="fw-th"><span class="fw-th-label">#</span></span></th>' +
      th("First Name") + th("Last Name") + th("Tier") + th("Status") +
      th("Start") + th("Break") + th("End") + th("Timing") +
      th("Bill Rate") + th("Pay rate") + th("Other Pay") + th("Rating by Talent") +
      '<th class="jd-c-menu"></th></tr>';
    var open = Math.max((j.need || 0) - j.roster.length, 0);
    var unfilled = "";
    for (var u = 0; u < open; u++) {
      unfilled += '<tr class="amjd-unfilled">' +
        '<td>' + (j.roster.length + u + 1) + '</td>' +
        '<td class="amjd-unfilled-name">Unfilled</td>' +
        '<td>–</td><td>–</td><td>Open</td>' +
        '<td>' + esc(j.posStart || "–") + '</td><td>–</td><td>–</td><td>–</td>' +
        '<td>' + esc(j.billStr || "–") + '</td><td>' + esc(j.payStr || "–") + '</td><td>–</td><td>–</td>' +
        '<td class="jd-c-menu"></td></tr>';
    }
    var body = (j.roster.length || open)
      ? j.roster.map(function (w, i) {
          return '<tr>' +
            '<td>' + (i + 1) + '</td>' +
            '<td>' + esc(w.first) + '</td>' +
            '<td>' + esc(w.last) + '</td>' +
            '<td>' + esc(w.tier) + '</td>' +
            '<td>' + esc(w.status) + '</td>' +
            '<td>' + esc(w.start) + '</td>' +
            '<td>' + esc(w.brk) + '</td>' +
            '<td>' + esc(w.end) + '</td>' +
            '<td>' + esc(w.timing) + '</td>' +
            '<td>' + esc(w.billRate) + '</td>' +
            '<td>' + esc(w.pay) + '</td>' +
            '<td>' + esc(w.other) + '</td>' +
            '<td>' + esc(w.rating) + '</td>' +
            '<td class="jd-c-menu"><button class="jd-menu" data-amjd-act="shift-menu" data-amjd-label="Shift actions" aria-label="Shift actions">' + ico("Ellipsis") + '</button></td>' +
          '</tr>';
        }).join("") + unfilled
      : '<tr><td class="amjd-nodata" colspan="14">No Data</td></tr>';
    var n = j.roster.length + open;
    return '<div class="cmp-tablewrap jd-rosterwrap"><table class="fw-table cli-table cmp-table jd-table">' +
        '<thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>' +
      '<div class="cmp-foot"><span class="fw-table__records">Showing ' + (n ? 1 : 0) + ' to ' + n + ' of ' + n + ' entries</span>' +
        showSelect() + '</div>';
  }

  function box(label, content) {
    return '<div class="jd-box' + (content ? "" : " jd-box--empty") + '">' +
      '<div class="jd-box-k">' + esc(label) + '</div>' +
      (content ? '<div class="jd-box-v">' + esc(content) + '</div>' : "") +
    '</div>';
  }

  function positionBody(j) {
    return searchBox("Roster") + rosterTable(j) +
      '<div class="amjd-sub">Reported</div>' +
      '<div class="amjd-nodata-block">No Data</div>' +
      '<div class="amjd-row">' +
        '<div class="amjd-row-k">Position Description</div>' +
        '<div class="amjd-row-v">' +
          '<span>' + esc(j.descShort) + '</span>' +
          '<span class="amjd-desc-extra" hidden>' + esc(j.descExtra) + '</span>' +
          '<button class="amjd-more" data-amjd-more>Read More</button>' +
        '</div>' +
      '</div>' +
      '<div class="amjd-row">' +
        '<div class="amjd-row-k">Additional Responsibilities (Job Specific)</div>' +
        '<div class="amjd-row-v">N/A</div>' +
      '</div>' +
      '<div class="jd-boxes">' +
        box("Attire", "") +
        box("Instructions", "N/A") +
      '</div>';
  }

  function managerBody(j) {
    function f(k, v) {
      return '<div class="cmp-field"><div class="cmp-f-k">' + esc(k) + '</div>' +
        '<div class="cmp-f-v">' + esc(v) + '</div></div>';
    }
    return '<div class="cmp-fields amjd-fields">' +
      f("Full Name", j.mgr.name) +
      f("Email", j.mgr.email) +
      f("Phone Number", j.mgr.phone) +
      f("Primary Contact", "Yes") +
    '</div>';
  }

  function logsBody(j) {
    var w = j.roster[0];
    var wname = w ? w.first + " " + w.last : null;
    var logs = [];
    if (j.kind === "past" && w) {
      logs.push({ time: [j.dateEnd, "02:11 PM"], action: "Timesheet Pending Approval", user: "System",
        meta: [["Worker", wname], ["Position", j.posName], ["Bill Rate", w.billRate]] });
    }
    if (j.kind !== "future" && w) {
      logs.push({ time: [j.dateEnd, w.start.replace(/^15m past /, "")], action: "Worker Checked In", user: wname,
        meta: [["Scheduled", j.posStart], ["Actual", w.start], ["Timing", w.timing]] });
    }
    if (w) {
      logs.push({ time: [j.dateEnd, "06:14 AM"], action: "Shift Accepted", user: wname,
        meta: [["Position", j.posName], ["Tier", w.tier]] });
    }
    logs.push({ time: [j.dateEnd, "05:02 AM"], action: "Job Created", user: j.mgr.name,
      meta: [["ID", j.guid], ["Source", "Booker"], ["Invitation Type", "Competitive"]] });
    var cols = '<tr>' + th("Time") + th("Action") + th("User") + th("Meta") + '</tr>';
    var rows = logs.map(function (l) {
      var meta = '<ul class="cmp-meta-list">' + l.meta.map(function (m) {
        return '<li><b>' + esc(m[0]) + ':</b> ' + esc(m[1]) + '</li>';
      }).join("") + '</ul>';
      return '<tr><td class="cmp-time-cell"><span class="cmp-log-time">' + esc(l.time[0]) + '<br>' + esc(l.time[1]) + '</span></td>' +
        '<td>' + esc(l.action) + '</td><td>' + esc(l.user) + '</td>' +
        '<td class="cmp-meta-cell">' + meta + '</td></tr>';
    }).join("");
    return '<div class="cmp-tablewrap"><table class="fw-table cli-table cmp-table cmp-logs">' +
        '<thead>' + cols + '</thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="cmp-foot"><span class="fw-table__records">Showing 1 to ' + logs.length + ' of ' + logs.length + ' entries</span>' +
        showSelect() + '</div>';
  }

  // ---------- Sections --------------------------------------------------
  function sections(j) {
    return [
      { id: "details", icon: "Clipboard",
        titleHtml: '<span class="jd-title-text">Job Details</span>',
        actions: pillBtn("Rosters", "FileDownload", "rosters"),
        body: detailsBody(j) },
      { id: "position", icon: "ClipboardPerson",
        titleHtml: '<span class="jd-title-text">' + esc(j.posTitle) + '</span>',
        actions: pillBtn("Add Workers", "CirclePlus", "add-workers"),
        body: positionBody(j) },
      { id: "manager", icon: "ListAlt", titleHtml: '<span class="jd-title-text">Manager Details</span>', body: managerBody(j) },
      { id: "logs",    icon: "ListAlt", titleHtml: '<span class="jd-title-text">Logs</span>',            body: logsBody(j) },
    ];
  }

  // ============================================================
  //  Render + wire
  // ============================================================
  function render() {
    var j = V1.state.amJobDetail;
    var acc = V1.state.amJobAcc || (V1.state.amJobAcc = {});

    var accHtml = sections(j).map(function (s) {
      return '<div class="proto-acc-item' + (acc[s.id] ? " is-open" : "") + '" data-acc="' + s.id + '">' +
        '<div class="proto-acc-head cmp-acc-head" data-amjd-toggle="' + s.id + '" role="button" tabindex="0">' +
          ico(s.icon, "lead") +
          '<span class="proto-acc-title jd-acc-title">' + s.titleHtml + '</span>' +
          (s.actions ? '<span class="cmp-acc-action">' + s.actions + '</span>' : "") +
          '<span class="proto-acc-chev proto-ico" data-icon="ChevronDown"></span>' +
        '</div>' +
        '<div class="proto-acc-body">' + s.body + '</div>' +
      '</div>';
    }).join("");

    return '<div class="jd-page amjd-page" data-screen-label="Agency Job Detail">' +
      V1.crumb([{ label: CRUMB_ROOT[j.kind] || "Jobs - Past", act: "amjob-back" }, { label: j.est }]) +
      hero(j) +
      '<div class="proto-acc cmp-acc jd-acc">' + accHtml + '</div>' +
    '</div>' +
    (asn.open ? assignModalHtml(j) : "");
  }

  function wire(app) {
    var state = V1.state;

    // section toggles (open state persists across re-renders)
    app.querySelectorAll("[data-amjd-toggle]").forEach(function (head) {
      function toggle() {
        var id = head.getAttribute("data-amjd-toggle");
        state.amJobAcc[id] = !state.amJobAcc[id];
        V1.render();
      }
      head.addEventListener("click", function (e) {
        if (e.target.closest("[data-amjd-act]")) return; // header controls don't toggle
        toggle();
      });
      head.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); }
      });
    });

    // header + inline controls — Add Workers opens the Assign Worker
    // modal; everything else is inert chrome → toast
    app.querySelectorAll("[data-amjd-act]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        if (b.getAttribute("data-amjd-act") === "add-workers") { openAssign(); return; }
        V1.toast((b.getAttribute("data-amjd-label") || "This") + " isn’t part of this prototype");
      });
    });

    // copy Job ID
    app.querySelectorAll("[data-amjd-copy]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        try { navigator.clipboard.writeText((state.amJobDetail || {}).guid || ""); } catch (er) {}
        V1.toast("Job ID copied");
      });
    });

    // Read More — reveal the rest of the position description
    var more = app.querySelector("[data-amjd-more]");
    if (more) more.addEventListener("click", function () {
      var extra = app.querySelector(".amjd-desc-extra");
      if (!extra) return;
      var open = !extra.hidden;
      extra.hidden = open;
      more.textContent = open ? "Read More" : "Read Less";
    });

    // page-size — inert
    app.querySelectorAll("[data-amjd-pagesize]").forEach(function (b) {
      b.addEventListener("click", function () { V1.toast("Page size isn’t part of this prototype"); });
    });

    // in-section search — filter that section's table rows in place
    app.querySelectorAll(".jd-acc .cli-search-input").forEach(function (input) {
      var run = function () {
        var body = input.closest(".proto-acc-body");
        if (!body) return;
        var q = input.value.trim().toLowerCase();
        body.querySelectorAll(".cmp-table tbody tr").forEach(function (tr) {
          tr.style.display = (!q || tr.textContent.toLowerCase().indexOf(q) !== -1) ? "" : "none";
        });
      };
      input.addEventListener("input", run);
      var btn = input.parentNode.querySelector("[data-search-btn]");
      if (btn) btn.addEventListener("click", function () { input.focus(); run(); });
    });

    // ---- Assign Worker modal ------------------------------------------
    var awmOverlay = app.querySelector("[data-awm-overlay]");
    if (awmOverlay) {
      if (asn.justOpened) asn.justOpened = false; // entrance motion plays once

      awmOverlay.addEventListener("click", function (e) {
        if (e.target === awmOverlay) closeAssign();
      });

      // search — keeps focus + caret across the re-render each keystroke triggers
      var awmSearch = app.querySelector("#awm-search");
      if (awmSearch) awmSearch.addEventListener("input", function () {
        asn.query = awmSearch.value;
        asn.page = 1;
        var caret = awmSearch.selectionStart;
        V1.render();
        var again = document.querySelector("#awm-search");
        if (again) {
          again.focus();
          try { again.setSelectionRange(caret, caret); } catch (er) {}
        }
      });

      var awmPsize = app.querySelector("#awm-psize");
      if (awmPsize) awmPsize.addEventListener("change", function () {
        asn.psize = parseInt(awmPsize.value, 10) || 10;
        asn.page = 1;
        V1.render();
      });

      app.querySelectorAll("[data-awm-copy]").forEach(function (b) {
        b.addEventListener("click", function () {
          try { navigator.clipboard.writeText(b.getAttribute("data-awm-copy") || ""); } catch (er) {}
          V1.toast((b.getAttribute("data-awm-copylabel") || "Value") + " copied");
        });
      });

      app.querySelectorAll("[data-awm]").forEach(function (b) {
        b.addEventListener("click", function () {
          var a = b.getAttribute("data-awm");
          var j = state.amJobDetail;
          switch (a) {
            case "cancel":
              closeAssign();
              break;
            case "create":
              V1.toast("Create Worker isn’t part of this prototype");
              break;
            case "search-btn": {
              var s = document.querySelector("#awm-search");
              if (s) s.focus();
              break;
            }
            case "toggle": {
              var id = b.getAttribute("data-id");
              if (asn.sel[id]) delete asn.sel[id];
              else if (Object.keys(asn.sel).length < asnOpenCount(j)) asn.sel[id] = true;
              V1.render();
              break;
            }
            case "page": {
              var p = parseInt(b.getAttribute("data-page"), 10);
              var pages = Math.max(1, Math.ceil(asnFiltered(j).length / asn.psize));
              if (p >= 1 && p <= pages && p !== asn.page) { asn.page = p; V1.render(); }
              break;
            }
            case "assign": {
              var names = Object.keys(asn.sel);
              if (!names.length) break;
              var byName = {};
              asnPool(j).forEach(function (w) { byName[w.name] = w; });
              names.forEach(function (nm) {
                var w = byName[nm];
                if (!w) return;
                j.roster.push({
                  first: w.first, last: w.last, tier: w.tier,
                  status: "Booked", start: "N/A", brk: "N/A", end: "N/A",
                  timing: "N/A", rating: "N/A",
                  billRate: j.billStr, pay: j.payStr, other: "$0.00",
                });
              });
              j.filled = (j.filled || 0) + names.length;
              asn.open = false;
              V1.render();
              V1.toast(names.length === 1 ? "1 worker assigned" : names.length + " workers assigned");
              break;
            }
          }
        });
      });
    }
  }

  // Hand the page a prebuilt record directly (the linear demo's future-
  // job beat) — the same state reset as V1.openAgencyJob, but no view
  // change and no render; the caller owns both.
  function setRecord(rec) {
    V1.state.amJobDetail = rec;
    V1.state.amJobAcc = { position: true };
    asn.open = false; asn.sel = {};
  }
  V1.pages.agencyJobDetail = { id: "agency-job-detail", render: render, wire: wire, setRecord: setRecord };
})(window.V1);
