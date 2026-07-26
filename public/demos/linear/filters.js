// =====================================================================
//  FLEX WORK V1 · filters  (global, app-wide)
//  ---------------------------------------------------------------------
//  Registers V1.filters.enhance(root), called at the end of every render
//  (see app.js). It turns every inert filter pill into an interactive
//  checkbox popover, matching the V1 product 1:1:
//
//    1. Clicking a filter pill opens a popover anchored beneath it with a
//       title and the filter's available values rendered as checkboxes,
//       plus an "Update" pill button (DS secondary button).
//    2. Checking ≥1 value and pressing Update applies the filter: the pill
//       turns into the active sky-blue chip with a white × clear badge,
//       the table's rows are narrowed to the chosen values, and the
//       "Showing X to Y of Z entries" line + pager reflect the result.
//    3. Clicking the × on an active pill clears just that filter.
//
//  Applies globally to every value-filter pill in the app — the clients
//  filter pills (.cli-pill), the workforce chips (.wf-chip), the invoice
//  pills (.inv-pill) and the jobs chips (.jobs-filter). It runs AFTER the
//  page modules wire their own (inert) pill handlers and clone-replaces
//  each pill node, so the legacy "isn't part of this prototype" toast is
//  superseded everywhere without editing each page module.
//
//  Where a filter's label matches a visible table column, the checkbox
//  values are derived from that column's distinct values (so filtering is
//  real and visible). Where it maps to an off-column dimension a page has
//  stamped on its rows (data-fv-<slug>), values come from there. Otherwise
//  the filter shows the single "No <Label> Defined" value the V1 product
//  uses for undefined dimensions.
//
//  Applied filter selections live in V1.state.tableFilters keyed by the
//  current view signature, so they survive the page's own re-renders
//  (sort / search / pagination) and are re-applied on each enhance.
// =====================================================================
(function (V1) {
  "use strict";

  // Pills we treat as value filters. (Agency sort pills — .agl-pill — and
  // search/page chrome are deliberately excluded.)
  var PILL_SELECTOR = ".cli-pill, .wf-chip, .inv-pill, .jobs-filter";

  // Footer pieces we adjust while a filter is active.
  var RECORDS_SELECTOR = ".fw-table__records, .agd-foot-summary, .leads-records";
  var PAGER_SELECTOR = ".fw-pagination, .agd-pager, .leads-pagination";
  var SHOW_SELECTOR = ".fw-table__show, .agd-foot-show, .leads-show";

  function slug(s) {
    return String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }

  // A stable key for the currently visible list, so filters apply to the
  // right table and reset when the user navigates to a different one.
  function viewKey() {
    var s = V1.state || {};
    return [s.view, s.clientsSub, s.jobsTab, s.agencySub, s.agencyTab,
      s.companyDetail ? "co" : "", s.settingsItem].join("/");
  }
  function storeFor(key) {
    var all = V1.state.tableFilters || (V1.state.tableFilters = {});
    return all[key] || (all[key] = {});
  }

  // ---- DOM helpers -----------------------------------------------------
  // Nearest ancestor of the pill that also contains the data table.
  function scopeOf(pill, app) {
    var node = pill.parentElement;
    while (node && node !== app) {
      if (node.querySelector("table")) return node;
      node = node.parentElement;
    }
    return app;
  }
  function tableOf(scope) { return scope.querySelector("table"); }
  function recordsOf(scope) {
    var els = scope.querySelectorAll(RECORDS_SELECTOR);
    for (var i = 0; i < els.length; i++) {
      if (/Showing/i.test(els[i].textContent)) return els[i];
    }
    return null;
  }

  // Index of the column whose header label === filter label (case-insensitive).
  function columnIndex(table, label) {
    if (!table) return -1;
    var ths = table.querySelectorAll("thead th");
    var want = String(label).trim().toLowerCase();
    for (var i = 0; i < ths.length; i++) {
      var lab = ths[i].querySelector(".fw-th-label");
      var txt = (lab ? lab.textContent : ths[i].textContent).trim().toLowerCase();
      if (txt && txt === want) return i;
    }
    return -1;
  }
  function bodyRows(table) {
    return table ? Array.prototype.slice.call(table.querySelectorAll("tbody tr")) : [];
  }
  function cellText(row, idx) {
    var c = row.children[idx];
    return c ? c.textContent.trim() : "";
  }

  // The set of selectable values for a filter on a given table.
  function optionsFor(table, label) {
    var seen = {}, out = [];
    var ci = columnIndex(table, label);
    if (ci >= 0) {
      bodyRows(table).forEach(function (r) {
        var v = cellText(r, ci);
        if (v && !seen[v]) { seen[v] = 1; out.push(v); }
      });
      out.sort(function (a, b) { return a.localeCompare(b); });
      if (out.length) return out;
    }
    // Off-column dimension stamped on the rows (data-fv-<slug>)?
    var sl = slug(label);
    bodyRows(table).forEach(function (r) {
      var v = r.getAttribute("data-fv-" + sl);
      if (v != null && v !== "" && !seen[v]) { seen[v] = 1; out.push(v); }
    });
    if (out.length) {
      out.sort(function (a, b) { return a.localeCompare(b); });
      return out;
    }
    // Undefined dimension — the V1 product's single "No <X> Defined" value.
    return ["No " + label + " Defined"];
  }

  // Does a row satisfy one filter (OR across that filter's checked values)?
  function rowMatches(row, table, label, checked) {
    if (!checked || !checked.length) return true;
    var ci = columnIndex(table, label);
    if (ci >= 0) return checked.indexOf(cellText(row, ci)) >= 0;
    var v = row.getAttribute("data-fv-" + slug(label));
    if (v != null) return checked.indexOf(v) >= 0;
    // Synthetic "No <X> Defined" with no backing data: every row qualifies
    // (none of them have the dimension defined) — cosmetic narrowing only.
    return true;
  }

  // ---- Apply the active filters of one scope to its table --------------
  function applyScope(scope, store, pills) {
    var table = tableOf(scope);
    if (!table) return;

    // Active filters limited to the pills present in this scope.
    var labels = pills.map(function (p) { return p.getAttribute("data-flabel"); });
    var active = labels.filter(function (l) { return store[l] && store[l].length; });

    // Reflect each pill's active/idle visual.
    pills.forEach(function (p) { paintPill(p, store[p.getAttribute("data-flabel")]); });

    var rows = bodyRows(table);
    var visible = 0;
    rows.forEach(function (r) {
      var ok = active.every(function (l) { return rowMatches(r, table, l, store[l]); });
      r.style.display = ok ? "" : "none";
      if (ok) visible++;
    });

    var rec = recordsOf(scope);
    var pager = scope.querySelector(PAGER_SELECTOR);
    var show = scope.querySelector(SHOW_SELECTOR);

    if (active.length) {
      if (rec) {
        if (rec.getAttribute("data-fdefault") == null) rec.setAttribute("data-fdefault", rec.textContent);
        rec.textContent = visible === 0
          ? "Showing 0 to 0 of 0 entries"
          : "Showing 1 to " + visible + " of " + visible + " entries";
      }
      if (pager) pager.style.display = "none";
      if (show) show.style.visibility = "hidden";
    } else {
      if (rec && rec.getAttribute("data-fdefault") != null) {
        rec.textContent = rec.getAttribute("data-fdefault");
        rec.removeAttribute("data-fdefault");
      }
      if (pager) pager.style.display = "";
      if (show) show.style.visibility = "";
    }
  }

  // Active pill = sky-blue chip + label + white × clear badge. Idle pill =
  // plain label text.
  function paintPill(pill, checked) {
    var label = pill.getAttribute("data-flabel");
    if (checked && checked.length) {
      pill.classList.add("is-filter-active");
      pill.innerHTML = '<span class="fw-filter-chip-label">' + V1.escapeHtml(label) + "</span>" +
        '<span class="fw-filter-clear" role="button" aria-label="Clear ' + V1.escapeHtml(label) + ' filter">' +
        '<i class="proto-fa"></i></span>';
    } else {
      pill.classList.remove("is-filter-active");
      pill.textContent = label;
    }
  }

  // ============================================================
  //  Popover (singleton on <body>, survives app re-renders)
  // ============================================================
  var pop = null, p8 = {};   // pop element + live binding context

  function buildPop() {
    if (pop) return pop;
    pop = document.createElement("div");
    pop.className = "fw-filter-pop";
    pop.setAttribute("hidden", "");
    pop.innerHTML =
      '<span class="fw-filter-pop__arrow" aria-hidden="true"></span>' +
      '<div class="fw-filter-pop__title"></div>' +
      '<div class="fw-filter-pop__list"></div>' +
      '<div class="fw-filter-pop__divider"></div>' +
      '<div class="fw-filter-pop__foot">' +
        '<button type="button" class="fw-filter-update">Update</button>' +
      '</div>';
    document.body.appendChild(pop);

    // Update commits the draft selection.
    pop.querySelector(".fw-filter-update").addEventListener("click", function () {
      var checked = Array.prototype.slice.call(
        pop.querySelectorAll(".fw-filter-cb input:checked")
      ).map(function (i) { return i.value; });
      if (checked.length) p8.store[p8.label] = checked;
      else delete p8.store[p8.label];
      closePop();
      if (p8.scope) applyScope(p8.scope, p8.store, p8.pills);
    });

    // Toggle the visual checkbox as its row is clicked.
    pop.querySelector(".fw-filter-pop__list").addEventListener("change", function (e) {
      var box = e.target.closest(".fw-filter-cb");
      if (box) box.classList.toggle("is-checked", e.target.checked);
    });
    return pop;
  }

  function openPop(pill, scope, store, pills) {
    buildPop();
    var label = pill.getAttribute("data-flabel");
    p8 = { label: label, scope: scope, store: store, pills: pills };

    pop.querySelector(".fw-filter-pop__title").textContent = label;
    var sel = store[label] || [];
    var opts = optionsFor(tableOf(scope), label);
    pop.querySelector(".fw-filter-pop__list").innerHTML = opts.map(function (v) {
      var on = sel.indexOf(v) >= 0;
      return '<label class="fw-filter-opt">' +
          '<span class="fw-filter-cb' + (on ? " is-checked" : "") + '">' +
            '<input type="checkbox" value="' + V1.escapeHtml(v) + '"' + (on ? " checked" : "") + " />" +
            '<i class="fw-filter-cb__check proto-fa"></i>' +
          "</span>" +
          '<span class="fw-filter-opt__label">' + V1.escapeHtml(v) + "</span>" +
        "</label>";
    }).join("");

    pop.removeAttribute("hidden");
    position(pill);
  }

  function position(pill) {
    var r = pill.getBoundingClientRect();
    pop.style.visibility = "hidden";
    pop.style.left = "0px";
    pop.style.top = "0px";
    var pw = pop.offsetWidth, ph = pop.offsetHeight;
    var margin = 8;
    var left = r.left;
    if (left + pw > window.innerWidth - margin) left = window.innerWidth - margin - pw;
    if (left < margin) left = margin;
    var top = r.bottom + 10;
    if (top + ph > window.innerHeight - margin && r.top - 10 - ph > margin) top = r.top - 10 - ph;
    pop.style.left = left + "px";
    pop.style.top = top + "px";
    // Arrow points at the pill's centre.
    var ax = Math.max(16, Math.min(pw - 24, r.left + r.width / 2 - left));
    pop.querySelector(".fw-filter-pop__arrow").style.left = ax + "px";
    pop.style.visibility = "";
  }

  function closePop() {
    if (pop && !pop.hasAttribute("hidden")) pop.setAttribute("hidden", "");
    p8.openPill = null;
  }
  function popOpen() { return pop && !pop.hasAttribute("hidden"); }

  // Global dismissers — bound once.
  var bound = false;
  function bindGlobals() {
    if (bound) return;
    bound = true;
    document.addEventListener("mousedown", function (e) {
      if (!popOpen()) return;
      if (e.target.closest && (e.target.closest(".fw-filter-pop") || e.target.closest(".is-filter-pill"))) return;
      closePop();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && popOpen()) closePop();
    });
    window.addEventListener("resize", closePop);
    window.addEventListener("scroll", function () { if (popOpen()) closePop(); }, true);
  }

  // ============================================================
  //  Public entry — called after each render.
  // ============================================================
  V1.filters = {
    enhance: function (app) {
      bindGlobals();
      closePop();
      var key = viewKey();
      var store = storeFor(key);

      var found = app.querySelectorAll(PILL_SELECTOR);
      if (!found.length) return;

      // Group pills by scope (table) so a scope can be applied as a set.
      var scopes = [];
      Array.prototype.forEach.call(found, function (old) {
        // Clone-replace to strip the page module's inert click handler.
        var pill = old.cloneNode(true);
        // The freshly rendered pill text IS the plain label.
        var label = (old.getAttribute("data-flabel") || old.textContent || "").trim();
        pill.setAttribute("data-flabel", label);
        pill.classList.add("is-filter-pill");
        old.replaceWith(pill);

        var scope = scopeOf(pill, app);
        var entry = null;
        for (var i = 0; i < scopes.length; i++) if (scopes[i].scope === scope) { entry = scopes[i]; break; }
        if (!entry) { entry = { scope: scope, pills: [] }; scopes.push(entry); }
        entry.pills.push(pill);

        pill.addEventListener("click", function (e) {
          if (e.target.closest && e.target.closest(".fw-filter-clear")) {
            // Clear just this filter.
            delete store[label];
            applyScope(scope, store, entry.pills);
            closePop();
            return;
          }
          if (popOpen() && p8.openPill === pill) { closePop(); return; }
          openPop(pill, scope, store, entry.pills);
          p8.openPill = pill;
        });
      });

      // Initial paint + apply any persisted selections for this view.
      scopes.forEach(function (e) { applyScope(e.scope, store, e.pills); });
    }
  };
})(window.V1);
