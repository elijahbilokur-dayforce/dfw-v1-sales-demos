// =====================================================================
//  FLEX WORK V1 · pages/job-detail  (IA version: V1)  — v0.65–v0.68
//  ---------------------------------------------------------------------
//  Jobs → Past / Active / Future → booking record detail. Reached by
//  clicking a row in any of the three booking tables (pages/jobs.js →
//  V1.openJob(row, kind)). Rebuilt 1:1 from the production screenshots
//  on the company/agency record vocabulary (.proto-acc / .cmp-*
//  accordion cards), plus job-specific pieces in styles-job-detail.css.
//  The three kinds share one template; they differ in shift/worker
//  status (Finished / Working / Booked), the hero Status chip (1 Pending
//  / In Progress / Booked) and the header controls live bookings keep
//  (Sprint MA 2.0! · Pause MA · Add Gig · Pool · Edit backups).
//
//    Hero — client logo + dayforce Flex Work mark, job identity (title,
//      parent link, Job Name, city, copyable GUID, activation date),
//      Booker / Date stats, fulfillment progress bar + Status chip, and
//      a live location map filling the card's right edge.
//    "Only preferred staff" info banner (when the booking is restricted).
//    Sections (all collapsed by default): Job Details (Rosters button,
//      receipt/invoice/gross/bill field grid with Add Promo Code /
//      Assign Payouts links) · the position roster ("1 x Kitchen Support
//      (Solid) …" with search, scrollable shift table, Attire / Special
//      instructions / Responsibilities boxes) · Accreditations (General
//      / position tabs) · Managers (searchable, paginated, striped
//      table) · Team Chat (worker thread) · Comments (composer) · Logs.
//
//  Registers window.V1.pages.jobDetail + the V1.openJob(row) helper.
//  Loaded AFTER core.js + pages/jobs.js.
// =====================================================================
(function (V1) {
  "use strict";
  var ico = V1.ico, esc = V1.escapeHtml;

  // ---- module view state (reset by V1.openJob) -------------------------
  var accTab = 0;       // Accreditations tab: 0 = General, 1 = position
  var managersPage = 1; // Managers table pager

  // ============================================================
  //  Deterministic helpers (stable fake data per booking row)
  // ============================================================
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

  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  // last mm/dd/yyyy in a (possibly ranged) date string
  function endDate(dateStr) {
    var m = String(dateStr).match(/(\d{1,2})\/(\d{1,2})\/(\d{4})\s*$/);
    if (!m) return String(dateStr);
    var s = String(dateStr).split(" - ");
    if (s.length > 1) {
      var em = s[1].match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
      if (em) return em[1] + "/" + em[2] + "/" + em[3];
    }
    return m[1] + "/" + m[2] + "/" + m[3];
  }
  function dateLong(mdY) {
    var m = mdY.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (!m) return mdY;
    return MONTHS[parseInt(m[1], 10) - 1] + " " + m[2] + ", " + m[3];
  }
  function money(n) {
    return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  // ============================================================
  //  Reference data — full addresses + cities for the Past units
  //  (the list rows carry truncated locations).
  // ============================================================
  var ADDR = {
    "Teachers College (Columbia)": ["525 West 120th Street, New York, NY 10027", "New York, USA"],
    "Ferris Booth Commons (Columbia)": ["2920 Broadway, New York, NY 10027", "New York, USA"],
    "Lírica Restaurant at Sable Hotel (Navy…": ["900 East Grand Avenue, Chicago, IL 60611", "Chicago, USA"],
    "Jose Andres Group": ["1185 Broadway, New York, NY 10001", "New York, USA"],
    "Blu Aubergine": ["873 Broadway, New York, NY 10010", "New York, USA"],
    "Arlo Hotel Williamsburg": ["96 Wythe Avenue, Brooklyn, NY 11249", "Brooklyn, USA"],
    "Business School Catering (Columbia)": ["665 West 130th Street, New York, NY 10027", "New York, USA"],
    "Virginia Crossings Hotel & Conference …": ["1000 Virginia Center Parkway, Glen Allen, VA 23060", "Glen Allen, USA"],
  };

  var BOOKERS = ["Rowan Bartholemew", "Anna Alarcon", "Brian Bonanno", "Elda Binet", "Aviva Gibbs"];
  var ACTIVATIONS = ["11/12/2018", "03/04/2021", "08/19/2019", "05/02/2022", "09/27/2017"];
  var POSITIONS = ["Server (Solid)", "Prep Cook (Solid)", "Kitchen Support (Solid)", "Bartender (Solid)"];
  var TIMES = [
    { label: "07:00 AM – 03:00 PM (EDT)", start: "07:00 AM", end: "03:00 PM", hours: 8 },
    { label: "08:00 AM – 04:00 PM (EDT)", start: "08:00 AM", end: "04:00 PM", hours: 8 },
    { label: "10:00 AM – 02:00 PM (EDT)", start: "10:00 AM", end: "02:00 PM", hours: 4 },
    { label: "03:00 PM – 11:00 PM (EDT)", start: "03:00 PM", end: "11:00 PM", hours: 8 },
  ];
  var WORKERS = [
    ["Antonia", "Earl"], ["Marcus", "Webb"], ["Dina", "Rosario"], ["Theo", "Lindgren"],
    ["Keisha", "Bryant"], ["Omar", "Haddad"], ["Lucy", "Tran"], ["Rafael", "Quintero"],
  ];
  var TIERS = ["Solid", "Rising Star", "New"];

  // Managers roster — the client's booker directory (page 1 mirrors the
  // production reference; page 2 fills out the 17 entries).
  var MGRS = [
    ["Anna Alarcon", "aalarcon@movedtrevor.org", "+1 917-208-4416"],
    ["Aviva Gibbs", "aviva+tdse@ctyfs.com", "+19174952218"],
    ["Brian Bonanno", "brian@ctyfs.com", "+1 973-216-8842"],
    ["Brian Bonanno", "brian+tdse@ctyfs.com", "+19732932188"],
    ["Deleted Manager", "deletedmanager+5a4edc87-e5f3-4c51-a8c3-0faa1988e012@jjj.work", "+1 234-567-8900"],
    ["Deleted Manager", "deletedmanager+1901a965-95bc-465c-86b3-7d748eaabf15@jjj.work", "+1 234-567-8900"],
    ["Deleted Manager", "deletedmanager+dad456f5-f54b-41a9-a17d-643b3259b88a@jjj.work", "+1 234-567-8900"],
    ["Deleted Manager", "deletedmanager+d328030c-08e8-4dc4-b400-84d37dd0533c@jjj.work", "+1 234-567-8900"],
    ["Deleted Manager", "deletedmanager+cff029f1-b7f7-43dd-b9c9-281dba149bb6@jjj.work", "+1 234-567-8900"],
    ["Elda Binet", "elda@ctyfs.com", "+1 646-255-9101"],
    ["Gail Horowitz", "gail@ctyfs.com", "+1 917-444-2210"],
    ["Jenna Park", "jenna+tdse@ctyfs.com", "+1 347-820-1147"],
    ["Luis Maldonado", "luis@ctyfs.com", "+1 646-902-3358"],
    ["Mariel Stein", "mariel+tdse@ctyfs.com", "+1 917-365-7782"],
    ["Noah Berg", "noah@ctyfs.com", "+1 718-552-0936"],
    ["Priya Raman", "priya+tdse@ctyfs.com", "+1 929-301-4475"],
    ["Sam Ottley", "sam@ctyfs.com", "+1 212-688-5520"],
  ];
  var MGRS_PAGE = 10;

  // ============================================================
  //  Build a job-detail record from a Past list row
  // ============================================================
  function canonical() {
    return {
      key: "trevor",
      kind: "past",
      title: "Trevor Day School East - (Cater To You)",
      parent: "Cater To You",
      jobName: "Antonia",
      city: "New York, USA",
      guid: "53521880-a1ca-4cc7-b2f1-8d40e6a92c31",
      activation: "11/12/2018",
      booker: "Rowan Bartholemew",
      date: "06/09/2026",
      address: "312 East 95th Street, New York, NY 10128",
      pct: 100, statusText: "1 Pending",
      receipt: "JOB-ED13-913B", gross: "$135.17",
      onlyPreferred: true,
      posCount: 1, posName: "Kitchen Support (Solid)",
      posTime: "10:00 AM – 02:00 PM (EDT)", posStart: "10:00 AM",
      attire: "WHITE CHEF COAT: full long sleeve, (no school or company logos), BLACK KITCHEN PANTS: solid black, BLACK NON-SLIP KITCHEN SHOES: spill resistant",
      roster: [{ first: "Antonia", last: "Earl", tier: "Solid", status: "Working", start: "10:50 AM",
        lst: "N/A", end: "N/A", brk: "0 mins", timing: "1hr Late", payment: "Standard",
        other: "$0.00", gross: "$78.00", rating: "N/A" }],
    };
  }

  function derive(row, kind) {
    if (kind === "past" && String(row.unit).indexOf("Trevor Day School East") === 0) return canonical();
    var h = hashStr(row.unit + "|" + row.date);
    var a = ADDR[row.unit] || [String(row.loc).replace(/…$/, ""), "New York, USA"];

    var filled = 0, needed = 0;
    (row.fill || []).forEach(function (b) {
      var p = String(b[1]).split("/");
      filled += parseInt(p[0], 10) || 0; needed += parseInt(p[1], 10) || 0;
    });
    if (needed < 1) needed = 1;
    var unfilled = Math.max(0, needed - filled);

    var t = TIMES[h % TIMES.length];
    var posName = POSITIONS[(h >>> 3) % POSITIONS.length];
    var rate = 18 + (h % 7);           // $18–24/hr
    var count = Math.min(Math.max(filled, 1), 6);
    var roster = [];
    for (var i = 0; i < count; i++) {
      var w = WORKERS[(h + i * 3) % WORKERS.length];
      var late = (h + i) % 5 === 0;
      var r = {
        first: w[0], last: w[1],
        tier: TIERS[(h + i) % TIERS.length],
        lst: "N/A", payment: "Standard", other: "$0.00", rating: "N/A",
      };
      if (kind === "future") {
        // booked, nothing worked yet
        r.status = "Booked"; r.start = "N/A"; r.end = "N/A"; r.brk = "N/A";
        r.timing = "N/A"; r.gross = "$0.00";
      } else if (kind === "active") {
        // on shift right now
        r.status = "Working";
        r.start = late ? "15m past " + t.start : t.start;
        r.end = "N/A"; r.brk = "0 mins";
        r.timing = late ? "15m Late" : "On Time";
        r.gross = money(t.hours * rate);
      } else {
        // past — shift complete
        r.status = "Finished";
        r.start = late ? "15m past " + t.start : t.start;
        r.end = t.end; r.brk = t.hours >= 8 ? "30 mins" : "0 mins";
        r.timing = late ? "15m Late" : "On Time";
        r.gross = money(t.hours * rate);
      }
      roster.push(r);
    }

    var statusText = unfilled > 0
      ? unfilled + " Unfulfilled"
      : (kind === "future" ? "Booked" : (kind === "active" ? "In Progress" : "1 Pending"));

    var grossN = needed * t.hours * rate * 1.7 + (h % 97) / 100; // billed w/ markup
    var parent = null;
    var pm = String(row.unit).match(/\(([^)]+)\)/);
    if (pm && pm[1].indexOf("…") === -1) parent = pm[1] === "Columbia" ? "Columbia University" : pm[1];

    return {
      key: "generic",
      kind: kind,
      title: row.unit,
      parent: parent,
      jobName: row.alt || "N/A",
      city: a[1],
      guid: guidFor(row.unit),
      activation: ACTIVATIONS[h % ACTIVATIONS.length],
      booker: BOOKERS[(h >>> 2) % BOOKERS.length],
      date: endDate(row.date),
      address: a[0],
      pct: Math.min(100, Math.round((filled / needed) * 100)),
      statusText: statusText,
      receipt: "JOB-" + ("000" + (h % 65536).toString(16)).slice(-4).toUpperCase() +
        "-" + ("000" + ((h >>> 7) % 65536).toString(16)).slice(-4).toUpperCase(),
      gross: money(grossN),
      onlyPreferred: false,
      posCount: needed, posName: posName,
      posTime: t.label, posStart: t.start,
      attire: "BLACK BUTTON-DOWN SHIRT: long sleeve, pressed, BLACK DRESS PANTS: no jeans, BLACK NON-SLIP SHOES: closed toe",
      roster: roster,
    };
  }

  // Open the job record (called from the Past / Active / Future tables and
  // the Jobs Requiring Attention list, which opens the future record with
  // its own breadcrumb root).
  V1.openJob = function (row, kind, crumbRoot) {
    accTab = 0; managersPage = 1;
    V1.state.jobDetail = derive(row, kind || "past");
    if (crumbRoot) V1.state.jobDetail.crumbRoot = crumbRoot;
    V1.state.jobAcc = {};
    V1.render();
  };

  // ============================================================
  //  Fragments
  // ============================================================
  function initials(first, last) { return (first[0] || "") + (last[0] || ""); }

  function searchBox(label) {
    return '<div class="cli-search">' +
        '<input class="cli-search-input" type="text" placeholder="Search" aria-label="' + esc(label) + '" />' +
        '<button class="cli-search-btn" data-search-btn aria-label="Search">' + ico("Search") + '</button>' +
      '</div>';
  }

  function th(label, sortable) {
    return '<th><span class="fw-th"><span class="fw-th-label">' + esc(label) + '</span>' +
      (sortable ? ico("Sort", "fw-sort") : "") + '</span></th>';
  }

  function showSelect() {
    return '<div class="fw-table__show"><span>Show</span>' +
      '<span class="fw-select" data-jd-pagesize tabindex="0" role="button">10' + ico("ChevronDown") + '</span>' +
      '<span>entries</span></div>';
  }

  // ---------- Hero ------------------------------------------------------
  function heroLogo() {
    return '<div class="jd-hero-logo">' +
        '<div class="cmp-hero-avatar">NO PHOTO</div>' +
      '</div>';
  }

  function hero(j) {
    var parentHtml = j.parent
      ? '<button class="jd-parent" data-jd-act="parent" data-jd-label="' + esc(j.parent) + '">' +
          esc(j.parent) + '<i class="proto-fa jd-parent-caret" aria-hidden="true">' + V1.FA.CaretRight + '</i></button>'
      : "";
    return '<div class="proto-card jd-hero">' +
      '<div class="jd-hero-main">' +
        heroLogo() +
        '<div class="jd-hero-body">' +
          '<h2 class="jd-title">' + esc(j.title) + '</h2>' +
          parentHtml +
          '<div class="jd-hero-cols">' +
            '<div class="jd-hero-id">' +
              '<div class="jd-line"><span class="k-strong">Job Name:</span> ' + esc(j.jobName) + '</div>' +
              '<div class="jd-line jd-line--muted">' + esc(j.city) + '</div>' +
              '<div class="jd-line"><span class="jd-k">GUID:</span> <span class="mono" title="' + esc(j.guid) + '">' + esc(guidShort(j.guid)) + '</span>' +
                '<button class="proto-copy" data-jd-copy aria-label="Copy GUID">' + ico("Copy") + '</button></div>' +
              '<div class="jd-line"><span class="jd-k">Activation date:</span> <b>' + esc(j.activation) + '</b></div>' +
            '</div>' +
            '<div class="jd-hero-meta">' +
              '<div class="jd-meta-row">' +
                '<div class="jd-meta"><span class="v">' + esc(j.booker) + '</span><span class="l">Booker</span></div>' +
                '<div class="jd-meta"><span class="v">' + esc(dateLong(j.date)) + '</span><span class="l">Date</span></div>' +
              '</div>' +
              '<div class="jd-bar"><div class="jd-bar-fill" style="width:' + j.pct + '%"></div></div>' +
              '<div class="jd-meta-foot">' +
                '<span class="jd-fulfilled">' + j.pct + '% Fulfilled</span>' +
                '<span class="jd-status"><b>Status:</b>&nbsp;' + esc(j.statusText) + '</span>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="jd-hero-map">' +
        '<iframe class="jd-map-frame" title="Job location map" loading="lazy" ' +
          'referrerpolicy="no-referrer-when-downgrade" ' +
          'src="https://maps.google.com/maps?q=' + encodeURIComponent(j.address) + '&z=16&output=embed"></iframe>' +
      '</div>' +
    '</div>';
  }

  function banner(j) {
    if (!j.onlyPreferred) return "";
    return '<div class="jd-banner">' +
      ico("Information", "jd-banner-ico") +
      '<span>Only preferred staff are invited to this booking. This may impact job fulfillment</span>' +
    '</div>';
  }

  // ---------- Section bodies -------------------------------------------
  function detailsBody(j) {
    function f(k, v) {
      return '<div class="cmp-field"><div class="cmp-f-k">' + esc(k) + '</div>' +
        '<div class="cmp-f-v">' + v + '</div></div>';
    }
    function link(label, act) {
      return '<button class="jd-link" data-jd-act="' + act + '" data-jd-label="' + esc(label) + '">' + esc(label) + '</button>';
    }
    return '<div class="cmp-fields jd-fields">' +
      f("Receipt #", esc(j.receipt)) +
      f("Invoice(s)", "N/A") +
      f("Date", esc(j.date)) +
      f("Address", esc(j.address)) +
      f("Gross", esc(j.gross)) +
      f("Priority", "$0.00") +
      f("Discount", "$0.00") +
      f("Credit", "$0.00") +
      f("Bill", esc(j.gross)) +
      f("Promo Code", link("Add Promo Code", "promo")) +
      f("Other Payouts", link("Assign Payouts", "payouts")) +
      f("Labor Pool", "N/A") +
    '</div>';
  }

  function rosterTable(j) {
    var head = '<tr><th><span class="fw-th"><span class="fw-th-label">#</span></span></th>' +
      th("First Name", true) + th("Last Name", true) + th("Tier", true) + th("Status", true) +
      th("Start") + th("LST") + th("End") + th("Break") + th("Timing") +
      th("Payment") + th("Other Pay") + th("Gross Pay") + th("Rating") +
      '<th class="jd-c-menu"><button class="jd-menu" data-jd-act="columns" data-jd-label="Column options" aria-label="Column options">' + ico("Ellipsis") + '</button></th></tr>';
    var body = j.roster.map(function (w, i) {
      return '<tr>' +
        '<td>' + (i + 1) + '</td>' +
        '<td><span class="jd-name-cell"><span class="jd-avatar">' + esc(initials(w.first, w.last)) + '</span>' + esc(w.first) + '</span></td>' +
        '<td>' + esc(w.last) + '</td>' +
        '<td>' + esc(w.tier) + '</td>' +
        '<td>' + esc(w.status) + '</td>' +
        '<td>' + esc(w.start) + '</td>' +
        '<td>' + esc(w.lst) + '</td>' +
        '<td>' + esc(w.end) + '</td>' +
        '<td>' + esc(w.brk) + '</td>' +
        '<td>' + esc(w.timing) + '</td>' +
        '<td>' + esc(w.payment) + '</td>' +
        '<td>' + esc(w.other) + '</td>' +
        '<td>' + esc(w.gross) + '</td>' +
        '<td>' + esc(w.rating) + '</td>' +
        '<td class="jd-c-menu"><button class="jd-menu" data-jd-act="shift-menu" data-jd-label="Shift actions" aria-label="Shift actions">' + ico("Ellipsis") + '</button></td>' +
      '</tr>';
    }).join("");
    var n = j.roster.length;
    return '<div class="cmp-tablewrap jd-rosterwrap"><table class="fw-table cli-table cmp-table jd-table">' +
        '<thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>' +
      '<div class="cmp-foot"><span class="fw-table__records">Showing 1 to ' + n + ' of ' + n + ' entries</span>' +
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
      '<div class="jd-boxes">' +
        box("Attire", j.attire) +
        box("Special instructions", "") +
        box("Responsibilities", "") +
      '</div>';
  }

  function accredBody(j) {
    var tabs = '<div class="jd-tabs">' +
      '<button class="jd-tab' + (accTab === 0 ? " active" : "") + '" data-jdtab="0">General</button>' +
      '<button class="jd-tab' + (accTab === 1 ? " active" : "") + '" data-jdtab="1">' + esc(j.posName) + '</button>' +
    '</div>';
    var content = accTab === 0
      ? '<div class="jd-acc-group"><div class="jd-acc-label">Optional</div>' +
          '<div class="jd-acc-item">Background Check - Enterprise ' + ico("Information", "jd-info") + '</div></div>'
      : '<div class="jd-acc-group"><div class="jd-acc-label">Required</div>' +
          '<div class="jd-acc-item">Food Protection Certificate ' + ico("Information", "jd-info") + '</div></div>';
    return tabs + content;
  }

  function managersBody() {
    var total = MGRS.length;
    var from = (managersPage - 1) * MGRS_PAGE;
    var to = Math.min(from + MGRS_PAGE, total);
    var rows = MGRS.slice(from, to).map(function (m) {
      return '<tr><td>No</td><td>No</td><td>No</td>' +
        '<td>' + esc(m[0]) + '</td><td>' + esc(m[1]) + '</td><td>' + esc(m[2]) + '</td></tr>';
    }).join("");
    var head = '<tr>' + th("Booker", true) + th("Primary Contact", true) +
      th("Show contact to Talent", true) + th("Full Name", true) + th("Email", true) +
      th("Phone Number", true) + '</tr>';
    var pages = [1, 2].map(function (n) {
      return '<button class="fw-pg' + (n === managersPage ? " active" : "") + '" data-jdmpage="' + n + '">' + n + '</button>';
    }).join("");
    return searchBox("Managers") +
      '<div class="cmp-tablewrap"><table class="fw-table cli-table cmp-table jd-table jd-table--striped">' +
        '<thead>' + head + '</thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="cmp-foot jd-mgr-foot">' +
        '<span class="fw-table__records">Showing ' + (from + 1) + ' to ' + to + ' of ' + total + ' entries</span>' +
        '<div class="fw-pagination">' +
          '<button class="fw-pg-icon' + (managersPage === 1 ? " disabled" : "") + '" data-jdmpage="' + (managersPage - 1) + '" aria-label="Previous page">' + ico("ChevronLeft") + '</button>' +
          pages +
          '<button class="fw-pg-icon' + (managersPage === 2 ? " disabled" : "") + '" data-jdmpage="' + (managersPage + 1) + '" aria-label="Next page">' + ico("ChevronRight") + '</button>' +
        '</div>' +
        showSelect() +
      '</div>';
  }

  function chatBody(j) {
    var w = j.roster[0];
    var name = w.first + " " + w.last;
    var msgs = j.kind === "future"
      ? [
          { time: "04:12 PM", text: "Hi! Is there a dress code beyond the listed attire?" },
          { time: "04:15 PM", text: "Also, which entrance should I use when I arrive?" },
        ]
      : [
          { time: "09:52 AM", text: "Good morning I’m lost fining my way to the job" },
          { time: "09:53 AM", text: "I took the wrong letter train I’m going to be late" },
        ];
    return '<div class="jd-chat">' + msgs.map(function (m) {
      return '<div class="jd-msg">' +
        '<span class="jd-msg-avatar">' + esc(initials(w.first, w.last)) + '</span>' +
        '<div class="jd-msg-meta">' +
          '<div class="jd-msg-name">' + esc(name) + '</div>' +
          '<div class="jd-msg-sub">Worker</div>' +
          '<div class="jd-msg-sub">' + esc(j.date) + ' ' + esc(m.time) + '</div>' +
        '</div>' +
        '<div class="jd-msg-text">' + esc(m.text) + '</div>' +
      '</div>';
    }).join("") + '</div>';
  }

  function commentsBody() {
    return '<div class="cmp-comments-list"><div class="cmp-comments-empty">No messages to display</div></div>' +
      '<div class="cmp-comment-label">Comment</div>' +
      '<textarea class="cmp-comment-area" placeholder="Type Something"></textarea>' +
      '<div class="cmp-comment-actions">' +
        '<button class="proto-btn proto-btn--primary cmp-comment-submit" disabled>Submit</button>' +
      '</div>';
  }

  function logsBody(j) {
    var w = j.roster[0], wname = w.first + " " + w.last;
    var logs = [];
    if (j.kind === "past") {
      logs.push({ time: [j.date, "02:11 PM"], action: "Timesheet Pending Approval", user: "System",
        meta: [["Worker", wname], ["Position", j.posName], ["Gross Pay", w.gross]] });
    }
    if (j.kind !== "future") {
      logs.push({ time: [j.date, w.start.replace(/^15m past /, "")], action: "Worker Checked In", user: wname,
        meta: [["Scheduled", j.posStart], ["Actual", w.start], ["Timing", w.timing]] });
    }
    logs.push(
      { time: [j.date, "06:14 AM"], action: "Shift Accepted", user: wname,
        meta: [["Position", j.posName], ["Tier", w.tier]] },
      { time: [j.date, "05:02 AM"], action: "Job Created", user: j.booker,
        meta: [["ID", j.guid], ["Source", "Booker"], ["Only Preferred Staff", j.onlyPreferred ? "true" : "false"]] }
    );
    var cols = '<tr>' + th("Time", true) + th("Action") + th("User", true) + th("Meta", true) + '</tr>';
    var rows = logs.map(function (l) {
      var meta = '<ul class="cmp-meta-list">' + l.meta.map(function (m) {
        return '<li><b>' + esc(m[0]) + ':</b> ' + esc(m[1]) + '</li>';
      }).join("") + '</ul>';
      return '<tr><td class="cmp-time-cell"><span class="cmp-log-time">' + esc(l.time[0]) + '<br>' + esc(l.time[1]) + '</span></td>' +
        '<td>' + esc(l.action) + '</td><td>' + esc(l.user) + '</td>' +
        '<td class="cmp-meta-cell">' + meta + '</td></tr>';
    }).join("");
    return searchBox("Logs") +
      '<div class="cli-filters"><button class="cli-pill" data-filter="Action">Action</button>' +
        '<button class="cli-pill" data-filter="User">User</button></div>' +
      '<div class="cmp-tablewrap"><table class="fw-table cli-table cmp-table cmp-logs">' +
        '<thead>' + cols + '</thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="cmp-foot"><span class="fw-table__records">Showing 1 to ' + logs.length + ' of ' + logs.length + ' entries</span>' +
        showSelect() + '</div>';
  }

  // ---------- Sections --------------------------------------------------
  function pillBtn(label, icon, act) {
    return '<button class="proto-btn proto-btn--primary cmp-add" data-jd-act="' + act + '" data-jd-label="' + esc(label) + '">' +
      ico(icon) + '<span>' + esc(label) + '</span></button>';
  }
  function greenBtn(label, icon, act) {
    return '<button class="cmp-edit" data-jd-act="' + act + '" data-jd-label="' + esc(label) + '">' +
      ico(icon, "cmp-edit-ico") + '<span>' + esc(label) + '</span></button>';
  }

  function sections(j) {
    var prefBadge = j.onlyPreferred
      ? '<span class="jd-pref-badge">' + ico("CheckCircle", "jd-pref-ico") + 'Only preferred staff</span>'
      : "";
    var live = j.kind === "active" || j.kind === "future";
    // Job Details header actions — live bookings carry the MA / gig controls
    var jdActions = pillBtn("Rosters", "Retweet", "rosters");
    if (live) {
      jdActions += pillBtn("Sprint MA 2.0!", "Wrench", "sprint-ma") +
        pillBtn("Pause MA", "CirclePause", "pause-ma") +
        pillBtn("Add Gig", "CirclePlus", "add-gig") +
        greenBtn("Edit", "EditPencil", "edit-job");
    }
    // Position header actions — live bookings are still editable
    var posActions = live
      ? greenBtn("Pool", "CirclePlus", "pool") + greenBtn("Edit", "EditPencil", "edit") + greenBtn("Edit backups", "EditPencil", "edit-backups")
      : greenBtn("Edit", "EditPencil", "edit");
    return [
      { id: "details", icon: "Clipboard",
        titleHtml: '<span class="jd-title-text">Job Details</span>' + prefBadge,
        actions: jdActions,
        body: detailsBody(j) },
      { id: "position", icon: "ClipboardPerson",
        titleHtml: '<span class="jd-title-text">' + esc(j.posCount + " x  " + j.posName + " " + j.posTime) + '</span>',
        actions: posActions,
        body: positionBody(j) },
      { id: "accred",   icon: "Award",    titleHtml: '<span class="jd-title-text">Accreditations</span>', body: accredBody(j) },
      { id: "managers", icon: "ListAlt",  titleHtml: '<span class="jd-title-text">Managers</span>',       body: managersBody() },
      { id: "chat",     icon: "Comments", titleHtml: '<span class="jd-title-text">Team Chat</span>',      body: chatBody(j) },
      { id: "comments", icon: "Comments", titleHtml: '<span class="jd-title-text">Comments</span>',       body: commentsBody() },
      { id: "logs",     icon: "ListAlt",  titleHtml: '<span class="jd-title-text">Logs</span>',           body: logsBody(j) },
    ];
  }

  // ============================================================
  //  Render + wire
  // ============================================================
  var CRUMB_ROOT = { past: "Jobs - Past", active: "Jobs - Active", future: "Jobs - Future" };
  var KIND_LABEL = { past: "Past", active: "Active", future: "Future" };

  function render() {
    var j = V1.state.jobDetail;
    var acc = V1.state.jobAcc || (V1.state.jobAcc = {});

    var accHtml = sections(j).map(function (s) {
      return '<div class="proto-acc-item' + (acc[s.id] ? " is-open" : "") + '" data-acc="' + s.id + '">' +
        '<div class="proto-acc-head cmp-acc-head" data-acctoggle="' + s.id + '" role="button" tabindex="0">' +
          ico(s.icon, "lead") +
          '<span class="proto-acc-title jd-acc-title">' + s.titleHtml + '</span>' +
          (s.actions ? '<span class="cmp-acc-action">' + s.actions + '</span>' : "") +
          '<span class="proto-acc-chev proto-ico" data-icon="ChevronDown"></span>' +
        '</div>' +
        '<div class="proto-acc-body">' + s.body + '</div>' +
      '</div>';
    }).join("");

    return '<div class="jd-page" data-screen-label="' + (KIND_LABEL[j.kind] || "Past") + ' Job Detail">' +
      V1.crumb([{ label: j.crumbRoot || CRUMB_ROOT[j.kind] || "Jobs - Past", act: "job-back" }, { label: j.title }]) +
      hero(j) +
      banner(j) +
      '<div class="proto-acc cmp-acc jd-acc">' + accHtml + '</div>' +
    '</div>';
  }

  function wire(app) {
    var state = V1.state;

    // section toggles (open state persists across re-renders)
    app.querySelectorAll("[data-acctoggle]").forEach(function (head) {
      function toggle() {
        var id = head.getAttribute("data-acctoggle");
        state.jobAcc[id] = !state.jobAcc[id];
        V1.render();
      }
      head.addEventListener("click", function (e) {
        if (e.target.closest("[data-jd-act]")) return; // header controls don't toggle
        toggle();
      });
      head.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); }
      });
    });

    // header + inline controls — inert chrome → toast
    app.querySelectorAll("[data-jd-act]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        var act = b.getAttribute("data-jd-act");
        var label = b.getAttribute("data-jd-label") || "";
        if (act === "parent") { V1.toast(label + " detail isn’t part of this prototype"); return; }
        V1.toast(label + " isn’t part of this prototype");
      });
    });

    // copy GUID
    app.querySelectorAll("[data-jd-copy]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        try { navigator.clipboard.writeText((state.jobDetail || {}).guid || ""); } catch (er) {}
        V1.toast("GUID copied");
      });
    });

    // Accreditations tabs
    app.querySelectorAll("[data-jdtab]").forEach(function (b) {
      b.addEventListener("click", function () {
        accTab = parseInt(b.getAttribute("data-jdtab"), 10) || 0;
        V1.render();
      });
    });

    // Managers pager
    app.querySelectorAll("[data-jdmpage]").forEach(function (b) {
      b.addEventListener("click", function () {
        var n = parseInt(b.getAttribute("data-jdmpage"), 10);
        if (!n || n < 1 || n > Math.ceil(MGRS.length / MGRS_PAGE) || n === managersPage) return;
        managersPage = n;
        V1.render();
      });
    });

    // page-size + filter chips — inert
    app.querySelectorAll("[data-jd-pagesize]").forEach(function (b) {
      b.addEventListener("click", function () { V1.toast("Page size isn’t part of this prototype"); });
    });
    app.querySelectorAll(".jd-acc [data-filter]").forEach(function (b) {
      b.addEventListener("click", function () {
        V1.toast(b.getAttribute("data-filter") + " filter isn’t part of this prototype");
      });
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

  // hashStr / guidFor / endDate are shared with the Agency Member job
  // record (pages/agency-job-detail.js).
  V1.pages.jobDetail = { id: "jobDetail", render: render, wire: wire,
    hashStr: hashStr, guidFor: guidFor, endDate: endDate };
})(window.V1);
