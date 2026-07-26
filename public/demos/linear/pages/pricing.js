// =====================================================================
//  FLEX WORK V1 · pages/pricing  (IA version: V1)
//  ---------------------------------------------------------------------
//  Settings → Pricing: the rate-automation upload flow. Download the
//  pre-filled .xlsx template, drop a real .xlsx / .xls / .csv, and the
//  engine previews what it read (areas, job types, role mappings,
//  contracts), visualises how a charge rate is built from a worker's
//  base pay, and lists the computed rate card before it is applied.
//
//  Registers window.V1.pages.pricing = { render, wire }.
//  Loaded AFTER core.js + pages/rate-engine.js.
// =====================================================================
(function (V1) {
  "use strict";
  var ico = V1.ico, gbp = V1.gbp, esc = V1.escapeHtml, eng = V1.engine;

  // ---------- Settings → Pricing (rate automation upload + engine) ----------
  function render() {
    var state = V1.state;
    var u = state.upload;
    var structured = u && u.parsed && u.parsed.detected;
    var head = V1.crumb([
      { label: "Settings", act: "settings-root" },
      { label: "Configuration", act: "noop" },
      { label: "Pricing" },
    ]) +
    '<div class="proto-page-head"><h1>Pricing</h1>' +
    '<p>Upload an agency rate card to map every net-pay job to a rate-card role, then let the pay rate engine build charge rates from your agency on-costs and margin.</p></div>';

    var banner = (u && u.processed)
      ? '<div class="proto-banner">' + ico("Check") +
          '<div class="bn-text"><b>Rate automation applied.</b> ' + (structured ? eng.buildRateCard(u.parsed, state.engine).length + ' computed rates' : (u.rows.length + ' rates')) + ' from <b>' + esc(u.name) + '</b> were queued for approval and take effect on activation.</div>' +
        '</div>'
      : "";

    // Step 1 — download template
    var step1 =
      '<div class="proto-step is-done">' +
        '<div class="proto-step-num">' + ico("Check") + '</div>' +
        '<div class="proto-step-body">' +
          '<h3>Download the rate card template</h3>' +
          '<p>The template carries the reference tables the engine reads — areas in scope, job-type matching, contracts to include and rate-card role names.</p>' +
          '<button class="proto-btn proto-btn--secondary" data-act="download-template">' + ico("FileDownload") + 'Download template (.xlsx)</button>' +
        '</div>' +
      '</div>';

    // Step 2 — upload
    var dropOrFile;
    if (u) {
      var meta = structured
        ? (u.parsed.roleMatching.filter(function (m) { return m.role; }).length + ' roles · ' + u.parsed.jobTypes.length + ' job mappings')
        : (V1.fmtSize(u.size) + ' · ' + u.rows.length + ' rows detected');
      dropOrFile =
        '<div class="proto-filechip">' + ico("Excel", "fc-ico") +
          '<div class="fc-main"><div class="fc-name">' + esc(u.name) + '</div>' +
          '<div class="fc-meta">' + meta + '</div></div>' +
          '<button class="fc-x" data-act="remove-file" aria-label="Remove file">' + ico("X") + '</button>' +
        '</div>';
    } else {
      dropOrFile =
        '<div class="proto-dropzone" id="dropzone" tabindex="0" role="button" aria-label="Upload rate file">' +
          ico("FileUpload", "dz-ico") +
          '<div class="dz-title">Drag and drop your rate file</div>' +
          '<div class="dz-sub">or <span class="dz-browse">browse</span> &middot; .xlsx, .xls or .csv</div>' +
        '</div>' +
        '<input type="file" id="fileinput" accept=".xlsx,.xls,.csv" style="display:none" />';
    }
    var step2 =
      '<div class="proto-step' + (u ? " is-done" : "") + '">' +
        '<div class="proto-step-num">' + (u ? ico("Check") : "2") + '</div>' +
        '<div class="proto-step-body">' +
          '<h3>Upload your completed rate card</h3>' +
          '<p>We validate the reference tables and preview every computed rate before anything changes.</p>' +
          dropOrFile +
        '</div>' +
      '</div>';

    var uploadCard =
      '<div class="proto-card" style="padding:var(--evr-spacing-lg)">' +
        '<div class="proto-steps">' + step1 + step2 + '</div>' +
        (u && !structured ? flatPreview(u) : "") +
      '</div>';

    if (!structured) return head + banner + uploadCard;

    return head + banner + uploadCard +
      summaryCard(u.parsed) +
      engineCard(u.parsed) +
      computedCard(u.parsed, u.processed);
  }

  // Flat preview for the simple (non-reference) template.
  function flatPreview(u) {
    var theadCells = u.cols.map(function (c) { return '<th>' + esc(String(c)) + '</th>'; }).join("");
    var rowsHtml = u.rows.slice(0, 8).map(function (r) {
      return '<tr>' + u.cols.map(function (c, i) {
        var val = r[i] == null ? "" : r[i];
        var isNum = typeof val === "number" || (i >= 3 && i <= 5);
        return '<td class="' + (isNum ? "num" : "") + '">' + esc(String(val)) + '</td>';
      }).join("") + '</tr>';
    }).join("");
    var more = u.rows.length > 8 ? '<p class="muted" style="margin:10px 0 0;font:var(--evr-body2)">Showing 8 of ' + u.rows.length + ' rows.</p>' : "";
    return '<hr class="proto-divider" /><div class="proto-section-title">Preview</div>' +
      '<div class="proto-table-wrap"><table class="proto-table"><thead><tr>' + theadCells + '</tr></thead><tbody>' + rowsHtml + '</tbody></table></div>' + more +
      '<div style="display:flex;gap:12px;margin-top:20px">' +
        '<button class="proto-btn proto-btn--primary" data-act="process"' + (u.processed ? " disabled" : "") + '>' + ico("Bolt") + (u.processed ? "Rates applied" : "Apply rate automation") + '</button>' +
        '<button class="proto-btn proto-btn--ghost" data-act="remove-file">Choose a different file</button>' +
      '</div>';
  }

  // ---------- Pricing: "what we read" summary ----------
  function sumcard(icon, value, label) {
    return '<div class="proto-sumcard">' + ico(icon, "sc-ico") +
      '<span class="sc-v">' + value + '</span><div class="sc-l">' + label + '</div></div>';
  }
  function summaryCard(parsed) {
    var areasOn = parsed.areas.filter(function (a) { return a.on; });
    var typeSet = {}; parsed.jobTypes.forEach(function (j) { typeSet[j.jobType] = 1; });
    var jobTypes = Object.keys(typeSet);
    var mapped = parsed.roleMatching.filter(function (m) { return m.role; });
    var contractsOn = parsed.contracts.filter(function (c) { return c.on; });

    var areaChips = parsed.areas.map(function (a) {
      return '<span class="proto-chip ' + (a.on ? "is-on" : "is-off") + '">' + (a.on ? ico("Check") : "") + esc(a.name) + '</span>';
    }).join("");
    var contractChips = parsed.contracts.map(function (c) {
      return '<span class="proto-chip ' + (c.on ? "is-on" : "is-off") + '">' + (c.on ? ico("Check") : "") + esc(c.name) + '</span>';
    }).join("");
    var typeChips = jobTypes.map(function (t) {
      var n = parsed.jobTypes.filter(function (j) { return j.jobType === t; }).length;
      return '<span class="proto-chip">' + ico("Tag") + esc(t) + ' · ' + n + '</span>';
    }).join("");

    return '<div class="proto-card" style="padding:var(--evr-spacing-lg);margin-top:var(--evr-spacing-md)">' +
      '<div class="proto-section-title">What we read from your file</div>' +
      '<div class="proto-summary-grid">' +
        sumcard("Location", String(areasOn.length), 'active <b>' + (areasOn.length === 1 ? "area" : "areas") + '</b> of ' + parsed.areas.length + (areasOn.length ? ' — ' + areasOn.map(function (a) { return a.name; }).join(", ") : "")) +
        sumcard("Tag", String(jobTypes.length), 'job types matched across ' + parsed.jobTypes.length + ' jobs') +
        sumcard("ClipboardPerson", String(mapped.length), 'rate-card roles mapped of ' + parsed.roleMatching.length) +
        sumcard("License", contractsOn.length + '<span style="font:var(--evr-body2);color:var(--evr-content-primary-lowemp)"> / ' + parsed.contracts.length + '</span>', 'contract types included') +
      '</div>' +
      '<div class="proto-set-section-label">Rate card scope — areas</div>' +
      '<div class="proto-chiprow">' + areaChips + '</div>' +
      '<div class="proto-set-section-label">Job types</div>' +
      '<div class="proto-chiprow">' + typeChips + '</div>' +
      '<div class="proto-set-section-label">Contract types included</div>' +
      '<div class="proto-chiprow">' + contractChips + '</div>' +
    '</div>';
  }

  // ---------- Pricing: the pay rate engine ----------
  function flowStage(step, icon, title, sub, out) {
    return '<div class="proto-flow-stage' + (out ? " is-out" : "") + '">' +
      '<div class="fs-ico">' + ico(icon) + '</div>' +
      '<div class="fs-step">' + step + '</div>' +
      '<div class="fs-title">' + title + '</div>' +
      '<div class="fs-sub">' + sub + '</div></div>';
  }
  function flowArrow() { return '<div class="proto-flow-arrow">' + ico("ChevronRight") + '</div>'; }

  function buildRow(label, pctText, val, charge, fillCls, kind) {
    var w = Math.max(2, Math.min(100, val / charge * 100));
    var cls = "proto-build-row" + (kind === "subtotal" ? " is-subtotal" : kind === "total" ? " is-total" : "");
    var valCls = "br-val" + (kind === "add" ? " is-add" : "");
    var sign = kind === "add" ? "+" : "";
    return '<div class="' + cls + '">' +
      '<div class="br-label">' + label + (pctText ? '<span class="br-pct">' + pctText + '</span>' : "") + '</div>' +
      '<div class="proto-build-track"><div class="proto-build-fill ' + fillCls + '" style="width:' + w.toFixed(1) + '%"></div></div>' +
      '<div class="' + valCls + '">' + sign + gbp(val) + '</div>' +
    '</div>';
  }

  function engineCard(parsed) {
    var state = V1.state;
    var engine = state.engine;
    var rows = eng.buildRateCard(parsed, engine);
    if (!rows.length) return "";
    if (state.exampleRole >= rows.length) state.exampleRole = 0;
    var ex = rows[state.exampleRole];
    var c = ex.calc;
    var onParts = c.parts.filter(function (p) { return p.on; });

    var flow =
      '<div class="proto-flow">' +
        flowStage("Input", "Wallet", "Net pay rate", "From the net-pay rate table") + flowArrow() +
        flowStage("Step 1", "Tag", "Classify job type", "Job-type &amp; role matching") + flowArrow() +
        flowStage("Step 2", "Calculate", "Statutory on-costs", "Holiday, NI, pension, levy") + flowArrow() +
        flowStage("Step 3", "Scale", "Agency margin", engine.margin + "% build-up") + flowArrow() +
        flowStage("Output", "MoneyBag", "Charge rate", "What the client is billed", true) +
      '</div>';

    var roleOpts = rows.map(function (r, i) {
      return '<option value="' + i + '"' + (i === state.exampleRole ? " selected" : "") + '>' + esc(r.role) + " — " + esc(r.jobType) + '</option>';
    }).join("");

    var build = '<div class="proto-build">' +
      buildRow("Base pay rate", "net", c.base, c.charge, "is-base", "val");
    onParts.forEach(function (p) {
      build += buildRow(p.label, p.pct.toFixed(2) + "%", p.amt, c.charge, "is-oncost", "add");
    });
    build += buildRow("Pay cost", "to employ", c.payCost, c.charge, "is-base", "subtotal") +
      buildRow("Agency margin", engine.margin + "%", c.marginAmt, c.charge, "is-margin", "add") +
      buildRow("Charge rate", "billed / hr", c.charge, c.charge, "is-base", "total") +
      '</div>';

    var trace = '<div class="proto-example-side">' +
      '<div class="es-title">Why this rate</div>' +
      '<div class="proto-trace">' +
        '<div class="proto-trace-row"><div class="tr-k">Net-pay job</div><div class="tr-v">' + esc(ex.netJob) + '</div></div>' +
        '<div class="proto-trace-row"><div class="tr-k">Job type</div><div class="tr-v"><span class="tr-tag">' + esc(ex.jobType) + '</span></div></div>' +
        '<div class="proto-trace-row"><div class="tr-k">Rate-card role</div><div class="tr-v">' + esc(ex.role) + '</div></div>' +
        '<div class="proto-trace-row"><div class="tr-k">On-costs</div><div class="tr-v">' + gbp(c.oncost) + " · " + (c.oncost / c.base * 100).toFixed(1) + '% of base</div></div>' +
        '<div class="proto-trace-row"><div class="tr-k">OT rate (' + engine.ot + '×)</div><div class="tr-v">' + gbp(c.base * engine.ot) + '/hr</div></div>' +
      '</div>' +
      '<div class="proto-margin-callout"><span class="mc-l">Effective margin</span><span class="mc-v">' + c.marginPctOfCharge.toFixed(1) + '%</span></div>' +
    '</div>';

    return '<div class="proto-card" style="padding:var(--evr-spacing-lg);margin-top:var(--evr-spacing-md)">' +
      '<div class="proto-engine-head"><h2>Pay rate engine</h2><p>How a charge rate is built from a worker’s base pay.</p></div>' +
      flow +
      '<div class="proto-engine-panel">' +
        '<div><div class="proto-build-head"><span class="bh-label">Worked example</span>' +
          '<span class="proto-select"><select id="roleselect" aria-label="Choose a role">' + roleOpts + '</select></span></div>' +
          build + '</div>' +
        trace +
      '</div>' +
      '<div class="proto-engine-note">' + ico("Information") +
        '<p>On-costs and margin come from this agency’s engine settings. Change them in <b>Agencies → Bright Staffing → Pricing Configuration Contract</b> and every rate here recalculates. ' +
        '<button class="proto-linkbtn" data-act="open-agency-settings" style="margin-top:8px;padding:8px 14px;font-size:13px">' + ico("Settings") + 'Open agency engine settings</button></p>' +
      '</div>' +
    '</div>';
  }

  // ---------- Pricing: computed rate card output ----------
  function computedCard(parsed, processed) {
    var rows = eng.buildRateCard(parsed, V1.state.engine);
    if (!rows.length) return "";
    var body = rows.map(function (r) {
      return '<tr><td>' + esc(r.role) + '</td>' +
        '<td>' + esc(r.jobType) + '</td>' +
        '<td class="num">' + gbp(r.calc.base) + '</td>' +
        '<td class="num">' + gbp(r.calc.payCost) + '</td>' +
        '<td class="num">' + gbp(r.calc.marginAmt) + '</td>' +
        '<td class="num" style="font-weight:700;color:var(--evr-interactive-primary-default)">' + gbp(r.calc.charge) + '</td></tr>';
    }).join("");

    return '<div class="proto-card" style="padding:var(--evr-spacing-lg);margin-top:var(--evr-spacing-md)">' +
      '<div class="proto-section-title">Computed rate card — ' + rows.length + ' roles</div>' +
      '<div class="proto-table-wrap"><table class="proto-table"><thead><tr>' +
        '<th>Rate-card role</th><th>Job type</th><th>Base pay</th><th>Pay cost</th><th>Margin</th><th>Charge rate</th>' +
      '</tr></thead><tbody>' + body + '</tbody></table></div>' +
      '<div class="proto-set-actions">' +
        '<button class="proto-btn proto-btn--primary" data-act="process"' + (processed ? " disabled" : "") + '>' + ico("Bolt") + (processed ? "Rates applied" : "Apply rate automation") + '</button>' +
        '<button class="proto-btn proto-btn--ghost" data-act="remove-file">Choose a different file</button>' +
      '</div>' +
    '</div>';
  }

  // ---------- Page-specific event wiring ----------
  function wire(app) {
    // file upload (dropzone + input)
    var dz = app.querySelector("#dropzone");
    var fi = app.querySelector("#fileinput");
    if (dz && fi) {
      dz.addEventListener("click", function () { fi.click(); });
      dz.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fi.click(); } });
      ["dragenter", "dragover"].forEach(function (ev) { dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.add("is-drag"); }); });
      ["dragleave", "drop"].forEach(function (ev) { dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.remove("is-drag"); }); });
      dz.addEventListener("drop", function (e) { if (e.dataTransfer.files && e.dataTransfer.files[0]) V1.engine.handleFile(e.dataTransfer.files[0]); });
      fi.addEventListener("change", function () { if (fi.files && fi.files[0]) V1.engine.handleFile(fi.files[0]); });
    }

    // worked-example role selector
    var rs = app.querySelector("#roleselect");
    if (rs) rs.addEventListener("change", function () { V1.state.exampleRole = parseInt(rs.value, 10) || 0; V1.render(); });
  }

  V1.pages.pricing = { id: "pricing", render: render, wire: wire };
})(window.V1);
