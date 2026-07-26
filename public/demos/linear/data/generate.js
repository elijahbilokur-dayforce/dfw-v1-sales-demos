// =====================================================================
//  FLEX WORK V1 · data/generate  (multi-org demo)
//  ---------------------------------------------------------------------
//  Turns one industry profile (data/industries.js) into the complete,
//  internally-consistent dataset every page reads. Deterministic: a
//  mulberry32 PRNG seeded from the org id means the same org renders the
//  same data on every load (essential for a connected, stable demo).
//
//  Exposes V1.generateOrg(profile) → big object keyed exactly to what the
//  page modules consume (see data/_SCHEMA.md). Loaded AFTER
//  data/industries.js, BEFORE data/store.js.
// =====================================================================
(function (V1) {
  "use strict";

  // ---- PRNG + helpers -------------------------------------------------
  function hashSeed(s) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var FIRST = ["Marcus", "Priya", "Devon", "Sofia", "Liam", "Hannah", "Carlos", "Aisha", "Noah", "Grace",
    "Elena", "Tyler", "Olivia", "Andre", "Natalie", "Gregory", "Derek", "Patrick", "Sandra", "Hector",
    "Denise", "Roy", "Wanda", "Frank", "Camille", "Jordan", "Maya", "Devin", "Sasha", "Erin",
    "Tomas", "Jamal", "Leila", "Mateo", "Nadia", "Omar", "Yuki", "Ingrid", "Diego", "Fatima",
    "Caleb", "Renee", "Victor", "Amara", "Elijah", "Brielle", "Quinton", "Saoirse", "Hector", "Naomi",
    "Isaiah", "Lucia", "Owen", "Priscilla", "Trevor", "Carla", "Felix", "Imani", "Rashid", "Selena",
    "Cody", "Vivian", "Garrett", "Melissa", "Stephen", "Bridget", "Eduardo", "Tamara", "Roland", "Anjali",
    "Darius", "Freya", "Manuel", "Talia", "Bohdan", "Nina", "Cyrus", "Margot", "Dante", "Simone"];
  var LAST = ["Reilly", "Nair", "Acharya", "Alvarez", "O'Connor", "Weiss", "Mendes", "Rahman", "Bennett", "Lim",
    "Vargas", "Mahoney", "Pearson", "Coleman", "Wong", "Sullivan", "Lindqvist", "Donnelly", "Kowalski", "Ramos",
    "Park", "Tanaka", "Mbeki", "DiMaggio", "Reyes", "Ellison", "Trujillo", "Romanov", "Caldwell", "Herrera",
    "Okafor", "Castillo", "Bell", "Whitfield", "Doyle", "Brooks", "Holloway", "Delaney", "Benitez", "Lindholm",
    "Aguilar", "Pritchard", "Moreau", "Caldwell", "Haddad", "Whitmore", "Eskridge", "Beaumont", "Liu", "Salcedo",
    "Connolly", "Kettering", "Deshmukh", "Reinhardt", "Castro", "Polk", "Faraday", "Alcott", "Moreno", "Quinn",
    "Whitlock", "Faulkner", "Ponce", "Eddington", "Bouchard", "Trahan", "Solberg", "Ngata", "Cole", "Whitaker",
    "Delgado", "Hartwell", "Vance", "Trujillo", "Petrov", "Osei", "Marchetti", "Lindgren", "Natarajan", "Okonkwo"];

  // ---- Spine support data --------------------------------------------
  // A named staffing program per org (the thing the Admin "manages"), the
  // map center for each market the Book Now flow can show, and a ST -> full
  // state-name map for the agency record's Operating States field.
  var PROGRAMS = {
    manufacturing: "Q3 line ramp-up",
    hospitality:   "Summer patio coverage",
    hotels:        "Peak season coverage",
    events:        "Festival weekend crew",
    retail:        "Holiday floor coverage",
    logistics:     "Peak fulfillment surge",
    interpreting:  "Clinic interpreter coverage",
    healthcare:    "Summer census surge",
  };
  var US_STATES = {
    MI: "Michigan", OH: "Ohio", IN: "Indiana", WI: "Wisconsin", IL: "Illinois", NY: "New York",
    FL: "Florida", TX: "Texas", TN: "Tennessee", LA: "Louisiana", NV: "Nevada", CA: "California",
    HI: "Hawaii", AZ: "Arizona", SC: "South Carolina", CO: "Colorado", GA: "Georgia", NC: "North Carolina",
    MN: "Minnesota", KY: "Kentucky", PA: "Pennsylvania", WA: "Washington", DC: "Washington, D.C.",
    MA: "Massachusetts", MD: "Maryland",
  };
  var CITY_LL = {
    "Detroit, MI": "42.3314,-83.0458", "Toledo, OH": "41.6528,-83.5379", "Gary, IN": "41.5934,-87.3464",
    "Milwaukee, WI": "43.0389,-87.9065", "Akron, OH": "41.0814,-81.5190", "Flint, MI": "43.0125,-83.6875",
    "Peoria, IL": "40.6936,-89.5890", "Dayton, OH": "39.7589,-84.1916",
    "New York, NY": "40.7128,-74.0060", "Chicago, IL": "41.8781,-87.6298", "Miami, FL": "25.7617,-80.1918",
    "Austin, TX": "30.2672,-97.7431", "Nashville, TN": "36.1627,-86.7816", "New Orleans, LA": "29.9511,-90.0715",
    "Las Vegas, NV": "36.1699,-115.1398", "San Diego, CA": "32.7157,-117.1611",
    "Orlando, FL": "28.5383,-81.3792", "Honolulu, HI": "21.3069,-157.8583", "San Francisco, CA": "37.7749,-122.4194",
    "Scottsdale, AZ": "33.4942,-111.9261", "Charleston, SC": "32.7765,-79.9311", "Aspen, CO": "39.1911,-106.8175",
    "Savannah, GA": "32.0809,-81.0912", "Los Angeles, CA": "34.0522,-118.2437", "Atlanta, GA": "33.7490,-84.3880",
    "Denver, CO": "39.7392,-104.9903", "Dallas, TX": "32.7767,-96.7970", "Columbus, OH": "39.9612,-82.9988",
    "Phoenix, AZ": "33.4484,-112.0740", "Charlotte, NC": "35.2271,-80.8431", "Minneapolis, MN": "44.9778,-93.2650",
    "Tampa, FL": "27.9506,-82.4572", "Memphis, TN": "35.1495,-90.0490", "Louisville, KY": "38.2527,-85.7585",
    "Ontario, CA": "34.0633,-117.6509", "Joliet, IL": "41.5250,-88.0817", "Allentown, PA": "40.6084,-75.4902",
    "Fort Worth, TX": "32.7555,-97.3308", "Reno, NV": "39.5296,-119.8138", "Houston, TX": "29.7604,-95.3698",
    "San Jose, CA": "37.3382,-121.8863", "Seattle, WA": "47.6062,-122.3321", "Washington, DC": "38.9072,-77.0369",
    "Boston, MA": "42.3601,-71.0589", "Philadelphia, PA": "39.9526,-75.1652", "Baltimore, MD": "39.2904,-76.6122",
    "Cleveland, OH": "41.4993,-81.6944", "Pittsburgh, PA": "40.4406,-79.9959",
  };

  // ---- Date helpers (anchored to the REAL today — the dataset always
  // reflects the current date, regenerated on every load) -------
  var BASE = new Date(); BASE.setHours(0, 0, 0, 0);
  function pad2(n) { return n < 10 ? "0" + n : "" + n; }
  function mdy(date) { return pad2(date.getMonth() + 1) + "/" + pad2(date.getDate()) + "/" + date.getFullYear(); }
  function daysAgo(n) { var d = new Date(BASE); d.setDate(d.getDate() - n); return d; }
  function daysAhead(n) { var d = new Date(BASE); d.setDate(d.getDate() + n); return d; }
  // Money + grouped-integer formatters, in the ACTIVE region's currency.
  //  V1.CURRENCY is set by data/countries.js to the active region and only
  //  changes on a region switch (which reloads), so reading it per call is
  //  safe and keeps every generated money value in one currency.
  function ccy() { return (V1.CURRENCY) || { symbol: "$", locale: "en-US" }; }
  function usd(n) { var c = ccy(); return c.symbol + Number(n).toLocaleString(c.locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function commaInt(n) { return Math.round(n).toLocaleString(ccy().locale); }

  // small uuid-ish generator (stable per seed string)
  function guid(seed) {
    var h = hashSeed(seed), hex = "";
    for (var i = 0; i < 16; i++) { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; hex += ("0" + (h & 0xff).toString(16)).slice(-2); }
    return hex.slice(0, 8) + "-" + hex.slice(8, 12) + "-4" + hex.slice(13, 16) + "-a" + hex.slice(17, 20) + "-" + hex.slice(20, 32);
  }

  // =====================================================================
  //  V1.generateOrg(profile) → full dataset
  // =====================================================================
  V1.generateOrg = function (p) {
    var rnd = mulberry32(hashSeed(p.id));
    function r() { return rnd(); }
    // Active region (US / UK / Canada) re-localizes this org's data: which
    // markets it operates in, its street + postcode + phone formats, its
    // timezone and the currency every money value renders in. US keeps the
    // org's native cities/streets/timezone; UK + Canada override them.
    var C = (V1.country && V1.country()) || { currency: { symbol: "$", code: "USD", locale: "en-US" }, streetNum: function () { return 100; }, phone: function () { return ""; }, postcode: function () { return ""; }, regionFull: function (x) { return x; }, centerLL: "39.8283,-98.5795" };
    var cities = (C.cities && C.cities[p.id]) || p.cities;
    var streets = C.streets || p.streets;
    var tz = C.tz || p.tz;
    var SYM = (C.currency && C.currency.symbol) || "$";
    function ri(a, b) { return a + Math.floor(r() * (b - a + 1)); }              // inclusive int
    function pick(arr) { return arr[Math.floor(r() * arr.length)]; }
    function chance(pct) { return r() * 100 < pct; }
    function money(n) { return usd(n); }
    function rate() { return p.rate.lo + r() * (p.rate.hi - p.rate.lo); }

    // -- unique people for this org --------------------------------------
    var usedNames = {};
    function person(salt) {
      for (var tries = 0; tries < 40; tries++) {
        var f = FIRST[Math.floor(r() * FIRST.length)];
        var l = LAST[Math.floor(r() * LAST.length)];
        var key = f + " " + l;
        if (!usedNames[key]) { usedNames[key] = 1; return { first: f, last: l }; }
      }
      return { first: FIRST[ri(0, FIRST.length - 1)], last: LAST[ri(0, LAST.length - 1)] + " " + ri(2, 99) };
    }
    function fullAddr(i) {
      var cc = cities[i % cities.length];
      var st = streets[Math.floor(r() * streets.length)];
      return C.streetNum(r) + " " + st + ", " + cc;
    }
    function city() { return cities[Math.floor(r() * cities.length)]; }
    function cityName(c) { return String(c).split(",")[0]; }
    function slug(s) { return String(s).toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, ""); }
    function langTag() { return p.languages ? " · " + pick(p.languages) : ""; }

    // ============================================================
    //  WORKERS (the roster — source of truth for people)
    // ============================================================
    var workers = [];
    for (var wi = 0; wi < 30; wi++) {
      var nm = person("w" + wi);
      var histW = chance(74);
      var pastW = histW ? ri(1, 160) : 0;
      var payW = rate();
      var grossW = pastW > 0 ? Math.round(pastW * (5.5 + r() * 4) * payW * 100) / 100 : 0;
      workers.push({
        first: nm.first, last: nm.last,
        rating: pastW > 0 ? Math.round((38 + r() * 40) * 100) / 100 : 0,
        past: pastW,
        active: pastW > 0 && chance(22) ? ri(1, 3) : 0,
        future: pastW > 0 && chance(28) ? ri(1, 3) : 0,
        gross: grossW,
        city: cityName(city()),
        position: pick(p.positions),
        lang: p.languages ? pick(p.languages) : null,
        payRate: Math.round(payW * 100) / 100,
      });
    }

    // ============================================================
    //  APPLICANTS pipeline
    // ============================================================
    var APP_STATUS = ["01: Applied", "02: Interview Scheduled", "03: Confirmed Mobile", "04: Hired"];
    var applicants = [];
    for (var ai = 0; ai < 30; ai++) {
      var an = person("a" + ai);
      var code = pick([1, 2, 3, 3, 3, 4]); // confirmed-mobile heavy, like source
      var status = APP_STATUS[code - 1];
      var hrs = code >= 3 ? Math.round((code === 4 ? 120 + r() * 120 : r() * 150) * 10) / 10 : 0;
      applicants.push({
        first: an.first, last: an.last, city: cityName(city()),
        skills: chance(40) ? pick(p.positions) : "N/A",
        applied: mdy(daysAgo(ri(0, 26))),
        status: status, hrs: hrs,
      });
    }

    // ============================================================
    //  DENIED
    // ============================================================
    var DEN_STATUS = ["00: Not In Area", "01: Application Denied"];
    var denied = [];
    for (var di = 0; di < 30; di++) {
      var dn = person("d" + di);
      denied.push({ first: dn.first, last: dn.last, city: cityName(city()), status: pick(DEN_STATUS), active: true });
    }

    // ============================================================
    //  TERMINATED
    // ============================================================
    var terminated = [];
    for (var ti = 0; ti < 30; ti++) {
      var tn = person("t" + ti);
      var jobsT = chance(45) ? ri(1, 9) : 0;
      var grossT = jobsT > 0 ? Math.round(jobsT * (5 + r() * 4) * rate() * 100) / 100 : 0;
      terminated.push({
        first: tn.first, last: tn.last,
        term: chance(55) ? mdy(daysAgo(ri(20, 600))) : "",
        jobs: jobsT, gross: grossT,
        empId: chance(12) ? guid(p.id + "term" + ti).replace(/-/g, "") : "",
      });
    }

    // ============================================================
    //  CLIENTS — companies / divisions / units / sub-units
    // ============================================================
    function fulfillment() { return ri(58, 94) + "%"; }
    function unitRating() { return (4.0 + r() * 0.95).toFixed(1); }
    var SIZES = ["Small", "Medium", "Mid-Market", "Large", "Enterprise"];

    // companies
    var companyRows = [], companyDistrict = {};
    p.companies.forEach(function (name, i) {
      var divs = ri(1, 4), units = ri(2, 14);
      var gross = ri(8, 320) * 1000 + r() * 1000;
      companyRows.push([mdy(daysAgo(ri(40, 700))), name, String(divs), String(units), money(gross), fulfillment()]);
      companyDistrict[name] = chance(18) ? "No District Defined" : pick(p.districts);
    });
    companyRows.sort(function (a, b) { return dateNum(b[0]) - dateNum(a[0]); });

    // divisions (parent = a company)
    var divisionRows = [], divisionParent = {};
    p.divisions.forEach(function (name, i) {
      var units = ri(2, 120), past = ri(40, 4200), gross = ri(40, 3200) * 1000 + r() * 900;
      divisionRows.push([mdy(daysAgo(ri(60, 720))), name, String(units), String(past), String(ri(1, 60)), String(ri(2, 130)), money(gross)]);
      divisionParent[name] = pick(p.companies);
    });

    // units (manager from staff)
    var unitRows = [];
    p.units.forEach(function (name, i) {
      var gross = ri(28, 420) * 1000 + r() * 900;
      unitRows.push([mdy(daysAgo(ri(60, 900))), name, unitRating(), String(ri(40, 620)), String(ri(0, 8)), String(ri(0, 16)), money(gross), pick(SIZES), pick(p.staff)]);
    });

    // subunits
    var subunitRows = [];
    p.subunits.forEach(function (name, i) {
      var gross = ri(20, 480) * 1000 + r() * 900;
      subunitRows.push([mdy(daysAgo(ri(60, 1000))), name, unitRating(), String(ri(30, 620)), String(ri(0, 9)), String(ri(0, 18)), money(gross)]);
    });

    function dateNum(s) { var q = String(s).split("/"); return q.length === 3 ? (+q[2]) * 1e4 + (+q[0]) * 100 + (+q[1]) : 0; }

    var clients = {
      companies: {
        title: "Companies", crumb: "Companies", add: "Add Company", pills: ["District"], total: p.scale.clients,
        cols: [
          { key: "joined", label: "Joined", sort: "date" }, { key: "name", label: "Name", sort: "text" },
          { key: "divisions", label: "Divisions" }, { key: "units", label: "Units" },
          { key: "gross", label: "Gross Bookings", sort: "currency" }, { key: "fulfillment", label: "Fulfillment" },
        ],
        rows: companyRows,
      },
      divisions: {
        title: "Divisions", crumb: "Divisions", add: "Add Division", pills: ["District"], total: Math.round(p.scale.clients * 0.26),
        cols: [
          { key: "joined", label: "Joined", sort: "date" }, { key: "name", label: "Name", sort: "text" },
          { key: "units", label: "Units" }, { key: "past", label: "Past" }, { key: "active", label: "Active" },
          { key: "future", label: "Future" }, { key: "gross", label: "Gross Bookings" },
        ],
        rows: divisionRows,
      },
      units: {
        title: "Units", crumb: "Units", add: "Add Unit", total: p.scale.units,
        pills: ["District", "Sector", "Activation Date", "Booking Managers", "Sales Rep", "Account Manager", "Activation Rep", "First Job Date", "Past Jobs Count", "Accreditations"],
        cols: [
          { key: "joined", label: "Joined", sort: "date" }, { key: "name", label: "Name", sort: "text" },
          { key: "rating", label: "Rating" }, { key: "past", label: "Past" }, { key: "active", label: "Active" },
          { key: "future", label: "Future" }, { key: "gross", label: "Gross Bookings", sort: "currency" },
          { key: "size", label: "Account Size" }, { key: "manager", label: "Account Manager" },
        ],
        rows: unitRows,
      },
      subunits: {
        title: "Sub-Units", crumb: "Sub-Units", add: "Add Sub-Unit", total: p.scale.subunits,
        pills: ["District", "Sector", "Activation Date", "Booking Managers", "Sales Rep", "Account Manager", "Activation Rep", "First Job Date", "Past Jobs Count", "Accreditations"],
        cols: [
          { key: "joined", label: "Joined", sort: "date" }, { key: "subunit", label: "Sub-Unit", sort: "text" },
          { key: "rating", label: "Rating" }, { key: "past", label: "Past" }, { key: "active", label: "Active" },
          { key: "future", label: "Future" }, { key: "gross", label: "Gross bookings" },
        ],
        rows: subunitRows,
      },
      companyDistrict: companyDistrict,
      divisionParent: divisionParent,
    };

    // ============================================================
    //  LEADS — converted leads link to a real client record
    // ============================================================
    var leadKinds = [
      { kind: "company", pool: p.companies }, { kind: "division", pool: p.divisions },
      { kind: "unit", pool: p.units }, { kind: "subunit", pool: p.subunits },
    ];
    var leads = [];
    for (var li = 0; li < 10; li++) {
      var lk = leadKinds[li % leadKinds.length];
      var target = lk.pool[Math.floor(r() * lk.pool.length)];
      var ln = person("l" + li);
      leads.push({
        joined: mdy(daysAgo(ri(0, 150))),
        first: ln.first, last: ln.last,
        email: (ln.first[0] + ln.last).toLowerCase().replace(/[^a-z]/g, "") + "@" + slug(target).slice(0, 18) + ".com",
        company: target, address: city(), kind: lk.kind,
      });
    }
    leads.sort(function (a, b) { return dateNum(b.joined) - dateNum(a.joined); });

    // ============================================================
    //  JOBS — past / active / future / attention / calendar
    // ============================================================
    var siteNames = p.units.concat(p.subunits);
    function fillBadges(good) {
      if (good) return [["green", ri(1, 6) + "/" + ri(1, 6)]];
      var roll = r();
      if (roll < 0.45) { var n = ri(1, 4); return [["green", n + "/" + n]]; }
      if (roll < 0.75) { var need = ri(4, 12), f = ri(1, need - 1); return [["yellow", f + "/" + need]]; }
      var nd = ri(2, 9); return [["red", ri(0, 1) + "/" + nd]];
    }
    function jobRow(i, opts) {
      opts = opts || {};
      var unit = siteNames[Math.floor(r() * siteNames.length)];
      var multi = chance(28);
      var d1 = ri(opts.future ? -10 : 1, opts.future ? -1 : 18);
      var date = opts.future ? mdy(daysAhead(Math.abs(d1))) : mdy(daysAgo(d1));
      if (multi) {
        var d2 = opts.future ? mdy(daysAhead(Math.abs(d1) + ri(1, 3))) : mdy(daysAgo(Math.max(0, d1 - ri(1, 3))));
        date = date + " - " + d2;
      }
      var row = {
        unit: unit, alt: chance(60) ? pick(p.positions) : "", date: date,
        loc: fullAddr(i), fill: fillBadges(chance(58)),
        multi: multi, expand: multi,
      };
      if (opts.active) row.start = pick(["07:00 AM", "07:45 AM", "08:00 AM", "03:00 PM", "04:00 PM", "05:00 PM"]);
      if (opts.future && chance(30)) { row.recurring = true; row.multi = false; row.expand = false; }
      return row;
    }
    var pastJobs = [], activeJobs = [], futureJobs = [], attention = [];
    for (var j = 0; j < 10; j++) pastJobs.push(jobRow(j, {}));
    for (var j2 = 0; j2 < 9; j2++) activeJobs.push(jobRow(j2, { active: true }));
    for (var j3 = 0; j3 < 9; j3++) futureJobs.push(jobRow(j3, { future: true }));
    var ATT_STATUS = ["", "", "No Admin Assigned", ""];
    for (var j4 = 0; j4 < 10; j4++) {
      var amulti = chance(70);
      var ad1 = ri(0, 6);
      var adate = mdy(daysAhead(ad1)) + (amulti ? " - " + mdy(daysAhead(ad1 + ri(1, 3))) : "");
      attention.push({
        client: siteNames[Math.floor(r() * siteNames.length)], date: adate,
        multi: amulti, expand: amulti, shifts: ri(1, 10),
        approver: chance(70) ? "0" : "N/A", status: pick(ATT_STATUS), loc: fullAddr(j4),
      });
    }
    // calendar (June 2026) — reuse the tone vocabulary
    var calendar = {};
    for (var cd = 1; cd <= 27; cd++) {
      if (cd === 20 || cd === 21 || cd === 28 || cd === 29 || cd === 30) { calendar[cd] = []; continue; }
      var ents = [];
      if (chance(70)) ents.push(["unfulfilled", "0/" + ri(1, 12)]);
      if (chance(55)) ents.push(["part", ri(1, 30) + "/" + ri(1, 32)]);
      ents.push(["filled", (function () { var n = ri(2, 114); return n + "/" + n; })()]);
      calendar[cd] = ents;
    }

    var jobs = {
      past: pastJobs, active: activeJobs, future: futureJobs, attention: attention, calendar: calendar,
      totals: { past: Math.round(p.scale.shiftsBooked * 0.62), active: ri(38, 64), future: Math.round(p.scale.shiftsBooked * 0.05) },
      attentionTotal: ri(800, 2400),
    };

    // ============================================================
    //  TIMESHEETS — open (expandable) + past
    // ============================================================
    function tsRec(idx) {
      var wk = workers[idx % workers.length];
      var sh = pad2(ri(6, 11)) + ":" + pick(["00", "15", "30", "45"]) + " AM";
      var eh = pad2(ri(1, 6)) + ":" + pick(["00", "15", "30", "45"]) + " PM";
      return { talent: wk.first + " " + wk.last, date: mdy(daysAgo(ri(40, 360))) + " (" + tz + ")",
        hours: sh + " - " + eh, brk: pick(["15 mins", "30 mins", "45 mins"]),
        bill: usd(wk.payRate + r() * 12), by: chance(55) ? "Agency" : "Client" };
    }
    var openTs = [];
    for (var oi = 0; oi < 4; oi++) {
      var addr = fullAddr(oi);
      var dt = mdy(daysAgo(ri(40, 380))) + " (" + tz + ")";
      var pend = [], res = [];
      for (var pk = 0; pk < ri(1, 2); pk++) pend.push(tsRec(oi * 3 + pk));
      if (oi > 0) for (var rk = 0; rk < ri(0, 1); rk++) res.push(tsRec(oi * 3 + 2 + rk));
      openTs.push({ unit: addr, date: dt, open: oi === 0, pending: pend, resolved: res });
    }
    var TEAM = ["Elijah Bilokur", "Dmitry Grechko", "Dominic Esposito"];
    var pastTs = [];
    for (var psi = 0; psi < 8; psi++) {
      var rd = mdy(daysAgo(ri(1, 40)));
      pastTs.push({ unit: fullAddr(psi + 4), date: mdy(daysAgo(ri(1, 50))) + " (" + tz + ")",
        bill: "$0.00", status: "Resolved", resolvedDate: rd, resolvedBy: pick(TEAM) });
    }
    var timesheets = { open: openTs, past: pastTs };

    // ============================================================
    //  DASHBOARD (Insights scalar tiles + trend)
    // ============================================================
    var grossTotal = Math.round(p.scale.gross * 1000000);
    var monthGoal = 1000000;
    var bookedThisMonth = Math.round(monthGoal * (0.22 + r() * 0.2));
    var trend = [];
    for (var td = 7; td >= 0; td--) {
      trend.push({ d: mdy(daysAgo(td)).replace(/\/2026$/, ", 2026").replace(/^(\d\d)\/(\d\d)/, function (m, a, b) {
        var MN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        return MN[(+a) - 1] + " " + (+b);
      }), v: ri(4, 35) * 1000 });
    }
    var dashboard = {
      trend: trend,
      tiles: {
        revGoalValue: SYM + commaInt(bookedThisMonth), revGoalPct: Math.round(bookedThisMonth / monthGoal * 1000) / 10,
        revGoal: SYM + "1,000,000",
        dailyGoal: SYM + ri(22, 40) + "k",
        remainingDays: String(ri(8, 22)),
        revPerDay: SYM + ri(8, 16) + "k",
        nextGoalValue: SYM + commaInt(Math.round(monthGoal * (0.01 + r() * 0.05))), nextGoalPct: Math.round((0.01 + r() * 0.05) * 1000) / 10,
        nextGoal: SYM + "1,160,000",
        avgDaily: SYM + ri(16, 28) + "k",
        nextRemaining: String(ri(12, 20)),
        bookedPerDay: SYM + commaInt(ri(3000, 8000)),
        shiftsBooked: commaInt(p.scale.shiftsBooked),
        shiftsFilled: commaInt(p.scale.shiftsFilled),
        grossTotal: SYM + commaInt(grossTotal),
        fillRate: p.scale.fill + "%",
      },
    };

    // ============================================================
    //  AGENCIES — active / invite / deactivated / invoices
    // ============================================================
    // All FICTIONAL staffing brands (no real agency names). The first three
    // are the sales-demo agencies (Bright Staffing is the script's hero and
    // becomes the spine agency below); the rest are invented fillers.
    var AGENCY_BRANDS = ["Bright Staffing", "Coastal North", "Summit Staffing",
      "Fairhaven Staffing", "Bluecrest Workforce", "Cedarline Talent", "Northgate Staffing",
      "Quartzline Labor", "Silverbirch Recruiting", "Beacon Point Staffing", "Copperleaf Talent",
      "Peakline Workforce", "Fernbrook Staffing", "Larkspur Labor Group", "Stonemill Staffing",
      "Nova Harbor Talent", "Redbrick Workforce", "Goldfinch Staffing", "Wavecrest Labor", "Ironwood Staffing"];
    var AG_DOMAINS = { "Bright Staffing": "brightstaffing.com", "Coastal North": "coastalnorth.com",
      "Summit Staffing": "summitstaffing.com" };
    // VMS-program stats per agency — the three demo-script agencies carry the
    // fixed numbers from the sales walkthrough; the rest draw from the seeded RNG.
    var AG_VMS = { "Bright Staffing": { roles: 4, markets: 6, markup: 37, comp: "in", status: "Active" },
      "Coastal North": { roles: 3, markets: 4, markup: 39, comp: "in", status: "Active" },
      "Summit Staffing": { roles: 5, markets: 3, markup: 35, comp: "due", status: "Renewal in 60 days" } };
    var activeAg = AGENCY_BRANDS.map(function (name, i) {
      var c = person("ag" + i);
      var sent = daysAgo(ri(20, 170));
      var act = chance(85) ? new Date(sent.getTime() + ri(2, 5) * 86400000) : null;
      var vms = AG_VMS[name];
      if (!vms) {
        var due = !chance(80);
        vms = { roles: ri(2, 6), markets: ri(2, 8), markup: ri(32, 42), comp: due ? "due" : "in",
          status: due ? "Renewal in " + ri(30, 120) + " days" : "Active" };
      }
      return { pr: i < 5 ? ["1st", "2nd", "3rd", "4th", "5th"][i] : "N/A", name: name,
        contact: c.first + " " + c.last,
        email: (c.first[0] + c.last).toLowerCase().replace(/[^a-z]/g, "") + "@" + (AG_DOMAINS[name] || slug(name).slice(0, 18) + ".com"),
        sent: mdy(sent), act: act ? mdy(act) : "N/A",
        roles: vms.roles, markets: vms.markets, markup: vms.markup, comp: vms.comp, status: vms.status };
    });
    var INVITE_BRANDS = ["Nesco Resource", "Volt Workforce Solutions", "Ultimate Staffing", "Elwood Staffing",
      "Surge Staffing", "Remedy Intelligent Staffing", "Snelling Staffing", "BelFlex Staffing", "Sequence Staffing", "Labor Finders"];
    var inviteAg = INVITE_BRANDS.map(function (name, i) {
      var c = person("iv" + i);
      return { name: name, contact: c.first + " " + c.last,
        email: (c.first + "." + c.last).toLowerCase().replace(/[^a-z.]/g, "") + "@" + slug(name).slice(0, 16) + ".com",
        sent: mdy(daysAgo(ri(2, 70))), status: chance(50) ? "Invite Resent" : "Invite Sent" };
    });
    var DEACT_BRANDS = ["Apex Systems", "Beacon Hill Staffing", "CornerStone Staffing", "Frontline Source Group",
      "GreenLeaf Staffing", "HireQuest Direct", "Ascend Staffing", "PrideStaff", "Westaff", "AppleOne Employment",
      "Mastech Digital", "Eastridge Workforce", "Nelson Connects", "Onin Staffing", "Trillium Staffing", "Vaco",
      "Cardinal Staffing", "Malone Workforce Solutions", "Frontier Staffing", "Lyneer Staffing", "SkillForce Recruiting",
      "Hamilton-Ryker", "Capital Staffing", "Stivers Staffing", "Decca Recruiting", "Sterling Workforce", "Pinnacle Staffing", "Atrium Staffing"];
    var deactAg = DEACT_BRANDS.map(function (name, i) {
      var c = person("dv" + i);
      return { name: name, contact: c.first + " " + c.last,
        email: (c.first + "." + c.last).toLowerCase().replace(/[^a-z.]/g, "") + "@" + slug(name).slice(0, 16) + ".com" };
    });
    var INV_STATUS = ["Paid", "Paid", "Pending", "Overdue"];
    var invoices = [];
    for (var iv = 0; iv < 10; iv++) {
      invoices.push({ unit: siteNames[Math.floor(r() * siteNames.length)],
        date: mdy(daysAgo(ri(1, 40))), id: guid(p.id + "inv" + iv),
        agency: activeAg[Math.floor(r() * activeAg.length)].name,
        amount: commaInt(ri(700, 6000)) + "." + pad2(ri(0, 99)), status: pick(INV_STATUS) });
    }
    var agencies = { active: activeAg, invite: inviteAg, deactivated: deactAg, invoices: invoices,
      inviteTotal: 24, invoiceTotal: 98 };

    // ============================================================
    //  DEMO SPINE — one canonical booking threaded through every role
    //  ---------------------------------------------------------------------
    //  A single, concrete, deterministic scenario per org. The SAME client
    //  venue, position, date, pay, account manager, agency and worker thread
    //  through Admin (jobs / clients / agencies), Manager (dashboard + Book
    //  Now), Agency (assignment) and Worker (mobile invite -> shift), so a
    //  presenter can walk the whole demo end-to-end on one coherent story.
    //  Index 0 picks keep it stable: the hero booking never shifts per load.
    // ============================================================
    function initialsOf(nm) { return String(nm).split(/\s+/).map(function (w) { return w[0]; }).slice(0, 2).join("").toUpperCase(); }
    var spineCompany  = p.companies[0];                  // the client business
    var spineUnit     = p.units[0];                      // the client venue / site
    var spinePosition = p.positions[0];                  // the role being staffed
    var spineCity     = cities[0];                       // primary market
    var spineAddr     = C.streetNum(r) + " " + streets[0] + ", " + spineCity;
    var spineLL       = (C.latlong && C.latlong[spineCity]) || CITY_LL[spineCity] || C.centerLL;
    var spineManager  = p.staff[0];                      // account manager who owns it
    var spineAgency   = activeAg[0];                     // #1-priority active agency
    var spinePendingW = workers[0];                      // the invited (pending) worker
    var spineFilledW  = workers[1];                      // the already-confirmed worker
    spinePendingW.position = spinePosition;
    spineFilledW.position  = spinePosition;
    spinePendingW.active   = Math.max(1, spinePendingW.active);
    var spineWorkerName = spinePendingW.first + " " + spinePendingW.last;
    var spineFilledName = spineFilledW.first + " " + spineFilledW.last;
    var spinePay    = Math.round((p.rate.lo + (p.rate.hi - p.rate.lo) * 0.55) * 100) / 100;
    var spineMarkup = 58;
    var spineBill   = Math.round(spinePay * (1 + spineMarkup / 100) * 100) / 100;
    var spineHours  = 8, spineStart = "9:00 AM", spineEnd = "5:00 PM";
    var spineNeed = 2, spineFilled = 1;                  // 1 of 2 filled; pending worker is shift 2
    var spineProgram = PROGRAMS[p.id] || "Coverage program";
    var LOC = (C.currency && C.currency.locale) || "en-US";
    var spineDateLong  = BASE.toLocaleDateString(LOC, { weekday: "long", month: "long", day: "numeric" });
    var spineDateShort = BASE.toLocaleDateString(LOC, { weekday: "short", month: "short", day: "numeric" });
    var spine = {
      company: spineCompany, unit: spineUnit, venue: spineUnit,
      position: spinePosition, tier: "Tier 1",
      city: spineCity, address: spineAddr, ll: spineLL,
      manager: spineManager,
      agency: spineAgency.name, agencyContact: spineAgency.contact, agencyEmail: spineAgency.email,
      agencyDomain: (spineAgency.email.split("@")[1] || "staffing.com"),
      worker: spineWorkerName, workerCity: spinePendingW.city, filledWorker: spineFilledName,
      pay: spinePay, bill: spineBill, markup: spineMarkup,
      hours: spineHours, start: spineStart, end: spineEnd,
      dateMDY: mdy(BASE), dateLong: spineDateLong, dateShort: spineDateShort,
      program: spineProgram, need: spineNeed, filled: spineFilled,
      tz: tz, currency: (C.currency && C.currency.code) || p.currency,
    };

    // -- Thread the spine into the admin Jobs surface (Active + Attention) --
    jobs.active[0] = { unit: spineUnit, alt: spinePosition, date: mdy(BASE),
      loc: spineAddr, fill: [["yellow", spineFilled + "/" + spineNeed]],
      multi: false, expand: false, start: spineStart };
    jobs.attention[0] = { client: spineUnit, date: mdy(BASE), multi: false, expand: false,
      shifts: spineNeed, approver: "0", status: "", loc: spineAddr };

    // ============================================================
    //  AGENCY PROFILE — org-derived agency detail (Agencies -> detail)
    //  ---------------------------------------------------------------------
    //  Everything the agency record page renders, derived from THIS org:
    //  address + operating states from the org's cities, districts from the
    //  org, a per-district rate card built from the org's positions + pay
    //  band, agency users from the org's account managers, and comments +
    //  logs that reference the spine booking. The detail page composes this
    //  with the specific agency's name / domain / variant from app state.
    // ============================================================
    var orgStates = [];
    cities.forEach(function (c) {
      var st = (c.split(",")[1] || "").trim();
      var nm = C.regionFull(st);
      if (nm && orgStates.indexOf(nm) === -1) orgStates.push(nm);
    });
    var pricingPositions = p.positions.slice(0, 6);
    function tierPay(base, step) { return Math.round((base * step) * 100) / 100; }
    var agencyPricing = {};
    p.districts.slice(0, 3).forEach(function (dName, di) {
      var markup = [58, 55, 62][di] || 58;
      var rows = pricingPositions.map(function (pos, pi) {
        var base = Math.round((p.rate.lo + (p.rate.hi - p.rate.lo) * (0.30 + ((pi * 7 + di * 3) % 60) / 100)) * 100) / 100;
        var override = (pi === 1) ? markup + 4 : null;   // one position carries a markup override
        return [pos, override, base, tierPay(base, 1.07), tierPay(base, 1.16), pi !== pricingPositions.length - 1];
      });
      agencyPricing[slug(dName).slice(0, 16)] = { label: dName, markup: markup, rows: rows };
    });
    var agencyUsers = [];
    p.staff.slice(0, 5).forEach(function (nm, i) {
      var parts = String(nm).split(/\s+/);
      agencyUsers.push({ first: parts[0], last: parts.slice(1).join(" ") || "",
        created: mdy(daysAgo(ri(120, 620))), role: i === 0 ? "Admin" : "Manager",
        phone: i === 4 ? "N/A" : C.phone(r, i) });
    });
    var agencyGuid = guid(p.id + spineAgency.name);
    var agencyActivation = mdy(daysAgo(ri(420, 700)));
    var agencyProfile = {
      address: "PO Box " + ri(10000, 99999) + ", " + spineCity,
      states: orgStates.slice(0, 3).join(", ") || "\u2014",
      zip: C.postcode(r),
      districts: p.districts.slice(0, 3).join(", "),
      stats: { talent: commaInt(ri(120, 320)), clients: String(ri(8, 22)), shifts: commaInt(ri(900, 4200)) },
      guid: agencyGuid, activation: agencyActivation + " 10:23 AM",
      pricing: agencyPricing, users: agencyUsers,
      comments: [
        { initials: initialsOf(spineManager), author: spineManager, time: agencyActivation + " 11:42 AM",
          text: "Contract renewal signed. " + spineAgency.name + " is carrying " + spinePosition +
            " coverage for the " + spineProgram + " program at " + spineUnit + " \u2014 markup carried over unchanged." },
        { initials: initialsOf(p.staff[1] || spineManager), author: (p.staff[1] || spineManager), time: mdy(daysAgo(ri(40, 90))) + " 09:18 AM",
          text: spineAgency.name + " asked to pause " + pricingPositions[pricingPositions.length - 1] +
            " dispatch in " + p.districts[0] + " until Q3 \u2014 Accepting toggled off on that position." },
      ],
      logs: [
        { time: [agencyActivation, "11:36 AM"], action: "Contract Updated", user: spineManager,
          meta: [["ID", agencyGuid], ["Districts", p.districts.slice(0, 3).join(", ")]] },
        { time: [mdy(daysAgo(ri(40, 90))), "09:12 AM"], action: "Pricing Updated", user: (p.staff[1] || spineManager),
          meta: [["Position", spinePosition], ["District", p.districts[0]], ["Accepting", "on"]] },
        { time: [agencyActivation, "10:23 AM"], action: "Agency Activated", user: spineManager,
          meta: [["ID", agencyGuid], ["Status", "active"], ["Market", cityName(spineCity)]] },
        { time: [mdy(daysAgo(ri(700, 760))), "04:40 PM"], action: "Agency Created", user: (p.staff[2] || spineManager),
          meta: [["ID", agencyGuid], ["Source", "Invite"]] },
      ],
    };

    // ============================================================
    //  CONTRACTORS (Contractors feature flag)
    //  ---------------------------------------------------------------------
    //  A subset of the talent roster engaged DIRECTLY as independent
    //  contractors (not through an agency). Each carries worked shifts
    //  (line items) with clock-in/out times; the line items consolidate
    //  into ONE invoice per contractor — a single work record. A couple
    //  start pre-consolidated so the feature is demonstrable the moment the
    //  flag flips on. The SAME worker objects are tagged contractor:true so
    //  the Talent roster + record surface them as contractors.
    // ============================================================
    function clk(h, m) { var ap = h < 12 ? "AM" : "PM"; var hh = (h % 12) || 12; return hh + ":" + pad2(m) + " " + ap; }
    var contractors = [];
    var ctrPicked = 0;
    for (var cwi = 0; cwi < workers.length && ctrPicked < 6; cwi++) {
      var cw = workers[cwi];
      if (cw.past <= 0) continue;
      cw.contractor = true;            // tag the talent record
      ctrPicked++;
      var nItems = ri(2, 5);
      var cItems = [], cHours = 0, cAmt = 0;
      for (var cit = 0; cit < nItems; cit++) {
        var sH = ri(6, 10), sM = pick([0, 15, 30, 45]);
        var len = ri(5, 9), eM = pick([0, 15, 30, 45]);
        var brk = pick([0, 30, 30, 45]);
        var hrs = Math.round((len - brk / 60) * 100) / 100;
        var amt = Math.round(hrs * cw.payRate * 100) / 100;
        cHours += hrs; cAmt += amt;
        cItems.push({
          id: "ctr-" + cwi + "-" + cit,
          unit: siteNames[Math.floor(r() * siteNames.length)],
          date: mdy(daysAgo(ri(3, 38))),
          clockIn: clk(sH, sM), clockOut: clk(sH + len, eM),
          hours: hrs, rate: cw.payRate, amount: amt,
          status: pick(["Approved", "Approved", "Submitted"]),
        });
      }
      cItems.sort(function (a, b) { return dateNum(b.date) - dateNum(a.date); });
      var preCons = ctrPicked <= 2;
      contractors.push({
        first: cw.first, last: cw.last, city: cw.city, position: cw.position,
        payRate: cw.payRate, items: cItems,
        consolidated: preCons,
        payStatus: preCons ? pick(["Paid", "Pending", "Pending"]) : null,
        invoiceId: guid(p.id + "ctr" + cwi),
        period: cItems.length ? (cItems[cItems.length - 1].date + " \u2013 " + cItems[0].date) : mdy(BASE),
        hours: Math.round(cHours * 100) / 100, amount: Math.round(cAmt * 100) / 100,
      });
    }

    // ============================================================
    //  INSIGHTS vocab (dashboard-insights label swaps)
    // ============================================================
    var topSites = [];
    siteNames.slice(0, 8).forEach(function (s) {
      topSites.push([s, [ri(120, 1300), ri(4, 80), ri(900, 4300), ri(80, 680), ri(800, 3800)]]);
    });
    var insights = {
      agencies: activeAg.map(function (a) { return a.name; }),
      units: p.units.slice(),
      depts: p.sectors.slice(),
      workers: workers.map(function (x) { return x.first + " " + x.last; }),
      topSites: topSites,
      positions: p.positions.slice(),
    };

    // ============================================================
    //  MANAGER role — dashboard
    // ============================================================
    var spineWhen = spineStart + " \u2013 " + spineEnd + " (" + tz + ")";
    var mgrBookings = [{ where: spineUnit, when: spineWhen, filled: spineFilled, total: spineNeed }];
    var mgrActivity = [
      { kind: "job-add", text: spineManager + " created a booking \u2014 " + spineNeed + "\u00d7 " + spinePosition + " at " + spineUnit + ".", time: "Today at 8:10 AM" },
      { kind: "worker", text: spineAgency.name + " was offered the booking and accepted to staff it.", time: "Today at 8:18 AM" },
      { kind: "worker", text: spineFilledName + " confirmed for the first " + spinePosition + " shift.", time: "Today at 8:32 AM" },
      { kind: "worker", text: spineWorkerName + " was invited for the open " + spinePosition + " shift.", time: "Today at 8:40 AM" },
      { kind: "job-done", text: "Awaiting " + spineWorkerName.split(" ")[0] + "\u2019s response \u2014 1 of " + spineNeed + " shifts still open.", time: "Just now" },
    ];
    var manager = (function () {
      var ds = {};
      // Today's spine booking is 1 of 2 filled — partial on the calendar.
      ds[BASE.getFullYear() + "-" + BASE.getMonth() + "-" + BASE.getDate()] = "partial";
      return { bookings: mgrBookings, activity: mgrActivity, dayStatus: ds, today: spineDateLong };
    })();

    // ============================================================
    //  BOOK NOW — manager booking form
    // ============================================================
    var spineMgrPool = [spineManager].concat(p.staff.filter(function (s) { return s !== spineManager; }));
    var bookNow = {
      positions: p.positions.slice(),
      managers: spineMgrPool,
      recent: [spineAddr],
      mapLL: spineLL,
      venue: spineUnit,
    };

    // ============================================================
    //  AGENCY MEMBER — client list
    // ============================================================
    var acPool = p.companies.concat(p.units);
    var agencyClients = [];
    for (var ac = 0; ac < 20; ac++) {
      var nmc = acPool[ac % acPool.length];
      var sh = chance(45) ? ri(1, 4) : 0;
      agencyClients.push([nmc, fullAddr(ac), String(sh), sh > 0 ? usd(sh * (60 + r() * 120)) : "$0.00"]);
    }
    // The spine client leads the agency's list \u2014 its open booking + value.
    agencyClients.unshift([spineUnit, spineAddr, String(spineNeed), usd(spineNeed * spineHours * spineBill)]);
    agencyClients = agencyClients.slice(0, 20);

    // ============================================================
    //  AGENCY MEMBER — jobs (Past / Active / Future)
    //  The agency portal's own booking lists. Establishments come from
    //  the agency's client list (agencyClients) so the two surfaces
    //  agree; positions + rates come from the industry profile. Row
    //  shape mirrors the Admin jobs rows (fill badge vocabulary, multi
    //  ranges, expand) plus the agency-only Bill + Status columns.
    // ============================================================
    function amRate() { return p.rate.lo + r() * (p.rate.hi - p.rate.lo); }
    function amJobRow(i, kind) {
      var cl = agencyClients[(i * 3 + (kind === "active" ? 1 : kind === "future" ? 2 : 0)) % agencyClients.length];
      var row = {
        est: cl[0], loc: cl[1],
        name: chance(45) ? pick(p.positions) : "",
        multi: false, expand: false, fill: null,
        bill: usd(0), status: "",
      };
      var hours = ri(4, 9);
      if (kind === "past") {
        var d1 = ri(1, 20);
        row.date = mdy(daysAgo(d1));
        if (i === 0 || chance(15)) {
          row.multi = true; row.expand = true;
          row.date = mdy(daysAgo(d1 + ri(1, 3))) + " - " + mdy(daysAgo(d1));
          row.fill = [["gray", "0/0"]]; row.status = "Multi-Day";
        } else {
          var roll = r();
          if (roll < 0.38) {
            var n1 = ri(1, 3);
            row.fill = [["green", n1 + "/" + n1]];
            row.bill = usd(n1 * hours * amRate()); row.status = "Invoice Rollup";
          } else if (roll < 0.72) {
            row.fill = [["red", "0/" + ri(1, 7)]]; row.status = "Unfulfilled";
          } else {
            row.fill = [["gray", "0/0"]]; row.status = "Invoice Rollup";
          }
        }
      } else if (kind === "active") {
        row.date = mdy(BASE);
        row.start = pick(["07:00 AM", "07:45 AM", "08:00 AM", "11:00 AM", "03:00 PM", "05:00 PM"]);
        var needA = ri(2, 8);
        row.bill = usd(needA * hours * amRate());
        if (i === 1) {
          row.multi = true; row.expand = true;
          row.date = mdy(daysAgo(1)) + " - " + mdy(daysAhead(1));
          row.fill = [["yellow", ri(1, needA - 1) + "/" + needA]]; row.status = "Multi-Day";
        } else {
          var rollA = r();
          if (rollA < 0.4) { row.fill = [["green", needA + "/" + needA]]; row.status = "In Progress"; }
          else if (rollA < 0.75) { row.fill = [["yellow", ri(1, needA - 1) + "/" + needA]]; row.status = "In Progress"; }
          else { row.fill = [["red", "0/" + needA]]; row.status = "Unfulfilled"; }
        }
      } else {
        var df = ri(1, 14);
        row.date = mdy(daysAhead(df));
        var needF = ri(2, 8);
        row.bill = usd(needF * hours * amRate());
        if (i === 2 || chance(12)) {
          row.multi = true; row.expand = true;
          row.date = mdy(daysAhead(df)) + " - " + mdy(daysAhead(df + ri(1, 3)));
          row.fill = [["yellow", ri(1, needF - 1) + "/" + needF]]; row.status = "Multi-Day";
        } else {
          if (chance(25)) row.recurring = true;
          var rollF = r();
          if (rollF < 0.4) { row.fill = [["green", needF + "/" + needF]]; row.status = "Fulfilled"; }
          else if (rollF < 0.72) { row.fill = [["yellow", ri(1, needF - 1) + "/" + needF]]; row.status = "Partially Fulfilled"; }
          else { row.fill = [["red", "0/" + needF]]; row.status = "Unfulfilled"; }
        }
      }
      return row;
    }
    var agencyJobs = { past: [], active: [], future: [] };
    for (var aj = 0; aj < 10; aj++) agencyJobs.past.push(amJobRow(aj, "past"));
    for (var aj2 = 0; aj2 < 6; aj2++) agencyJobs.active.push(amJobRow(aj2, "active"));
    for (var aj3 = 0; aj3 < 8; aj3++) agencyJobs.future.push(amJobRow(aj3, "future"));

    // ============================================================
    //  AGENCY MEMBER · Workforce (Active / Suspended / Terminated)
    // ============================================================
    // The agency portal's own roster. Mostly fresh workers with no job
    // history yet (0 counts, 0.00 gross) and a few carrying small past
    // tallies; exactly one suspended worker and no terminated workers,
    // so the three lists exercise the full-table, single-row and
    // No Data states like the production org.
    var agencyWorkforce = { active: [], suspended: [], terminated: [] };
    for (var awi = 0; awi < 12; awi++) {
      var awn = person("aw" + awi);
      var awPast = awi % 3 === 2 ? ri(1, 4) : 0;
      var awGross = awPast > 0 && chance(60) ? Math.round(awPast * (28 + r() * 22) * 100) / 100 : 0;
      agencyWorkforce.active.push({
        first: awn.first, last: awn.last, phone: C.phone(r, awi),
        status: "Active", past: awPast, active: 0, future: 0, gross: awGross,
      });
    }
    var awSusp = person("aw-susp");
    agencyWorkforce.suspended.push({
      first: awSusp.first, last: awSusp.last, phone: C.phone(r, 14),
      status: "Suspended", past: 2, active: 0, future: 0,
      gross: Math.round((45 + r() * 40) * 100) / 100,
    });

    // ============================================================
    //  WORKER mobile shifts
    // ============================================================
    var MN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    var workerVenues = p.units.concat(p.subunits);
    function wShift(id, status, dayOffset, posIdx) {
      var dt = dayOffset >= 0 ? daysAhead(dayOffset) : daysAgo(-dayOffset);
      var dow = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][dt.getDay()];
      var pr = Math.round(rate());
      var hrs = ri(4, 9);
      var posName = p.positions[posIdx % p.positions.length];
      return {
        id: id, status: status, role: posName, org: workerVenues[posIdx % workerVenues.length],
        program: pick(["Weekend coverage", "Peak season", "Backup", "Event support", spineProgram]),
        address: fullAddr(posIdx), location: workerVenues[posIdx % workerVenues.length],
        dateLabel: (dayOffset === 0 ? "Today · " : "") + dow.slice(0, 3) + ", " + MN[dt.getMonth()] + " " + dt.getDate(),
        dateShort: { m: MN[dt.getMonth()], d: String(dt.getDate()) }, day: dow + ", " + MN[dt.getMonth()] + " " + dt.getDate(),
        start: "9:00 AM", end: "5:00 PM", hours: hrs, rate: pr, pay: Math.round(hrs * pr * 100) / 100,
        multiDay: false, breakMin: 30, paidBreak: chance(50),
        perks: chance(50) ? [SYM + ri(20, 60) + ".00 travel stipend"] : [],
        distance: ri(8, 40) + " min · " + (2 + r() * 18).toFixed(1) + (C.id === "au" ? " km" : " mi"),
        contact: p.staff[posIdx % p.staff.length] + " (Manager)",
        instructions: "Check in at the main entrance and ask for your site lead.",
        role_desc: posName + " shift at " + workerVenues[posIdx % workerVenues.length] + " (" + p.name + "). " + (p.languages ? "Language: " + pick(p.languages) + ". " : "") + "Arrive 10 minutes early.",
        what_to_wear: "Closed-toe shoes required. Dress code provided on arrival.",
        clockedIn: status === "completed" ? "8:58 AM" : undefined,
        clockedOut: status === "completed" ? "5:03 PM" : undefined,
        rating: status === "completed" ? ri(4, 5) : undefined,
        paid: status === "completed" ? true : undefined,
        paidAmount: status === "completed" ? usd(hrs * pr * 0.86) : undefined,
      };
    }
    // worker[0] is the SPINE invite — the exact booking the manager created,
    // the agency offered, and this worker is being invited to fill (shift 2).
    var spineShift = {
      id: "s-spine", status: "invited", role: spinePosition, org: spineUnit,
      program: spineProgram, address: spineAddr, location: spineUnit,
      dateLabel: "Today \u00b7 " + spineDateShort, dateShort: { m: BASE.toLocaleDateString(LOC, { month: "short" }), d: String(BASE.getDate()) },
      day: spineDateLong,
      start: spineStart, end: spineEnd, hours: spineHours, rate: spinePay, pay: Math.round(spineHours * spinePay * 100) / 100,
      multiDay: false, breakMin: 30, paidBreak: true,
      perks: [SYM + ri(30, 60) + ".00 travel stipend"],
      distance: ri(8, 30) + " min \u00b7 " + (2 + r() * 12).toFixed(1) + (C.id === "au" ? " km" : " mi"),
      contact: spineManager + " (Manager)",
      instructions: "Enter through the staff entrance and ask for " + spineManager.split(" ")[0] + ". They\u2019ll clock you in and give you a quick orientation.",
      role_desc: spinePosition + " shift for the " + spineProgram + " program at " + spineUnit + " (" + spineCompany + "). Booked through " + spineAgency.name + "." + (p.languages ? " Language: " + pick(p.languages) + "." : "") + " Arrive 10 minutes early.",
      what_to_wear: "Closed-toe shoes required. Dress code provided on arrival.",
    };
    var worker = [
      spineShift,
      wShift("s-2", "invited", 1, 1),
      wShift("s-3", "upcoming", 2, 2), wShift("s-4", "completed", -2, 3), wShift("s-5", "completed", -4, 4),
    ];

    // ---- Worker pool (worker app picker; default = the spine worker) ----
    var workerPool = workers.slice(0, 10).map(function (w, i) {
      return { id: "w-" + slug(w.first + w.last) + i, name: w.first + " " + w.last,
        supplier: null, pool: "Agency", jobs: [w.position], workerId: 100100 + i };
    });

    // ============================================================
    //  GLOBAL SEARCH directory
    // ============================================================
    var search = [];
    workers.slice(0, 12).forEach(function (x) { search.push({ name: x.first + " " + x.last, section: "Workers", status: x.past > 0 ? "Active" : "Active", icon: "far fa-user" }); });
    applicants.slice(0, 8).forEach(function (x) { search.push({ name: x.first + " " + x.last, section: "Applicants", status: "Active", icon: "fas fa-user-plus" }); });
    terminated.slice(0, 4).forEach(function (x) { search.push({ name: x.first + " " + x.last, section: "Workers", status: "Terminated", icon: "far fa-user" }); });
    p.companies.slice(0, 6).forEach(function (n) { search.push({ name: n, section: "Clients", status: "Companies", icon: "fas fa-briefcase" }); });
    activeAg.slice(0, 3).forEach(function (a) { search.push({ name: a.name, section: "Agencies", status: "Active", icon: "fas fa-street-view" }); });
    [["past", "Past"], ["active", "Active"], ["future", "Future"]].forEach(function (st, i) {
      search.push({ name: p.positions[i] + " — " + cityName(p.cities[i]), section: "Jobs", status: st[1], icon: "fas fa-clipboard-check" });
    });

    // ============================================================
    //  Assemble
    // ============================================================
    return {
      id: p.id, name: p.name, short: p.short, initials: p.initials, accent: p.accent,
      industry: p.industry, blurb: p.blurb, tz: tz, currency: (C.currency && C.currency.code) || p.currency,
      currencySymbol: SYM, region: C.id,
      cities: cities, positions: p.positions, sectors: p.sectors, districts: p.districts,
      staff: p.staff, rate: p.rate, languages: p.languages || null,
      talent: workers, applicants: applicants, denied: denied, terminated: terminated,
      clients: clients, leads: leads, jobs: jobs, timesheets: timesheets,
      dashboard: dashboard, insights: insights, agencies: agencies,
      manager: manager, bookNow: bookNow, agencyClients: agencyClients,
      agencyJobs: agencyJobs,
      agencyWorkforce: agencyWorkforce,
      contractors: contractors,
      worker: worker, workerPool: workerPool, search: search,
      spine: spine, agencyProfile: agencyProfile,
    };
  };
})(window.V1);
