// =====================================================================
//  FLEX WORK V1 · pages/linear-extras  (linear demo only)
//  ---------------------------------------------------------------------
//  Demo-only page modules + the shared demo-booking plan, loaded ONLY by
//  Linear Demo.html (never by index.html). Two pages that have no
//  baseline equivalent — the post-submit shift-invitation email the
//  agency receives (chrome-less stage) and the agency portal's future
//  job record (the baseline agency job detail page fed a demo-built
//  record; assigning the demo worker advances the beat) — plus
//  V1.linearDemo, the single source of truth for the booking the
//  walkthrough creates.
//
//  The plan is CAPTURED, not scripted: when the manager clicks Confirm
//  on step 5, the demo snapshots the Book Now form exactly as entered
//  (job name, address, days, staff rows, Select Staff picks) and every
//  later beat — req live, agency portal, worker phone — renders THAT
//  booking. Until a booking is confirmed (or after an org / region
//  switch invalidates the capture) the plan falls back to a default
//  derived from the active org's spine.
//
//  Web-app surfaces: Flex Work V1 design system only (proto-* cards,
//  pill buttons, inv-status pills, V1 tokens). Loaded with the page
//  modules, BEFORE linear-demo.js.
// =====================================================================
window.V1 = window.V1 || {};
(function (V1) {
  "use strict";
  var ico = V1.ico, esc = V1.escapeHtml;

  function sym() { return (V1.csym && V1.csym()) || "$"; }
  function money(n) { return sym() + n.toFixed(2); }
  function initialsOf(nm) {
    return String(nm).split(/\s+/).map(function (w) { return w[0]; }).slice(0, 2).join("").toUpperCase();
  }
  // Dates render in the ACTIVE region's convention (en-US / en-GB / en-AU).
  function locale() { return ((V1.country && V1.country().currency) || {}).locale || "en-US"; }
  function fmtLong(d) { return d.toLocaleDateString(locale(), { weekday: "long", month: "long", day: "numeric", year: "numeric" }); }
  function fmtShort(d) { return d.toLocaleDateString(locale(), { weekday: "short", month: "short", day: "numeric" }); }

  // "9:00 AM" / "5:00 PM" → shift length in hours (overnight-safe).
  function parseTime(t) {
    var m = /^\s*(\d{1,2}):(\d{2})\s*(AM|PM)\s*$/i.exec(t || "");
    if (!m) return NaN;
    var h = parseInt(m[1], 10) % 12;
    if (/pm/i.test(m[3])) h += 12;
    return h * 60 + parseInt(m[2], 10);
  }
  function hoursBetween(start, finish) {
    var a = parseTime(start), b = parseTime(finish);
    if (isNaN(a) || isNaN(b)) return 8;
    var mins = b - a;
    if (mins <= 0) mins += 1440;
    return mins / 60;
  }

  // The default demo shift when nothing is captured yet: the first
  // Friday of next month — never stale, always selectable on Book Now.
  function shiftDate() {
    var now = new Date();
    var d = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    d.setDate(d.getDate() + ((5 - d.getDay() + 7) % 7));
    return d;
  }

  // Rates follow the spine's contracted bill / pay; other positions on
  // the req carry the rate card's next band.
  function billFor(pos) {
    var sp = V1.org().spine;
    return pos === sp.position ? sp.bill : Math.round(sp.bill * 1.14 * 4) / 4;
  }
  function payFor(pos) {
    var sp = V1.org().spine;
    return pos === sp.position ? sp.pay : Math.round(sp.pay * 1.14 * 4) / 4;
  }

  // ============================================================
  //  The demo cast — fixed names + photos for the walkthrough's four
  //  personas, constant across org / region switches. The active org's
  //  generated spine names are rewritten IN PLACE at load (page modules
  //  hold references to these arrays / objects), so every surface —
  //  greeting, activity feed, rosters, contacts, phone — tells the
  //  same story with the same people.
  // ============================================================
  var CAST = {
    admin:   { name: "Dana Park",     avatar: "vendor/avatars/dana-park.jpg" },
    manager: { name: "Marcus Lee",    avatar: "vendor/avatars/marcus-lee.jpg" },
    agency:  { name: "Marco Alvarez", avatar: "vendor/avatars/marco-alvarez.jpg" },
    worker:  { name: "Maya Lin",      avatar: "vendor/avatars/miya-lin.jpg" },
  };
  (function castOrg() {
    var org = V1.org && V1.org();
    if (!org || !org.spine) return;
    var sp = org.spine;
    var renames = [[sp.worker, CAST.worker.name], [sp.manager, CAST.manager.name], [sp.agencyContact, CAST.agency.name]];
    function fix(text) {
      var s = String(text);
      renames.forEach(function (rn) {
        if (!rn[0] || rn[0] === rn[1]) return;
        s = s.split(rn[0]).join(rn[1]);
        // the one bare-first-name usage: "Awaiting <First>’s response"
        s = s.split(rn[0].split(/\s+/)[0] + "’").join(rn[1].split(/\s+/)[0] + "’");
      });
      return s;
    }
    sp.worker = CAST.worker.name;
    sp.manager = CAST.manager.name;
    sp.agencyContact = CAST.agency.name;
    // The spine worker's roster record (checkout Step 2 + agency bench).
    var wf = CAST.worker.name.split(/\s+/);
    (org.talent || []).forEach(function (t) {
      if (t.first + " " + t.last === renames[0][0]) { t.first = wf[0]; t.last = wf.slice(1).join(" "); }
    });
    // Manager pool (booking contact select, clock-out banner).
    var mgrs = (org.bookNow && org.bookNow.managers) || [];
    for (var mi = 0; mi < mgrs.length; mi++) if (mgrs[mi] === renames[1][0]) mgrs[mi] = CAST.manager.name;
    // Agency roster contact + email (step 2 list, agency record).
    var ag0 = org.agencies && org.agencies.active && org.agencies.active[0];
    if (ag0) {
      ag0.contact = CAST.agency.name;
      var dom = String(ag0.email || sp.agencyEmail || "agency.com").split("@")[1];
      var af = CAST.agency.name.split(/\s+/);
      ag0.email = (af[0][0] + af.slice(1).join("")).toLowerCase() + "@" + dom;
      sp.agencyEmail = ag0.email;
    }
    // Baked story texts — the manager's Recent Activity feed and the
    // agency record's comments + logs.
    ((org.manager && org.manager.activity) || []).forEach(function (a) { a.text = fix(a.text); });
    var ap = org.agencyProfile;
    if (ap) {
      (ap.comments || []).forEach(function (c) { c.text = fix(c.text); c.author = fix(c.author); c.initials = initialsOf(c.author); });
      (ap.logs || []).forEach(function (l) { l.user = fix(l.user); });
    }
  })();

  // ---- The captured booking (step 5 Confirm) --------------------------
  // Stamped with org + region so a switch (which regenerates the whole
  // dataset) invalidates it; survives the switch-reload otherwise.
  var CAP_KEY = "flexwork-linear-booking-v2";
  var captured = (function () {
    try {
      var c = JSON.parse(sessionStorage.getItem(CAP_KEY) || "null");
      if (c && c.org === V1.activeOrgId && c.country === V1.activeCountryId && c.rec) return c.rec;
    } catch (e) {}
    return null;
  })();

  // The staffing plan every post-booking beat renders — the captured
  // booking when one exists, else the spine default (2× the spine
  // position + 1× the org's second position on the default shift date).
  function plan() {
    var org = V1.org(), sp = org.spine;
    var rec = captured;
    if (rec && rec.staff && rec.staff.length && rec.dates && rec.dates.length) {
      var dates = rec.dates.map(function (iso) {
        var q = String(iso).split("-");
        return new Date(parseInt(q[0], 10), parseInt(q[1], 10) - 1, parseInt(q[2], 10));
      }).sort(function (a, b) { return a - b; });
      var rows = rec.staff.map(function (s) {
        return { pos: s.pos, qty: s.qty, start: s.start, finish: s.finish, bill: billFor(s.pos), pay: payFor(s.pos) };
      });
      var hasSpinePos = rows.some(function (r) { return r.pos === sp.position; });
      return {
        req: "R-2841", name: rec.name || "",
        date: dates[0], dates: dates, rows: rows,
        open: rec.shifts || rows.reduce(function (t, r2) { return t + (r2.qty || 1); }, 0),
        preferred: (rec.workers && rec.workers[0]) || sp.worker,
        prefRole: hasSpinePos ? sp.position : rows[0].pos,
        agency: (rec.agencies && rec.agencies[0]) || sp.agency,
        address: rec.address || sp.address,
      };
    }
    var pos2 = (org.positions && org.positions[1]) || sp.position;
    var d = shiftDate();
    return {
      req: "R-2841", name: "",
      date: d, dates: [d],
      rows: [
        { pos: sp.position, qty: 2, start: sp.start, finish: sp.end, bill: sp.bill, pay: sp.pay },
        { pos: pos2, qty: 1, start: sp.start, finish: sp.end, bill: billFor(pos2), pay: payFor(pos2) },
      ],
      open: 3,
      preferred: sp.worker, prefRole: sp.position,
      agency: sp.agency, address: sp.address,
    };
  }

  V1.linearDemo = {
    cast: CAST,
    shiftDate: shiftDate, fmtLong: fmtLong, fmtShort: fmtShort,
    plan: plan, money: money, sym: sym, initials: initialsOf, hours: hoursBetween,
    // Step 5 Confirm hands the checkout snapshot (record + raw form)
    // here; every later beat renders THIS booking.
    capture: function (rec) {
      captured = rec;
      try {
        sessionStorage.setItem(CAP_KEY, JSON.stringify({ org: V1.activeOrgId, country: V1.activeCountryId, rec: rec }));
      } catch (e) {}
    },
    // Pre-fill Book Now with the walkthrough booking — the captured form
    // verbatim when the presenter comes Back to step 5 (details preserve,
    // including tiers, bonuses and stipend), else the spine default.
    prefill: function () {
      if (!V1.pages.bookNow || !V1.pages.bookNow.getForm) return;
      if (V1.pages.bookNow.resetForm) V1.pages.bookNow.resetForm();
      var bn = V1.pages.bookNow.getForm();
      if (captured && captured.form) {
        var saved = JSON.parse(JSON.stringify(captured.form));
        Object.keys(saved).forEach(function (k) { bn[k] = saved[k]; });
        return;
      }
      var org = V1.org(), sp = org.spine, p = plan(), d = p.date;
      bn.address = (org.bookNow.recent && org.bookNow.recent[0]) || sp.address;
      bn.days = {};
      bn.days[d.getFullYear() + "-" + d.getMonth() + "-" + d.getDate()] = true;
      bn.cal = { y: d.getFullYear(), m: d.getMonth() };
      bn.staff = p.rows.map(function (r) {
        return { pos: r.pos, tier: "Tier 1", qty: String(r.qty), start: r.start, latest: "", finish: r.finish, bonus: sym() + "0.00" };
      });
    },
  };

  // ============================================================
  //  The invitation email — what lands in the agency's inbox the moment
  //  the manager confirms (chrome-less stage). Every value is wired
  //  from the shared booking plan: client, dates, schedule, location
  //  and the requested staff, one chip per role.
  // ============================================================
  function pluralPos(pos, qty) {
    if (qty === 1) return pos;
    if (/(s|x|z|ch|sh)$/i.test(pos)) return pos + "es";
    if (/[^aeiou]y$/i.test(pos)) return pos.slice(0, -1) + "ies";
    return pos + "s";
  }
  V1.pages.demoReqLive = {
    render: function () {
      var sp = V1.org().spine, p = plan();
      var dateStr = p.date.toLocaleDateString(locale(), { month: "long", day: "numeric", year: "numeric" }) +
        (p.dates.length > 1 ? " + " + (p.dates.length - 1) + " more " + (p.dates.length === 2 ? "day" : "days") : "");
      var scheds = [];
      p.rows.forEach(function (r) {
        var t = r.start + " – " + r.finish;
        if (scheds.indexOf(t) === -1) scheds.push(t);
      });
      var chipLabels = p.rows.map(function (r) { return r.qty + " " + pluralPos(r.pos, r.qty); });
      var rows = [
        ["Client", esc(sp.company)],
        ["Date", esc(dateStr)],
        ["Schedule", esc(scheds.join(" · "))],
        ["Location", esc(p.address)],
      ].map(function (kv) {
        return '<div class="ldemo-email-row"><span class="ldemo-email-k">' + kv[0] + '</span><span class="ldemo-email-v">' + kv[1] + '</span></div>';
      }).join("");
      return '<div class="ldemo-email-stage" data-screen-label="Agency · Shift Invitation Email">' +
        '<div class="ldemo-email">' +
          '<img class="ldemo-email-logo" src="vendor/dfw_logo_horizontal.svg" alt="Dayforce Flex Work">' +
          '<section class="proto-card ldemo-email-card" aria-label="New shift invitation email">' +
            '<h1 class="ldemo-email-title">New shift invitation</h1>' +
            '<p class="ldemo-email-intro">You received a new invitation to participate in the upcoming shift.</p>' +
            '<div class="ldemo-email-details">' +
              '<h2 class="ldemo-email-details-title">Shift Details</h2>' +
              rows +
              '<div class="ldemo-email-row"><span class="ldemo-email-k">Staff</span><span class="ldemo-email-chips" id="ldemo-email-tags" data-labels="' + esc(JSON.stringify(chipLabels)) + '"></span></div>' +
            '</div>' +
            '<button class="proto-btn proto-btn--primary ldemo-email-btn" data-ldemo-act="next" type="button">View Shift</button>' +
          '</section>' +
          '<div class="ldemo-email-foot">' +
            '<a class="ldemo-email-link" href="#" data-stub="Manage email preferences">Manage email preferences</a>' +
            '<p>Have questions or need support? Contact us <a class="ldemo-email-link" href="#" data-stub="Email support">support@dayforceflexwork.com</a></p>' +
            '<p class="ldemo-email-copy">© ' + new Date().getFullYear() + ' Dayforce Flex Work</p>' +
          '</div>' +
        '</div>' +
      '</div>';
    },
    // The staff chips are an Everest island (Tag inside TagGroup — one
    // row, wrapping only when the container is narrow), mounted once
    // React + the Everest bundle finish loading. Labels come from the
    // captured booking plan via the data attribute.
    wire: function (root) {
      var el = root.querySelector("#ldemo-email-tags");
      if (!el) return;
      var labels;
      try { labels = JSON.parse(el.getAttribute("data-labels") || "[]"); } catch (e) { labels = []; }
      (function mount(tries) {
        var C = window.CeridianhcmComponents, R = window.React, D = window.ReactDOM;
        if (!el.isConnected) return;
        if (!C || !R || !D || !D.createRoot) {
          if (tries > 0) setTimeout(function () { mount(tries - 1); }, 120);
          return;
        }
        var e = R.createElement;
        D.createRoot(el).render(
          e(C.EverestProvider, { id: "ldemo-email-evr" },
            e(C.TagGroup, { id: "ldemo-email-taggroup", label: "Requested staff", visuallyHideLabel: true },
              labels.map(function (t, i) { return e(C.Tag, { id: "ldemo-email-tag-" + i, key: i + t, label: t, status: "info" }); })
            )
          )
        );
      })(50);
    },
  };

  // ============================================================
  //  The agency fills it — the requisition as a FUTURE JOB on the
  //  baseline agency job record page (pages/agency-job-detail.js),
  //  fed a record built from the shared booking plan. Add Workers
  //  opens the real Assign Worker modal; benchFirst pins the demo
  //  worker's record to the top of the bench (no preference flag —
  //  her row simply leads), and Assign with her among the picks is
  //  the beat's advance affordance.
  // ============================================================
  function agencyJobRecord() {
    var org = V1.org(), sp = org.spine, p = plan();
    var jd = V1.pages.jobDetail; // shared hash / guid helpers
    var row = null;
    for (var i = 0; i < p.rows.length; i++) if (p.rows[i].pos === p.prefRole) { row = p.rows[i]; break; }
    row = row || p.rows[0];
    var hrs = Math.round(hoursBetween(row.start, row.finish) * 10) / 10;
    var h = jd.hashStr(sp.company + "|" + p.req + "|future");
    var bill = 0;
    p.rows.forEach(function (r) { bill += (r.qty || 1) * hoursBetween(r.start, r.finish) * r.bill; });
    var mf = CAST.manager.name.toLowerCase().split(/\s+/);
    var sector = (org.sectors && org.sectors[0]) ? org.sectors[0].toLowerCase() : "site";
    return {
      kind: "future",
      est: sp.unit,
      address: p.address,
      date: fmtLong(p.date) + (p.dates.length > 1 ? " + " + (p.dates.length - 1) + " more " + (p.dates.length === 2 ? "day" : "days") : ""),
      dateEnd: new Date().toLocaleDateString(locale()), // the Job Created log — booked today
      time: row.start + " - " + row.finish,
      guid: jd.guidFor(sp.company + p.req + "future"),
      receipt: "JOB-" + ("000" + (h % 65536).toString(16)).slice(-4).toUpperCase() +
        "-" + ("000" + ((h >>> 7) % 65536).toString(16)).slice(-4).toUpperCase(),
      bill: sym() + bill.toLocaleString(locale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
      need: row.qty || 1,
      filled: 0,
      payStr: money(row.pay),
      billStr: money(row.bill),
      posTitle: row.pos + " (Solid) " + row.start + " – " + row.finish + " (" + hrs + "hrs) (" + (org.tz || sp.tz || "") + ")",
      posName: row.pos,
      posStart: row.start,
      roster: [],
      descShort: row.pos + " - Experience performing the core duties of the position reliably and safely. " +
        "Solid Summary Experience working in a " + sector + " environment. " +
        "Outstanding Summary Experience or knowledge of the equipment, preparation and techniques of the role, and a professional standard of service.…",
      descExtra: " Rising Star Summary Some experience in the position and eager to grow. " +
        "New Summary New to the position; completes the required orientation before the first shift.",
      mgr: { name: CAST.manager.name,
        email: (mf[0][0] + mf.slice(1).join("")) + "@" + String(sp.unit).toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 12) + ".com",
        phone: "+1 " + (200 + (h % 700)) + "-" + (200 + ((h >>> 5) % 700)) + "-" + ("000" + (h % 10000)).slice(-4) },
      benchFirst: CAST.worker.name, // her record leads the Assign Worker bench
    };
  }
  V1.pages.demoAgencyJob = {
    // Beat entry (linear-demo SETUP): build the record fresh from the
    // plan and hand it to the baseline page with a clean modal.
    enter: function () {
      var ajd = V1.pages.agencyJobDetail;
      if (ajd && ajd.setRecord) ajd.setRecord(agencyJobRecord());
    },
    render: function () {
      if (!V1.state.amJobDetail) this.enter();
      return V1.pages.agencyJobDetail.render();
    },
    wire: function (root) {
      V1.pages.agencyJobDetail.wire(root);
      // Demo layer (capture phase, so the baseline assign handler never
      // runs): Assign is the beat's advance affordance — with the demo
      // worker among the picks the walkthrough flips to her phone;
      // otherwise it steers. Re-bound on every modal re-render.
      var assign = root.querySelector('[data-awm="assign"]');
      if (assign) assign.addEventListener("click", function (e) {
        e.stopPropagation(); e.preventDefault();
        var picked = false;
        root.querySelectorAll('[data-awm-overlay] .awm-check.is-on[data-id]').forEach(function (c) {
          if (c.getAttribute("data-id") === CAST.worker.name) picked = true;
        });
        if (picked) V1.linear.next();
        else V1.toast("Select " + CAST.worker.name + " — the walkthrough follows her onto this shift");
      }, true);
    },
  };

  // ============================================================
  //  Worker phone beats — the stage the Everest island mounts into.
  //  One factory, three registrations (offer / booked / clock).
  // ============================================================
  function phonePage(screen, label) {
    return {
      render: function () {
        return '<div class="ldemo-stage" data-screen-label="' + label + '">' +
          '<div class="ldemo-phone" id="ldemo-phone" data-screen="' + screen + '"></div>' +
        '</div>';
      },
      wire: function (root) {
        var el = root.querySelector("#ldemo-phone");
        if (el && window.V1LinearMobile) window.V1LinearMobile.mount(el, screen);
        // else: linear-mobile.jsx self-boots and mounts once transpiled.
      },
    };
  }
  V1.pages.demoWorkerOffer = phonePage("offer", "Worker · Shift Offer");
  V1.pages.demoWorkerBooked = phonePage("booked", "Worker · Shifts (Active)");
  V1.pages.demoWorkerClock = phonePage("clock", "Worker · Clock In/Out");
})(window.V1);
