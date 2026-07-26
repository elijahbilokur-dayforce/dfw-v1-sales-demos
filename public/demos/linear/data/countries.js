// =====================================================================
//  FLEX WORK V1 · data/countries  (multi-region demo)
//  ---------------------------------------------------------------------
//  The region layer. A single global "country" (US / UK / Australia) re-
//  localizes the data of EVERY org: cities + regions, street addresses,
//  postcodes, phone formats, timezone, the map center, and the currency
//  every money value renders in. data/generate.js reads V1.country() at
//  the top of generateOrg() and threads the active region's vocabulary
//  through the whole, internally-consistent dataset.
//
//  Switching region persists to localStorage and RELOADS (exactly like
//  the org/role switch) so every module-scope `var X = V1.org().x;` re-
//  evaluates against the new region.
//
//  Loaded AFTER core.js + data/industries.js, BEFORE data/generate.js
//  and data/store.js.
// =====================================================================
(function (V1) {
  "use strict";

  // ---- Region → full-name maps (Agencies · Operating regions) --------
  var US_STATES = {
    MI: "Michigan", OH: "Ohio", IN: "Indiana", WI: "Wisconsin", IL: "Illinois", NY: "New York",
    FL: "Florida", TX: "Texas", TN: "Tennessee", LA: "Louisiana", NV: "Nevada", CA: "California",
    HI: "Hawaii", AZ: "Arizona", SC: "South Carolina", CO: "Colorado", GA: "Georgia", NC: "North Carolina",
    MN: "Minnesota", KY: "Kentucky", PA: "Pennsylvania", WA: "Washington", DC: "Washington, D.C.",
    MA: "Massachusetts", MD: "Maryland",
  };
  var AU_STATES = {
    NSW: "New South Wales", VIC: "Victoria", QLD: "Queensland", WA: "Western Australia",
    SA: "South Australia", TAS: "Tasmania", ACT: "Australian Capital Territory",
    NT: "Northern Territory",
  };

  // ---- City → "lat,lng" (Book Now map center) ------------------------
  //  US coordinates live in data/generate.js (legacy CITY_LL); the UK +
  //  Australia coordinates for every city used below live here.
  var UK_LL = {
    "London, Greater London": "51.5074,-0.1278", "Manchester, Greater Manchester": "53.4808,-2.2426",
    "Birmingham, West Midlands": "52.4862,-1.8904", "Leeds, West Yorkshire": "53.8008,-1.5491",
    "Glasgow, Scotland": "55.8642,-4.2518", "Liverpool, Merseyside": "53.4084,-2.9916",
    "Sheffield, South Yorkshire": "53.3811,-1.4701", "Bristol, South West": "51.4545,-2.5879",
    "Edinburgh, Scotland": "55.9533,-3.1883", "Newcastle, Tyne and Wear": "54.9783,-1.6178",
    "Nottingham, East Midlands": "52.9548,-1.1581", "Cardiff, Wales": "51.4816,-3.1791",
    "Coventry, West Midlands": "52.4068,-1.5197", "Leicester, East Midlands": "52.6369,-1.1398",
    "Sunderland, Tyne and Wear": "54.9069,-1.3838", "Derby, East Midlands": "52.9226,-1.4746",
    "Stoke-on-Trent, Staffordshire": "53.0027,-2.1794", "Wolverhampton, West Midlands": "52.5870,-2.1288",
    "Middlesbrough, North Yorkshire": "54.5742,-1.2349", "Bath, Somerset": "51.3811,-2.3590",
    "Brighton, East Sussex": "50.8225,-0.1372", "Windermere, Cumbria": "54.3807,-2.9063",
    "Bournemouth, Dorset": "50.7192,-1.8808", "York, North Yorkshire": "53.9600,-1.0873",
    "Inverness, Scotland": "57.4778,-4.2247", "Daventry, Northamptonshire": "52.2576,-1.1607",
    "Warrington, Cheshire": "53.3900,-2.5970", "Doncaster, South Yorkshire": "53.5228,-1.1285",
    "Milton Keynes, Buckinghamshire": "52.0406,-0.7594", "Hull, East Yorkshire": "53.7676,-0.3274",
    "Felixstowe, Suffolk": "51.9639,1.3513", "Rugby, Warwickshire": "52.3709,-1.2649",
    "Bradford, West Yorkshire": "53.7960,-1.7594",
  };
  var AU_LL = {
    "Sydney, NSW": "-33.8688,151.2093", "Melbourne, VIC": "-37.8136,144.9631", "Brisbane, QLD": "-27.4698,153.0251",
    "Perth, WA": "-31.9523,115.8613", "Adelaide, SA": "-34.9285,138.6007", "Gold Coast, QLD": "-28.0167,153.4000",
    "Newcastle, NSW": "-32.9283,151.7817", "Canberra, ACT": "-35.2809,149.1300", "Wollongong, NSW": "-34.4278,150.8931",
    "Geelong, VIC": "-38.1499,144.3617", "Hobart, TAS": "-42.8821,147.3272", "Townsville, QLD": "-19.2590,146.8169",
    "Cairns, QLD": "-16.9186,145.7781", "Toowoomba, QLD": "-27.5598,151.9507", "Ballarat, VIC": "-37.5622,143.8503",
    "Bendigo, VIC": "-36.7570,144.2794", "Mackay, QLD": "-21.1411,149.1860", "Sunshine Coast, QLD": "-26.6500,153.0667",
    "Coffs Harbour, NSW": "-30.2963,153.1135", "Port Macquarie, NSW": "-31.4333,152.9000", "Dandenong, VIC": "-37.9810,145.2150",
    "Shepparton, VIC": "-36.3833,145.4000", "Gladstone, QLD": "-23.8430,151.2560", "Whyalla, SA": "-33.0333,137.5667",
    "Kwinana, WA": "-32.2390,115.7700", "Darwin, NT": "-12.4634,130.8456",
  };

  // ---- Per-org city sets, localized to each region -------------------
  //  Each org keeps its industry identity (companies, positions, sectors)
  //  but operates in region-appropriate markets. 8 cities per org, drawn
  //  to match the vertical (industrial belts, resort towns, hospital
  //  cities, distribution hubs…) and matched to the lat/lng tables above.
  var UK_CITIES = {
    manufacturing: ["Birmingham, West Midlands", "Sheffield, South Yorkshire", "Coventry, West Midlands", "Sunderland, Tyne and Wear", "Derby, East Midlands", "Stoke-on-Trent, Staffordshire", "Wolverhampton, West Midlands", "Middlesbrough, North Yorkshire"],
    hospitality:   ["London, Greater London", "Manchester, Greater Manchester", "Edinburgh, Scotland", "Bristol, South West", "Brighton, East Sussex", "Leeds, West Yorkshire", "Liverpool, Merseyside", "Glasgow, Scotland"],
    hotels:        ["London, Greater London", "Edinburgh, Scotland", "Bath, Somerset", "Brighton, East Sussex", "Windermere, Cumbria", "Bournemouth, Dorset", "York, North Yorkshire", "Inverness, Scotland"],
    events:        ["London, Greater London", "Manchester, Greater Manchester", "Birmingham, West Midlands", "Glasgow, Scotland", "Leeds, West Yorkshire", "Cardiff, Wales", "Newcastle, Tyne and Wear", "Sheffield, South Yorkshire"],
    retail:        ["Manchester, Greater Manchester", "Birmingham, West Midlands", "Leeds, West Yorkshire", "Glasgow, Scotland", "Nottingham, East Midlands", "Bristol, South West", "Liverpool, Merseyside", "Sheffield, South Yorkshire"],
    logistics:     ["Daventry, Northamptonshire", "Warrington, Cheshire", "Doncaster, South Yorkshire", "Milton Keynes, Buckinghamshire", "Hull, East Yorkshire", "Felixstowe, Suffolk", "Coventry, West Midlands", "Rugby, Warwickshire"],
    interpreting:  ["London, Greater London", "Birmingham, West Midlands", "Manchester, Greater Manchester", "Leicester, East Midlands", "Bradford, West Yorkshire", "Glasgow, Scotland", "Cardiff, Wales", "Leeds, West Yorkshire"],
    healthcare:    ["London, Greater London", "Birmingham, West Midlands", "Manchester, Greater Manchester", "Leeds, West Yorkshire", "Liverpool, Merseyside", "Newcastle, Tyne and Wear", "Nottingham, East Midlands", "Sheffield, South Yorkshire"],
  };
  var AU_CITIES = {
    manufacturing: ["Newcastle, NSW", "Geelong, VIC", "Wollongong, NSW", "Dandenong, VIC", "Whyalla, SA", "Kwinana, WA", "Gladstone, QLD", "Shepparton, VIC"],
    hospitality:   ["Sydney, NSW", "Melbourne, VIC", "Brisbane, QLD", "Perth, WA", "Adelaide, SA", "Gold Coast, QLD", "Hobart, TAS", "Canberra, ACT"],
    hotels:        ["Gold Coast, QLD", "Cairns, QLD", "Sunshine Coast, QLD", "Sydney, NSW", "Hobart, TAS", "Port Macquarie, NSW", "Coffs Harbour, NSW", "Perth, WA"],
    events:        ["Sydney, NSW", "Melbourne, VIC", "Brisbane, QLD", "Perth, WA", "Adelaide, SA", "Gold Coast, QLD", "Canberra, ACT", "Newcastle, NSW"],
    retail:        ["Melbourne, VIC", "Sydney, NSW", "Brisbane, QLD", "Perth, WA", "Adelaide, SA", "Geelong, VIC", "Townsville, QLD", "Ballarat, VIC"],
    logistics:     ["Dandenong, VIC", "Kwinana, WA", "Gladstone, QLD", "Newcastle, NSW", "Wollongong, NSW", "Geelong, VIC", "Mackay, QLD", "Toowoomba, QLD"],
    interpreting:  ["Sydney, NSW", "Melbourne, VIC", "Brisbane, QLD", "Perth, WA", "Adelaide, SA", "Canberra, ACT", "Wollongong, NSW", "Geelong, VIC"],
    healthcare:    ["Sydney, NSW", "Melbourne, VIC", "Brisbane, QLD", "Adelaide, SA", "Perth, WA", "Newcastle, NSW", "Townsville, QLD", "Bendigo, VIC"],
  };

  // ---- Region-appropriate street stubs (shared across orgs) ----------
  var UK_STREETS = ["High Street", "Station Road", "Victoria Way", "Kingsway", "Trafford Park", "Quayside", "Mill Lane", "Albion Street", "Canal Road", "Queens Road", "Church Street", "Cross Lane"];
  var AU_STREETS = ["George St", "Collins St", "Queen St", "Pitt St", "Bourke St", "Hay St", "Adelaide St", "Flinders St", "King William St", "Elizabeth St", "Swanston St", "Murray St"];

  // ---- SVG flags (self-contained — no asset files, crisp at any size) -
  // US: 13 stripes, blue canton, a star field of dots.
  var US_STARS = (function () {
    var s = "";
    for (var row = 0; row < 5; row++) {
      for (var col = 0; col < 6; col++) {
        var cx = 2.2 + col * 3.9, cy = 2.1 + row * 4.4;
        s += '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="0.85"/>';
      }
    }
    return s;
  })();
  var FLAG_US = '<svg viewBox="0 0 60 40" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">' +
    '<rect width="60" height="40" fill="#fff"/>' +
    '<g fill="#b22234">' +
      '<rect width="60" height="3.08" y="0"/><rect width="60" height="3.08" y="6.15"/>' +
      '<rect width="60" height="3.08" y="12.31"/><rect width="60" height="3.08" y="18.46"/>' +
      '<rect width="60" height="3.08" y="24.62"/><rect width="60" height="3.08" y="30.77"/>' +
      '<rect width="60" height="3.08" y="36.92"/>' +
    '</g>' +
    '<rect width="24" height="21.54" fill="#3c3b6e"/>' +
    '<g fill="#fff">' + US_STARS + '</g>' +
  '</svg>';
  // UK: blue field, white + red saltire, white + red upright cross.
  var FLAG_UK = '<svg viewBox="0 0 60 40" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">' +
    '<rect width="60" height="40" fill="#012169"/>' +
    '<path d="M0,0 L60,40 M60,0 L0,40" stroke="#fff" stroke-width="9"/>' +
    '<path d="M0,0 L60,40 M60,0 L0,40" stroke="#c8102e" stroke-width="4"/>' +
    '<rect x="24" width="12" height="40" fill="#fff"/>' +
    '<rect y="14" width="60" height="12" fill="#fff"/>' +
    '<rect x="26.5" width="7" height="40" fill="#c8102e"/>' +
    '<rect y="16.5" width="60" height="7" fill="#c8102e"/>' +
  '</svg>';
  // Australia: blue field, Union Jack canton, Commonwealth Star + Southern Cross.
  function auStar(cx, cy, rOut, pts) {
    var rIn = rOut * (pts === 7 ? 0.46 : 0.40), s = "", i, a, r;
    for (i = 0; i < pts * 2; i++) {
      r = (i % 2 === 0) ? rOut : rIn;
      a = Math.PI * i / pts - Math.PI / 2;
      s += (i ? " " : "") + (cx + r * Math.cos(a)).toFixed(2) + "," + (cy + r * Math.sin(a)).toFixed(2);
    }
    return '<polygon points="' + s + '"/>';
  }
  var AU_STARS =
    auStar(15, 30, 5.4, 7) +       // Commonwealth Star (below the canton)
    auStar(45, 31, 2.9, 7) +      // Alpha Crucis (bottom)
    auStar(38.5, 21, 2.9, 7) +    // Beta Crucis (left)
    auStar(45, 11, 2.9, 7) +      // Gamma Crucis (top)
    auStar(51.5, 18.5, 2.9, 7) +  // Delta Crucis (right)
    auStar(46.5, 24, 1.7, 5);     // Epsilon Crucis (small)
  var FLAG_AU = '<svg viewBox="0 0 60 40" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">' +
    '<rect width="60" height="40" fill="#012169"/>' +
    '<path d="M0,0 L30,20 M30,0 L0,20" stroke="#fff" stroke-width="4"/>' +
    '<path d="M0,0 L30,20 M30,0 L0,20" stroke="#c8102e" stroke-width="2"/>' +
    '<rect x="12" width="6" height="20" fill="#fff"/>' +
    '<rect y="7" width="30" height="6" fill="#fff"/>' +
    '<rect x="13.25" width="3.5" height="20" fill="#c8102e"/>' +
    '<rect y="8.25" width="30" height="3.5" fill="#c8102e"/>' +
    '<g fill="#fff">' + AU_STARS + '</g>' +
  '</svg>';

  // ---- Region helpers ------------------------------------------------
  function ri(rng, a, b) { return a + Math.floor(rng() * (b - a + 1)); }
  function pad3(n) { return ("00" + n).slice(-3); }
  var UK_PHONE_AREA = ["020 7946 0", "0117 496 0", "0161 850 0", "0131 460 0", "0121 234 0", "0113 496 0"];
  var AU_PHONE_AREA = ["02", "03", "07", "08"];
  var UK_PC_AREA = ["M", "B", "LS", "G", "BS", "EH", "NE", "S", "L", "CV", "NG"];
  var UK_PC_LET = "ABDEFGHJLNPQRSTUWXYZ";

  // ---- The regions ---------------------------------------------------
  V1.COUNTRIES = [
    {
      id: "us", label: "USA", short: "US", flag: FLAG_US,
      currency: { symbol: "$", code: "USD", locale: "en-US" },
      tz: null,                       // keep each org's native US timezone
      streets: null,                  // keep each org's native US streets
      cities: null,                   // keep each org's native US cities
      regions: US_STATES,
      streetNum: function (rng) { return ri(rng, 100, 9800); },
      phone: function (rng, i) { return "(" + ri(rng, 201, 989) + ") 555-0" + (100 + (i || 0) * 37); },
      postcode: function (rng) { return ri(rng, 10000, 99899) + "-" + ("0" + ri(rng, 0, 99)).slice(-2) + "09"; },
      centerLL: "39.8283,-98.5795",
    },
    {
      id: "uk", label: "United Kingdom", short: "UK", flag: FLAG_UK,
      currency: { symbol: "£", code: "GBP", locale: "en-GB" },
      tz: "GMT",
      streets: UK_STREETS,
      cities: UK_CITIES,
      regions: null,                  // the region part is already the full name
      latlong: UK_LL,
      streetNum: function (rng) { return ri(rng, 1, 280); },
      phone: function (rng) { return UK_PHONE_AREA[ri(rng, 0, UK_PHONE_AREA.length - 1)] + pad3(ri(rng, 100, 999)); },
      postcode: function (rng) {
        var area = UK_PC_AREA[ri(rng, 0, UK_PC_AREA.length - 1)];
        var L = UK_PC_LET;
        return area + ri(rng, 1, 29) + " " + ri(rng, 1, 9) + L[ri(rng, 0, L.length - 1)] + L[ri(rng, 0, L.length - 1)];
      },
      centerLL: "53.0000,-2.0000",
    },
    {
      id: "au", label: "Australia", short: "AU", flag: FLAG_AU,
      currency: { symbol: "A$", code: "AUD", locale: "en-AU" },
      tz: "AEST",
      streets: AU_STREETS,
      cities: AU_CITIES,
      regions: AU_STATES,
      latlong: AU_LL,
      streetNum: function (rng) { return ri(rng, 1, 480); },
      phone: function (rng) { return "(" + AU_PHONE_AREA[ri(rng, 0, AU_PHONE_AREA.length - 1)] + ") 5550 " + ("0000" + ri(rng, 0, 9999)).slice(-4); },
      postcode: function (rng) { return "" + ri(rng, 2000, 7999); },
      centerLL: "-25.2744,133.7751",
    },
  ];
  var BY_ID = {};
  V1.COUNTRIES.forEach(function (c) { BY_ID[c.id] = c; });

  // Resolve the full region name from a city's region part, per region.
  V1.COUNTRIES.forEach(function (c) {
    c.regionFull = function (part) {
      if (!part) return "";
      return (c.regions && c.regions[part]) || part;   // UK: identity (already full)
    };
    c.llFor = function (city) { return (c.latlong && c.latlong[city]) || c.centerLL; };
  });

  // ---- Persisted active region (switch → save → reload) --------------
  V1.COUNTRY_KEY = "flexwork-v1-country";
  V1.savedCountry = function () {
    try { return localStorage.getItem(V1.COUNTRY_KEY); } catch (e) { return null; }
  };
  V1.saveCountry = function (id) {
    try { localStorage.setItem(V1.COUNTRY_KEY, id); } catch (e) {}
  };
  V1.activeCountryId = (function () {
    var saved = V1.savedCountry();
    return (saved && BY_ID[saved]) ? saved : "us";
  })();
  V1.country = function () { return BY_ID[V1.activeCountryId] || V1.COUNTRIES[0]; };

  // ---- Active-region currency formatters (used app-wide) -------------
  //  Available immediately (before generate.js / page render) so any
  //  consumer — including the React worker app — can format money in the
  //  active region's currency.
  V1.CURRENCY = V1.country().currency;
  V1.fmtMoney = function (n) {
    return V1.CURRENCY.symbol + Number(n).toLocaleString(V1.CURRENCY.locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };
  V1.fmtInt = function (n) {
    return Math.round(Number(n)).toLocaleString(V1.CURRENCY.locale);
  };
  // The active region's currency symbol — for pages that format their own
  // computed money values (rate cards, charts, booking forms…).
  V1.csym = function () { return V1.CURRENCY.symbol; };
})(window.V1);
