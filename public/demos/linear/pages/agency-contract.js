// =====================================================================
//  FLEX WORK V1 · pages/agency-contract  (IA version: V1)
//  ---------------------------------------------------------------------
//  Agencies → agency detail → "Update this contract": the 2-step Update
//  Agency Contract flow.
//
//  Step 1 — agency details: contract start date (locked to today while
//  "Apply changes immediately" is checked), the read-only agency name and
//  operating states, and the editable Operating District(s) multi-select.
//  Step 2 — pricing configuration: per-district bulk Agency Markup %
//  (pre-populates every position markup in that district), then the
//  pricing summary — District + Positions filters over per-position cards
//  with an Accepting toggle, a Position markup % and the tiered Solid /
//  Outstanding / Epic pay-rate inputs; bill rates recalculate live from
//  pay × (1 + markup %).
//
//  Submitting writes the edited markups, pay rates and Accepting flags
//  back into the org's agency rate card (the Pricing Configuration
//  Contract card on the agency detail) and prepends a Contract Updated
//  entry to the record's Logs.
//
//  Registers window.V1.pages.agencyContract = { render, wire, start }.
//  Loaded AFTER core.js; consumed by app.js (agencyTab === "contract").
// =====================================================================
(function (V1) {
  "use strict";
  var ico = V1.ico, esc = V1.escapeHtml;

  var AP = V1.org().agencyProfile;

  function money(n) { return ((V1.csym && V1.csym()) || "$") + n.toFixed(2); }
  function num(v) { var n = parseFloat(String(v).replace(/[^0-9.]/g, "")); return isNaN(n) ? null : n; }
  function bill(pay, mk) { return pay * (1 + mk / 100); }
  function pad2(n) { return n < 10 ? "0" + n : "" + n; }
  function todayMdy() {
    var d = new Date();
    return pad2(d.getMonth() + 1) + "/" + pad2(d.getDate()) + "/" + d.getFullYear();
  }
  function nowClock() {
    var d = new Date(), h = d.getHours(), m = pad2(d.getMinutes());
    var ap = h >= 12 ? "PM" : "AM"; h = (h % 12) || 12;
    return h + ":" + m + " " + ap;
  }

  // ---------- Flow state -------------------------------------------------
  // Built fresh each time the flow is entered; a working copy of the rate
  // card so Cancel discards everything.
  function start() {
    var state = V1.state;
    if (!state.agencyDetail) {
      var sp = V1.org().spine;
      state.agencyDetail = { variant: "active", name: sp.agency, domain: sp.agencyDomain };
    }
    var work = {};
    Object.keys(AP.pricing).forEach(function (k) {
      var d = AP.pricing[k];
      work[k] = d.rows.map(function (r) {
        return { name: r[0], markup: r[1] == null ? d.markup : r[1], pay: [r[2], r[3], r[4]], on: !!r[5] };
      });
    });
    var keys = Object.keys(AP.pricing);
    var bulk = {};
    keys.forEach(function (k) { bulk[k] = ""; });
    state.contract = {
      step: 1,
      startDate: todayMdy(),
      applyNow: true,
      states: AP.states.split(", ").filter(Boolean),
      all: keys.map(function (k) { return { key: k, label: AP.pricing[k].label }; }),
      selected: keys.slice(),
      bulk: bulk,
      sumDist: keys[0],
      posFilter: [],
      work: work,
      dd: null,            // open dropdown: "districts" | "positions" | null
    };
    state.agencyTab = "contract";
  }

  // ---------- Shared fragments -------------------------------------------
  function crumbs() {
    var ag = V1.state.agencyDetail || {};
    var listLabel = ag.variant === "invited" ? "Agency Invites" : "Active Agencies";
    return V1.crumb([
      { label: "Agencies", act: "noop" },
      { label: listLabel, act: "agency-list" },
      { label: esc(ag.name || ""), act: "agency-detail" },
      { label: "Update Agency Contract" },
    ]);
  }

  function head(step) {
    return '<div class="agl-head">' +
      '<span class="agl-head-ico">' + ico("EnvelopeOpenText") + '</span>' +
      '<h1 class="agl-title">Update Agency Contract (Step ' + step + '/2)</h1>' +
    '</div>';
  }

  function label(text, required) {
    return '<div class="ctr-label">' + (required ? '<span class="ctr-req">*</span> ' : "") + text + '</div>';
  }

  // ---------- Step 1 · Agency details --------------------------------------
  function renderStep1(c) {
    var ag = V1.state.agencyDetail || {};

    var stateTags = c.states.map(function (s) {
      return '<span class="ctr-tag">' + esc(s) + '</span>';
    }).join("");

    var distTags = c.selected.map(function (k) {
      var d = c.all.filter(function (o) { return o.key === k; })[0];
      return '<span class="ctr-tag">' + esc(d ? d.label : k) +
        '<button class="ctr-tag-x" data-remove-district="' + esc(k) + '" aria-label="Remove ' + esc(d ? d.label : k) + '">' + ico("X") + '</button></span>';
    }).join("") || '<span class="ctr-tagbox-ph">Select districts</span>';

    var ddRows = c.all.map(function (o) {
      var on = c.selected.indexOf(o.key) !== -1;
      return '<button class="ctr-dd-row' + (on ? " is-on" : "") + '" data-dd-district="' + esc(o.key) + '" type="button">' +
        '<span class="ctr-dd-check">' + ico("Check") + '</span>' + esc(o.label) + '</button>';
    }).join("");

    return crumbs() +
    '<div class="agl-card ctr-card">' +
      head(1) +
      '<div class="ctr-body">' +
        '<div class="ctr-banner">' + ico("Information") + '<span>Updating this contract will send the client a new contract.</span></div>' +
        '<h2 class="ctr-lead">Please enter in the agency details before progressing to pricing configuration</h2>' +

        '<div class="ctr-fields">' +
          '<div class="ctr-fieldrow">' +
            label("Contract Start Date", true) +
            '<div class="ctr-datewrap">' +
              '<input class="ctr-input ctr-date" id="ctr-start" type="text" value="' + esc(c.startDate) + '" ' +
                'placeholder="mm/dd/yyyy" autocomplete="off"' + (c.applyNow ? " disabled" : "") + ' aria-label="Contract Start Date">' +
              ico("CalendarDays", "ctr-date-ico") +
            '</div>' +
            '<label class="ctr-check">' +
              '<input type="checkbox" id="ctr-apply"' + (c.applyNow ? " checked" : "") + '>' +
              '<span class="ctr-check-box" aria-hidden="true"></span>' +
              '<span class="ctr-check-label">Apply changes immediately</span>' +
            '</label>' +
          '</div>' +

          '<div class="ctr-fieldrow">' +
            label("Agency Name", true) +
            '<input class="ctr-input" type="text" value="' + esc(ag.name || "") + '" disabled aria-label="Agency Name">' +
          '</div>' +

          '<div class="ctr-fieldrow">' +
            label("Operating State(s)", true) +
            '<div class="ctr-tagbox is-locked" aria-label="Operating States">' + stateTags + '</div>' +
          '</div>' +

          '<div class="ctr-fieldrow">' +
            label("Operating District(s)", true) +
            '<div class="ctr-dd-wrap">' +
              '<div class="ctr-tagbox" data-dd="districts" role="button" tabindex="0" aria-label="Operating Districts" aria-expanded="' + (c.dd === "districts" ? "true" : "false") + '">' + distTags + '</div>' +
              (c.dd === "districts" ? '<div class="ctr-dd">' + ddRows + '</div>' : "") +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>' +
    '<div class="ctr-actions">' +
      '<button class="proto-btn proto-btn--secondary" data-ctr="cancel" type="button">Cancel</button>' +
      '<button class="proto-btn proto-btn--primary" data-ctr="continue" type="button"' + (c.selected.length ? "" : " disabled") + '>Continue</button>' +
    '</div>';
  }

  // ---------- Step 2 · Pricing configuration -------------------------------
  function rateCell(lbl, inner) {
    return '<div class="ctr-rate">' + label(lbl) + inner + '</div>';
  }

  function posCard(w, i, off) {
    var dis = off ? " disabled" : "";
    var rates = "";
    var tiers = ["Solid", "Outstanding", "Epic"];
    tiers.forEach(function (t, j) {
      rates += rateCell(t + " Pay Rate",
        '<input class="ctr-input ctr-pay" data-pay="' + i + ":" + j + '" type="text" inputmode="decimal" ' +
          'value="' + esc(money(w.pay[j])) + '"' + dis + ' aria-label="' + t + ' Pay Rate">');
      rates += rateCell(t + " Bill Rate",
        '<div class="ctr-bill" data-bill="' + i + ":" + j + '">' + esc(money(bill(w.pay[j], w.markup))) + '</div>');
    });
    return '<div class="ctr-pos' + (off ? " is-off" : "") + '" data-pos-card="' + i + '">' +
      '<div class="ctr-pos-head">' +
        '<h4 class="ctr-pos-name">' + esc(w.name) + '</h4>' +
        '<button class="ff-switch" role="switch" aria-checked="' + (off ? "false" : "true") + '" data-pos-toggle="' + i + '" ' +
          'aria-label="Accepting ' + esc(w.name) + '" type="button">' +
          '<span class="ff-switch-track"><span class="ff-switch-thumb"></span></span>' +
        '</button>' +
      '</div>' +
      '<div class="ctr-pos-body">' +
        '<div class="ctr-pos-markup">' +
          label("Position markup %") +
          '<input class="ctr-input ctr-mk" data-mk="' + i + '" type="text" inputmode="decimal" value="' + esc(String(w.markup)) + '"' + dis + ' aria-label="Position markup % for ' + esc(w.name) + '">' +
        '</div>' +
        '<div class="ctr-rates">' + rates + '</div>' +
      '</div>' +
    '</div>';
  }

  function renderStep2(c) {
    // per-district bulk markup rows (selected districts only)
    var bulkRows = c.selected.map(function (k) {
      var d = c.all.filter(function (o) { return o.key === k; })[0];
      return '<div class="ctr-bulk-name">' + esc(d ? d.label : k) + '</div>' +
        '<input class="ctr-input ctr-bulk-input" data-bulk="' + esc(k) + '" type="text" inputmode="decimal" ' +
          'placeholder="%" value="' + esc(String(c.bulk[k] || "")) + '" aria-label="Agency Markup % for ' + esc(d ? d.label : k) + '">';
    }).join("");

    // summary district select (selected districts only)
    if (c.selected.indexOf(c.sumDist) === -1) c.sumDist = c.selected[0];
    var distOpts = c.selected.map(function (k) {
      var d = c.all.filter(function (o) { return o.key === k; })[0];
      return '<option value="' + esc(k) + '"' + (k === c.sumDist ? " selected" : "") + '>' + esc(d ? d.label : k) + '</option>';
    }).join("");

    // positions multi-select filter
    var work = c.work[c.sumDist] || [];
    var posDisplay = c.posFilter.length
      ? c.posFilter.join(", ")
      : '<span class="ctr-msel-ph">Select multiple if needed</span>';
    var posRows = work.map(function (w) {
      var on = c.posFilter.indexOf(w.name) !== -1;
      return '<button class="ctr-dd-row' + (on ? " is-on" : "") + '" data-dd-pos="' + esc(w.name) + '" type="button">' +
        '<span class="ctr-dd-check">' + ico("Check") + '</span>' + esc(w.name) + '</button>';
    }).join("");

    var cards = work.map(function (w, i) {
      if (c.posFilter.length && c.posFilter.indexOf(w.name) === -1) return "";
      return posCard(w, i, !w.on);
    }).join("");

    return crumbs() +
    '<div class="agl-card ctr-card">' +
      head(2) +
      '<div class="ctr-body">' +
        '<h2 class="ctr-h">Pricing configuration</h2>' +
        '<p class="ctr-p">Pre-populate bill rates in bulk based on a markup % from pay rates.</p>' +
        '<p class="ctr-p">If you don’t see desired districts listed below, make sure you selected them on previous step.</p>' +

        '<div class="ctr-bulk">' +
          '<div class="ctr-label">Districts</div>' +
          '<div class="ctr-label"><span class="ctr-req">*</span> Agency Markup %</div>' +
          bulkRows +
        '</div>' +

        '<h2 class="ctr-h">View pricing summary based on markup</h2>' +
        '<p class="ctr-p">Pay rates can be individually edited. Bill rates are calculated based on the markup %</p>' +

        '<div class="ctr-sum-controls">' +
          '<div class="ctr-sum-field">' +
            label("District") +
            '<span class="proto-select"><select id="ctr-district" aria-label="District">' + distOpts + '</select></span>' +
          '</div>' +
          '<div class="ctr-sum-field">' +
            label("Positions") +
            '<div class="ctr-dd-wrap">' +
              '<button class="ctr-msel" data-dd="positions" type="button" aria-expanded="' + (c.dd === "positions" ? "true" : "false") + '">' +
                '<span class="ctr-msel-text">' + posDisplay + '</span>' + ico("ChevronDown", "ctr-msel-chev") +
              '</button>' +
              (c.dd === "positions" ? '<div class="ctr-dd">' + posRows + '</div>' : "") +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="ctr-cards">' + cards + '</div>' +
      '</div>' +
    '</div>' +
    '<div class="ctr-actions">' +
      '<button class="proto-btn proto-btn--ghost" data-ctr="cancel" type="button">Cancel</button>' +
      '<button class="proto-btn proto-btn--secondary" data-ctr="back" type="button">Back</button>' +
      '<button class="proto-btn proto-btn--primary" data-ctr="submit" type="button">Update Agency Contract</button>' +
    '</div>';
  }

  function render() {
    var c = V1.state.contract;
    if (!c) { start(); c = V1.state.contract; }
    return c.step === 2 ? renderStep2(c) : renderStep1(c);
  }

  // ---------- Submit — write the working copy back to the rate card --------
  function commit(c) {
    c.selected.forEach(function (k) {
      var d = AP.pricing[k];
      if (!d || !c.work[k]) return;
      var bulkVal = num(c.bulk[k]);
      if (bulkVal != null) d.markup = bulkVal;
      c.work[k].forEach(function (w, i) {
        var r = d.rows[i];
        if (!r) return;
        r[1] = w.markup === d.markup ? null : w.markup;
        r[2] = w.pay[0]; r[3] = w.pay[1]; r[4] = w.pay[2];
        r[5] = w.on;
      });
    });
    var labels = c.selected.map(function (k) { return AP.pricing[k] ? AP.pricing[k].label : k; });
    AP.logs.unshift({
      time: [todayMdy(), nowClock()],
      action: "Contract Updated",
      user: V1.USER.fullName,
      meta: [
        ["Districts", labels.join(", ")],
        ["Effective", c.applyNow ? "Immediately" : c.startDate],
      ],
    });
  }

  // ---------- Wiring --------------------------------------------------------
  function leave() {
    V1.state.contract = null;
    V1.state.agencyTab = "detail";
    V1.render();
    window.scrollTo(0, 0);
  }

  function wire(app) {
    var state = V1.state;
    var c = state.contract;
    if (!c) return;

    // ----- shared: dropdown open/close + footer actions -----
    app.querySelectorAll("[data-dd]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-dd");
        c.dd = c.dd === id ? null : id;
        V1.render();
      });
      b.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); b.click(); }
      });
    });

    app.querySelectorAll("[data-ctr]").forEach(function (b) {
      b.addEventListener("click", function () {
        var a = b.getAttribute("data-ctr");
        if (a === "cancel") { leave(); return; }
        if (a === "back") { c.step = 1; c.dd = null; V1.render(); window.scrollTo(0, 0); return; }
        if (a === "continue") {
          if (!c.selected.length) return;
          c.step = 2; c.dd = null; V1.render(); window.scrollTo(0, 0); return;
        }
        if (a === "submit") {
          var ag = state.agencyDetail || {};
          commit(c);
          state.contract = null;
          state.agencyTab = "detail";
          state.openAcc.pricing = true;
          V1.render();
          window.scrollTo(0, 0);
          V1.toast("Contract updated — a new contract was sent to " + (ag.name || "the agency"));
        }
      });
    });

    if (c.step === 1) {
      // apply-immediately checkbox locks the start date to today
      var apply = app.querySelector("#ctr-apply");
      if (apply) apply.addEventListener("change", function () {
        c.applyNow = apply.checked;
        if (c.applyNow) c.startDate = todayMdy();
        V1.render();
      });
      var date = app.querySelector("#ctr-start");
      if (date) date.addEventListener("input", function () { c.startDate = date.value; });

      // district tag remove ×
      app.querySelectorAll("[data-remove-district]").forEach(function (b) {
        b.addEventListener("click", function (e) {
          e.stopPropagation();
          var k = b.getAttribute("data-remove-district");
          c.selected = c.selected.filter(function (x) { return x !== k; });
          V1.render();
        });
      });

      // dropdown rows toggle district membership (dropdown stays open)
      app.querySelectorAll("[data-dd-district]").forEach(function (b) {
        b.addEventListener("click", function (e) {
          e.stopPropagation();
          var k = b.getAttribute("data-dd-district");
          var at = c.selected.indexOf(k);
          if (at === -1) {
            // keep the original district order
            c.selected = c.all.map(function (o) { return o.key; })
              .filter(function (key) { return key === k || c.selected.indexOf(key) !== -1; });
          } else {
            c.selected.splice(at, 1);
          }
          V1.render();
        });
      });
      return;
    }

    // ----- step 2 -----
    var work = c.work[c.sumDist] || [];

    // live in-place recalc of one card's bill cells (no re-render → no focus loss)
    function refreshBills(i) {
      var w = work[i];
      for (var j = 0; j < 3; j++) {
        var cell = app.querySelector('[data-bill="' + i + ":" + j + '"]');
        if (cell) cell.textContent = money(bill(w.pay[j], w.markup));
      }
    }

    // bulk district markup — pre-populates every position markup in that district
    app.querySelectorAll("[data-bulk]").forEach(function (input) {
      input.addEventListener("input", function () {
        var k = input.getAttribute("data-bulk");
        c.bulk[k] = input.value;
        var v = num(input.value);
        if (v == null) return;
        (c.work[k] || []).forEach(function (w) { w.markup = v; });
        if (k === c.sumDist) {
          app.querySelectorAll("[data-mk]").forEach(function (mk) { mk.value = String(v); });
          work.forEach(function (_, i) { refreshBills(i); });
        }
      });
    });

    // per-position markup %
    app.querySelectorAll("[data-mk]").forEach(function (input) {
      input.addEventListener("input", function () {
        var i = parseInt(input.getAttribute("data-mk"), 10);
        var v = num(input.value);
        if (v == null || !work[i]) return;
        work[i].markup = v;
        refreshBills(i);
      });
    });

    // pay rate inputs — bill rate recalculates as you type
    app.querySelectorAll("[data-pay]").forEach(function (input) {
      var at = input.getAttribute("data-pay").split(":");
      var i = parseInt(at[0], 10), j = parseInt(at[1], 10);
      input.addEventListener("input", function () {
        var v = num(input.value);
        if (v == null || !work[i]) return;
        work[i].pay[j] = v;
        var cell = app.querySelector('[data-bill="' + i + ":" + j + '"]');
        if (cell) cell.textContent = money(bill(v, work[i].markup));
      });
      input.addEventListener("blur", function () {
        var v = num(input.value);
        if (v != null) input.value = money(v);
      });
    });

    // Accepting toggle per position card
    app.querySelectorAll("[data-pos-toggle]").forEach(function (b) {
      b.addEventListener("click", function () {
        var i = parseInt(b.getAttribute("data-pos-toggle"), 10);
        if (work[i]) { work[i].on = !work[i].on; V1.render(); }
      });
    });

    // summary district select
    var dist = app.querySelector("#ctr-district");
    if (dist) dist.addEventListener("change", function () {
      c.sumDist = dist.value;
      c.posFilter = [];
      V1.render();
    });

    // positions filter rows (dropdown stays open)
    app.querySelectorAll("[data-dd-pos]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        var name = b.getAttribute("data-dd-pos");
        var at = c.posFilter.indexOf(name);
        if (at === -1) c.posFilter.push(name); else c.posFilter.splice(at, 1);
        V1.render();
      });
    });
  }

  // Close any open dropdown on an outside click — bound ONCE; the flow's
  // elements are rebuilt each render but this survives on document.
  if (!V1._ctrDocClose) {
    V1._ctrDocClose = true;
    document.addEventListener("click", function (e) {
      var c = V1.state && V1.state.contract;
      if (!c || !c.dd) return;
      if (e.target.closest && e.target.closest(".ctr-dd-wrap")) return;
      c.dd = null;
      V1.render();
    });
  }

  V1.pages.agencyContract = { id: "agency-contract", render: render, wire: wire, start: start };
})(window.V1);
