// =====================================================================
//  FLEX WORK V1 · pages/dashboard-insights  (IA version: V1)
//  ---------------------------------------------------------------------
//  The command-center chart stack for Dashboards → Insights — the
//  linear demo's opening beat. Chart types + data model ported from the
//  hospitality standalone demo (live KPI tiles, fill vs demand, top
//  markets, agency performance, spend by position, hours booked),
//  rebuilt on the V1 chart language: .ins-card chrome, the shared
//  grouped-bar SVG pattern, hover tooltips and V1 tokens.
//
//  Region + org aware: every label and value derives from the ACTIVE
//  org (positions, markets, agencies, scale) and the ACTIVE country
//  (currency symbol, locale date formats, localized cities), so the
//  same page re-renders correctly for UK £ / AU A$ regions and every
//  industry vertical. Values are deterministic per org + region.
//
//  Exposes V1.insightsCards() + V1.insightsWire(), consumed by
//  pages/dashboard.js. Card chrome styled in styles-dashboard.css. v1.28
// =====================================================================
(function (V1) {
  "use strict";
  var esc = V1.escapeHtml;

  // ---- Active org + region --------------------------------------------
  var ORG = V1.org();
  var PROFILE = (V1.INDUSTRIES || []).filter(function (p) { return p.id === V1.activeOrgId; })[0] || (V1.INDUSTRIES || [])[0] || {};
  var SCALE = PROFILE.scale || { gross: 6.1, fill: 84, shiftsBooked: 20780, shiftsFilled: 17460 };
  var CTRY = (V1.country && V1.country()) || { id: "us", currency: { symbol: "$", locale: "en-US" } };
  var LOCALE = (CTRY.currency && CTRY.currency.locale) || "en-US";
  var SYM = (V1.csym && V1.csym()) || "$";

  function fmt(n) { return Math.round(n).toLocaleString(LOCALE); }
  function shortK(n) { return SYM + Math.round(n / 1000) + "K"; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  // Deterministic PRNG seeded from org + region. Draw order below is
  // FIXED — inserting a draw reshuffles every value after it.
  function rng(seed) {
    var s = seed >>> 0;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }
  var seed = 0;
  String(V1.activeOrgId + ":" + (CTRY.id || "us")).split("").forEach(function (ch) { seed = (seed * 31 + ch.charCodeAt(0)) >>> 0; });
  var R = rng(seed);
  function ri(a, b) { return a + Math.floor(R() * (b - a + 1)); }

  // ---- The dataset (org-scaled, region-localized) ----------------------
  var now = new Date();
  var off = SCALE.fill - 84;                                 // org fill-rate offset vs the base pattern
  var fillToday = Math.min(96.8, SCALE.fill + 9 + ri(0, 12) / 10);
  var fillDeltaWk = ri(4, 24) / 10;
  var hoursWeek = Math.round(SCALE.shiftsFilled * 0.715 / 10) * 10;
  var spendWeek = Math.round(SCALE.gross * 797) * 100;

  // Fill vs demand — filled / demanded shifts per month, last 12 months.
  var FILL_PATTERN = [78, 84, 81, 88, 86, 90, 92, 89, 94, 91, 95, 93];
  var months = FILL_PATTERN.map(function (v, k) {
    var d = new Date(now.getFullYear(), now.getMonth() - (11 - k), 1);
    var demand = Math.round((SCALE.shiftsBooked / 12) * (0.88 + ri(0, 24) / 100));
    var pct = clamp(v + off, 55, 98);
    return { label: d.toLocaleDateString(LOCALE, { month: "short" }), demand: demand, filled: Math.round(demand * pct / 100) };
  });

  // Top markets — the active region's cities for this org.
  var MKT_F = [96, 93, 91, 89], MKT_S = [148, 112, 98, 87], MKT_D = [2.1, 1.4, -0.8, 0.6];
  var markets = (ORG.cities || []).slice(0, 4).map(function (c, i) {
    return { name: String(c).split(",")[0], fill: clamp(MKT_F[i] + off, 55, 98),
      spend: Math.round(MKT_S[i] * SCALE.gross / 6.1) * 1000, delta: MKT_D[i] };
  });

  // Agency performance — top partners from Agencies → Active.
  var AG_F = [96, 91, 88], AG_R = [2.1, 6.2, 8.4];
  var agencyPerf = ((ORG.insights && ORG.insights.agencies) || []).slice(0, 3).map(function (n, i) {
    return { name: n, fill: clamp(AG_F[i] + off, 55, 98), resp: AG_R[i] };
  });

  // Spend by position — this org's top roles (V1 data-viz palette tokens).
  var DONUT = ["var(--chart-purple)", "var(--chart-teal)", "var(--chart-green)", "var(--chart-gold)"];
  var SHARES = [36, 27, 22, 15];
  var spendPos = (ORG.positions || []).slice(0, 4).map(function (p, i) {
    return { name: p, share: SHARES[i], color: DONUT[i] };
  });

  // Hours booked — last 7 days, summing to the weekly total.
  var DAY_W = [0.118, 0.128, 0.134, 0.148, 0.163, 0.166, 0.143];
  var DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  var hoursDays = DAY_W.map(function (w, i) { return { d: DAYS[i], v: Math.round(hoursWeek * w / 10) * 10 }; });
  var hoursDeltaWk = ri(28, 92) / 10;

  // 4-5 tick y-scale with a round step.
  function niceScale(maxV) {
    var steps = [100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000, 20000, 25000, 50000], i, st = steps[steps.length - 1];
    for (i = 0; i < steps.length; i++) { if (Math.ceil(maxV / steps[i]) <= 5) { st = steps[i]; break; } }
    var n = Math.max(2, Math.ceil(maxV / st)), ticks = [];
    for (i = 0; i <= n; i++) ticks.push(i * st);
    return { max: n * st, ticks: ticks };
  }

  // ---- Card shell -------------------------------------------------------
  function card(title, bodyHtml, opts) {
    opts = opts || {};
    return '<section class="ins-card"' + (opts.anchor ? ' data-comment-anchor="' + opts.anchor + '"' : '') + '>' +
      '<header class="ins-card-head">' +
        '<h2 class="ins-card-title">' + esc(title) + '</h2>' + (opts.headRight || '') +
      '</header>' +
      (opts.legend && !opts.legendBottom ? legendTop(opts.legend) : '') +
      '<div class="ins-card-body' + (opts.bodyCls ? ' ' + opts.bodyCls : '') + '">' + bodyHtml + '</div>' +
      (opts.legend && opts.legendBottom ? legendTop(opts.legend, true) : '') +
    '</section>';
  }

  function legendTop(items, bottom) {
    return '<div class="ins-legend' + (bottom ? ' ins-legend--bottom' : '') + '">' + items.map(function (it) {
      return '<span class="ins-legend-item"><span class="ins-dot" style="background:' + it[1] + '"></span>' + esc(it[0]) + '</span>';
    }).join('') + '</div>';
  }

  // Balanced two-line x-axis labels so long names stay legible.
  function xLabel(name, x, y) {
    var words = name.split(' ');
    if (words.length < 2 || name.length <= 13) {
      return '<text class="ins-xtick ins-xtick--site" x="' + x.toFixed(1) + '" y="' + y + '" text-anchor="middle">' + esc(name) + '</text>';
    }
    var best = 1, bestDiff = 1e9;
    for (var i = 1; i < words.length; i++) {
      var d = Math.abs(words.slice(0, i).join(' ').length - words.slice(i).join(' ').length);
      if (d < bestDiff) { bestDiff = d; best = i; }
    }
    return '<text class="ins-xtick ins-xtick--site" x="' + x.toFixed(1) + '" y="' + y + '" text-anchor="middle">' +
      '<tspan x="' + x.toFixed(1) + '" dy="0">' + esc(words.slice(0, best).join(' ')) + '</tspan>' +
      '<tspan x="' + x.toFixed(1) + '" dy="24">' + esc(words.slice(best).join(' ')) + '</tspan></text>';
  }

  // Shared grouped-bar generator — the accessible V1 chart pattern:
  // wide hoverable bars with tooltips, large tick + group labels.
  function groupedBars(cfg) {
    var f = frame({ w: cfg.w || 1660, h: cfg.h || 560, yMax: cfg.yMax,
      ticks: cfg.ticks, tickFmt: cfg.tickFmt,
      padL: cfg.padL || 124, padB: 100, padT: 24,
      cls: "ins-chart--xl", preserve: "xMidYMid meet", label: cfg.label });
    var n = cfg.groups.length, m = cfg.series.length;
    var groupW = f.plotW / n;
    var bw = cfg.bw || 26, gapIn = 6, setW = m * bw + (m - 1) * gapIn;
    var valFmt = cfg.valFmt || fmt;
    var out = '';
    cfg.groups.forEach(function (g, i) {
      var x0 = f.padL + i * groupW + (groupW - setW) / 2;
      g[1].forEach(function (v, k) {
        if (!v) return; // zero → leave the slot empty
        var x = x0 + k * (bw + gapIn);
        var h = Math.max(3, f.baseY - f.y(v));
        out += '<rect class="ins-bar" tabindex="0" role="img"' +
          ' data-site="' + esc(g[0]) + '" data-series="' + esc(cfg.series[k][0]) + '" data-fmt="' + valFmt(v) + '"' +
          ' aria-label="' + esc(g[0]) + ', ' + esc(cfg.series[k][0]) + ': ' + valFmt(v) + (cfg.unit ? ' ' + cfg.unit : '') + '"' +
          ' x="' + x.toFixed(1) + '" y="' + (f.baseY - h).toFixed(1) + '"' +
          ' width="' + bw + '" height="' + h.toFixed(1) + '" rx="2.5" fill="' + cfg.series[k][1] + '"/>';
        if (cfg.showVals) {
          out += '<text class="ins-val" x="' + (x + bw / 2).toFixed(1) + '" y="' + (f.baseY - h - 10).toFixed(1) + '" text-anchor="middle">' + valFmt(v) + '</text>';
        }
      });
      out += xLabel(g[0], f.padL + i * groupW + groupW / 2, f.baseY + 36);
    });
    return f.open + out + f.close;
  }

  function chartNote(text) { return '<p class="ins-chart-note">' + esc(text) + '</p>'; }

  // ---- SVG axis frame -----------------------------------------------------
  function frame(cfg) {
    var W = cfg.w, H = cfg.h;
    var padL = cfg.padL || 88, padR = cfg.padR || 18;
    var padT = cfg.padT || 16, padB = cfg.padB || 64;
    var plotH = H - padT - padB;
    function y(v) { return padT + plotH * (1 - v / cfg.yMax); }
    var g = '';
    cfg.ticks.forEach(function (t) {
      var yy = y(t);
      g += '<line class="ins-grid" x1="' + padL + '" y1="' + yy.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + yy.toFixed(1) + '"/>' +
        '<text class="ins-tick" x="' + (padL - 10) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end">' + (cfg.tickFmt ? cfg.tickFmt(t) : fmt(t)) + '</text>';
    });
    return {
      open: '<svg class="ins-chart' + (cfg.cls ? ' ' + cfg.cls : '') + '" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="' + (cfg.preserve || 'none') + '" role="img" aria-label="' + esc(cfg.label || 'chart') + '">' + g,
      close: '</svg>',
      y: y, padL: padL, padR: padR, padT: padT,
      baseY: padT + plotH, plotW: W - padL - padR,
    };
  }

  // Record table in the V1 pivot style.
  function recordTable(headers, rows) {
    return '<div class="ins-tablewrap"><table class="ins-pivot">' +
      '<thead><tr>' + headers.map(function (h, i) {
        return '<th class="' + (i === 0 ? 'ins-pv-rowhead' : '') + (h[1] ? ' ' + h[1] : '') + '">' + esc(h[0]) + '</th>';
      }).join('') + '</tr></thead><tbody>' +
      rows.map(function (r) {
        return '<tr>' + r.map(function (cell, i) {
          return '<td class="' + (i === 0 ? 'ins-pv-label' : '') + (cell[1] ? ' ' + cell[1] : '') + '">' + (cell[2] ? cell[0] : esc(cell[0])) + '</td>';
        }).join('') + '</tr>';
      }).join('') +
      '</tbody></table></div>';
  }

  // =======================================================================
  //  1 · Live KPI tiles — fill rate, hours, spend, compliance
  // =======================================================================
  function kpiRow() {
    function tile(title, value, subCls, subHtml) {
      return '<div class="mb-card mb-span-3 mb-card--kpi">' +
        '<div class="mb-card-head"><span class="mb-card-title" title="' + esc(title) + '">' + esc(title) + '</span></div>' +
        '<div class="mb-kpi-value">' + esc(value) + '</div>' +
        (subHtml ? '<div class="mb-kpi-sub' + (subCls ? ' ' + subCls : '') + '">' + subHtml + '</div>' : '') +
      '</div>';
    }
    return '<div class="dsh-grid" data-comment-anchor="ins-kpis">' +
      tile("Fill Rate · Today", (Math.round(fillToday * 10) / 10).toFixed(1) + "%", "is-up",
        '<i class="fas fa-chevron-up"></i> ' + fillDeltaWk.toFixed(1) + ' pts vs last week') +
      tile("Hours Booked · This Week", fmt(hoursWeek), "",
        'across ' + (ORG.cities || []).length + ' markets') +
      tile("Spend · This Week", SYM + fmt(spendWeek), "", "") +
      tile("Rate Compliance", "100%", "", 'all bookings on contracted rates') +
    '</div>';
  }

  // =======================================================================
  //  2 · Fill vs Demand — grouped bars, last 12 months
  // =======================================================================
  function fillDemandChart() {
    var series = [["Filled", "var(--primary-0)"], ["Demand", "var(--grayscale-3)"]];
    var groups = months.map(function (m) { return [m.label, [m.filled, m.demand]]; });
    var maxV = 0;
    months.forEach(function (m) { maxV = Math.max(maxV, m.demand); });
    var sc = niceScale(maxV);
    var svg = groupedBars({ series: series, groups: groups, yMax: sc.max, ticks: sc.ticks,
      bw: 40, h: 520, unit: "shifts",
      label: "Fill vs Demand — filled and demanded shifts per month over the last 12 months" });
    return card("Fill vs Demand — Last 12 Months",
      chartNote("Filled vs demanded shifts per month · hover a bar for exact counts") + svg, {
      legend: series, legendBottom: true, bodyCls: "is-chart", anchor: "ins-fulfilment",
    });
  }

  // =======================================================================
  //  3 · Top Markets — record table from the region's cities
  // =======================================================================
  function topMarketsCard() {
    var monthName = now.toLocaleDateString(LOCALE, { month: "long" });
    var rows = markets.map(function (m) {
      var up = m.delta >= 0;
      var d = '<span class="ins-delta ' + (up ? 'is-up' : 'is-down') + '"><i class="fas fa-chevron-' + (up ? 'up' : 'down') + '"></i> ' + Math.abs(m.delta).toFixed(1) + '</span>';
      return [[m.name], [m.fill + "%", "ins-num"], [shortK(m.spend), "ins-num"], [d, "ins-num", true]];
    });
    var html = recordTable(
      [["Market"], ["Fill Rate", "ins-num"], ["Spend", "ins-num"], ["Change", "ins-num"]], rows);
    return card("Top Markets — " + monthName, html, { bodyCls: "is-table is-flush", anchor: "ins-markets" });
  }

  // =======================================================================
  //  4 · Agency Performance — horizontal fill-rate bars
  // =======================================================================
  function agencyPerfCard() {
    var rows = agencyPerf.map(function (a) {
      return '<div class="ins-hbar">' +
        '<div class="ins-hbar-top"><span class="ins-hbar-name">' + esc(a.name) + '</span>' +
        '<span class="ins-hbar-meta">' + a.fill + '% fill · ' + a.resp.toFixed(1) + ' hr avg response</span></div>' +
        '<div class="ins-hbar-track"><div class="ins-hbar-fill" style="width:' + a.fill + '%"></div></div>' +
      '</div>';
    }).join('');
    return card("Agency Performance — 90 Days",
      chartNote("Top 3 agencies by shift volume · trailing 90 days") + '<div class="ins-hbars">' + rows + '</div>',
      { anchor: "ins-agencyperf" });
  }

  // =======================================================================
  //  5 · Spend by Position — donut + legend, this org's top roles
  // =======================================================================
  function spendPositionCard() {
    // Exact arc paths per segment (butt caps, shared endpoints) — no
    // stroke-dash math, so seams stay clean at every size.
    var cx = 85, cy = 85, r = 61;
    function pt(a) { var rad = (a - 90) * Math.PI / 180; return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)]; }
    var start = 0, segs = '';
    spendPos.forEach(function (s) {
      var a0 = start * 3.6, a1 = (start + s.share) * 3.6;
      var p0 = pt(a0), p1 = pt(a1), large = (a1 - a0) > 180 ? 1 : 0;
      segs += '<path d="M' + p0[0].toFixed(2) + ' ' + p0[1].toFixed(2) +
        ' A' + r + ' ' + r + ' 0 ' + large + ' 1 ' + p1[0].toFixed(2) + ' ' + p1[1].toFixed(2) + '"' +
        ' fill="none" stroke="' + s.color + '" stroke-width="24"/>';
      start += s.share;
    });
    var legend = spendPos.map(function (s) {
      return '<div class="ins-donut-item"><span class="ins-dot ins-dot--sq" style="background:' + s.color + '"></span>' +
        '<span class="ins-donut-name" title="' + esc(s.name) + '">' + esc(s.name) + '</span>' +
        '<span class="ins-donut-share">' + s.share + '%</span>' +
        '<span class="ins-donut-amt">' + esc(shortK(spendWeek * s.share / 100)) + '</span></div>';
    }).join('');
    var svg = '<svg class="ins-donut" viewBox="0 0 170 170" role="img" aria-label="Spend by position — share of this week’s spend">' + segs +
      '<text class="ins-donut-total" x="85" y="82" text-anchor="middle">' + esc(shortK(spendWeek)) + '</text>' +
      '<text class="ins-donut-cap" x="85" y="101" text-anchor="middle">this week</text></svg>';
    return card("Spend by Position — This Week",
      '<div class="ins-donut-wrap">' + svg + '<div class="ins-donut-legend">' + legend + '</div></div>',
      { anchor: "ins-spendpos" });
  }

  // =======================================================================
  //  6 · Hours Booked — area line, last 7 days
  // =======================================================================
  function hoursLineCard() {
    var maxV = 0;
    hoursDays.forEach(function (h) { maxV = Math.max(maxV, h.v); });
    var sc = niceScale(maxV);
    var f = frame({ w: 960, h: 400, yMax: sc.max, ticks: sc.ticks, padL: 104, padR: 28, padT: 30, padB: 74,
      cls: "ins-chart--xl", preserve: "xMidYMid meet",
      label: "Hours Booked — total booked hours per day over the last 7 days" });
    var n = hoursDays.length, stepX = f.plotW / (n - 1);
    var pts = hoursDays.map(function (h, i) { return { x: f.padL + i * stepX, y: f.y(h.v), d: h.d, v: h.v }; });
    var line = pts.map(function (p, i) { return (i ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1); }).join(' ');
    var area = 'M' + pts[0].x.toFixed(1) + ' ' + f.baseY + ' ' +
      pts.map(function (p) { return 'L' + p.x.toFixed(1) + ' ' + p.y.toFixed(1); }).join(' ') +
      ' L' + pts[n - 1].x.toFixed(1) + ' ' + f.baseY + ' Z';
    var out = '<path d="' + area + '" fill="rgba(48,103,219,.10)"/>' +
      '<path d="' + line + '" fill="none" stroke="var(--primary-0)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>';
    pts.forEach(function (p) {
      out += '<circle class="ins-bar" tabindex="0" role="img" data-site="' + esc(p.d) + '" data-series="Hours booked"' +
        ' data-fmt="' + fmt(p.v) + '" data-color="var(--primary-0)" aria-label="' + esc(p.d) + ': ' + fmt(p.v) + ' hours"' +
        ' cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="6" fill="#fff" stroke="var(--primary-0)" stroke-width="3"/>';
      out += xLabel(p.d, p.x, f.baseY + 38);
    });
    var head = '<span class="ins-head-delta is-up"><i class="fas fa-chevron-up"></i> ' + hoursDeltaWk.toFixed(1) + '% vs prior week</span>';
    return card("Hours Booked — Last 7 Days",
      chartNote("Total booked hours per day · hover a point for exact hours") + f.open + out + f.close,
      { bodyCls: "is-chart", anchor: "ins-hours7", headRight: head });
  }

  // ---- Wiring: hover/focus tooltips on every chart card -------------------
  V1.insightsWire = function () {
    var bodies = document.querySelectorAll(".ins-card .ins-card-body.is-chart");
    Array.prototype.forEach.call(bodies, function (body) {
      if (body.querySelector(".ins-tip")) return;
      var tip = document.createElement("div");
      tip.className = "ins-tip";
      body.appendChild(tip);
      function show(bar) {
        var color = bar.getAttribute("data-color") || bar.getAttribute("fill");
        tip.innerHTML = '<span class="ins-tip-site">' + esc(bar.getAttribute("data-site")) + '</span>' +
          '<span class="ins-tip-row"><span class="ins-dot" style="background:' + color + '"></span>' +
          esc(bar.getAttribute("data-series")) + ' <strong>' + esc(bar.getAttribute("data-fmt")) + '</strong></span>';
        var br = bar.getBoundingClientRect(), bb = body.getBoundingClientRect();
        tip.style.left = (br.left - bb.left + br.width / 2) + "px";
        tip.style.top = (br.top - bb.top) + "px";
        tip.classList.add("is-on");
      }
      function hide() { tip.classList.remove("is-on"); }
      function isBar(t) { return t && t.classList && t.classList.contains("ins-bar"); }
      body.addEventListener("mouseover", function (e) { if (isBar(e.target)) show(e.target); });
      body.addEventListener("mouseout",  function (e) { if (isBar(e.target)) hide(); });
      body.addEventListener("focusin",   function (e) { if (isBar(e.target)) show(e.target); });
      body.addEventListener("focusout",  function (e) { if (isBar(e.target)) hide(); });
    });
  };

  // ---- Public: full card stack ------------------------------------------
  V1.insightsCards = function () {
    return kpiRow() +
      fillDemandChart() +
      '<div class="ins-row">' + topMarketsCard() + agencyPerfCard() + '</div>' +
      '<div class="ins-row ins-row--mix">' + spendPositionCard() + hoursLineCard() + '</div>';
  };
})(window.V1);
