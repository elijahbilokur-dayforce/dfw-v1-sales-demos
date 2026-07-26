// =====================================================================
//  FLEX WORK V1 · pages/clients  (IA version: V1)
//  ---------------------------------------------------------------------
//  Clients area — four list pages sharing one module:
//    Companies · Divisions · Units · Sub-Units
//  Each renders the Flex Work V1 Design System "Section" component
//  (fw-section: icon + title header + action button) wrapping the DS
//  "Table" component (fw-table: sortable .fw-th headers, .fw-sort glyphs,
//  zebra rows). A grey search field and a row of filter pills sit in the
//  section body above the table; an open-in-new action ends every row.
//
//  Search and sorting are functional over the local sample (matching the
//  reference screenshots 1:1). Filter pills + Add buttons are inert chrome
//  (answer with a toast). Component classes are styled in styles-clients.css
//  (the fw-* DS vocabulary, brought in scoped under .proto-app).
//  Registers window.V1.pages.clients = { render, wire }.
// =====================================================================
(function (V1) {
  "use strict";
  var ico = V1.ico, esc = V1.escapeHtml;

  // ---- Filter-pill sets ------------------------------------------------
  var PILLS_BASIC = ["District"];
  var PILLS_FULL = ["District", "Sector", "Activation Date", "Booking Managers",
    "Sales Rep", "Account Manager", "Activation Rep", "First Job Date",
    "Past Jobs Count", "Accreditations"];

  // District dimension for the Companies list. It isn't a visible column,
  // so it's stamped on each row as data-fv-district and powers the District
  // filter popover (filters.js derives the checkbox values from it). A
  // couple of accounts have no district set — the "No District Defined"
  // value the V1 product shows.
  var COMPANY_DISTRICT = V1.org().clients.companyDistrict;

  // Parent company each division rolls up to — shown as the record's
  // parent link on the Division Details hero (inert chrome).
  var DIVISION_PARENT = V1.org().clients.divisionParent;

  // ---- Page definitions (columns + rows, 1:1 with the reference) -------
  // Column: { key, label, sort?:"date"|"text"|"currency" }. Rows are arrays
  // aligned to the column order.
  // Page definitions (columns + rows) for the active org's client tables.
  var PAGES = V1.org().clients;

  // ---- Comparators -----------------------------------------------------
  function dateVal(s) {
    var p = String(s).split("/");
    if (p.length !== 3) return 0;
    return parseInt(p[2], 10) * 10000 + parseInt(p[0], 10) * 100 + parseInt(p[1], 10);
  }
  function moneyVal(s) {
    var n = parseFloat(String(s).replace(/[^0-9.\-]/g, ""));
    return isNaN(n) ? 0 : n;
  }

  // Current sort for the active sub-page (persisted per page in app state).
  function curSort() {
    var store = V1.state.clientsSort || (V1.state.clientsSort = {});
    return store[V1.state.clientsSub] || null;
  }
  function setSort(s) {
    var store = V1.state.clientsSort || (V1.state.clientsSort = {});
    store[V1.state.clientsSub] = s;
  }

  function sortedRows(def) {
    var rows = def.rows.slice();
    var s = curSort();
    if (!s) return rows;
    var ci = -1, type = null;
    def.cols.forEach(function (c, i) { if (c.key === s.key) { ci = i; type = c.sort; } });
    if (ci < 0) return rows;
    rows.sort(function (a, b) {
      var av = a[ci], bv = b[ci], d;
      if (type === "date") d = dateVal(av) - dateVal(bv);
      else if (type === "currency") d = moneyVal(av) - moneyVal(bv);
      else d = String(av).toLowerCase().localeCompare(String(bv).toLowerCase());
      return s.dir === "asc" ? d : -d;
    });
    return rows;
  }

  function sortGlyph(c) {
    if (!c.sort) return "";
    var s = curSort();
    if (s && s.key === c.key) return ico(s.dir === "asc" ? "SortUp" : "SortDown", "fw-sort is-on");
    return ico("Sort", "fw-sort");
  }

  // ---- Pagination footer (DS fw-table__footer) ------------------------
  // Page 1 of a realistic total; nav + page-size are inert chrome (toast),
  // matching the Jobs "Requiring Attention" footer treatment.
  function footer(def) {
    var size = 10;
    var total = def.total || def.rows.length;
    var shown = Math.min(size, def.rows.length);
    var lastPage = Math.max(1, Math.ceil(total / size));
    var nums = [1, 2, 3, 4, 5].filter(function (n) { return n <= lastPage; });
    var pages = nums.map(function (n) {
      return '<button class="fw-pg' + (n === 1 ? " active" : "") + '"' +
        (n === 1 ? "" : ' data-page="' + n + '"') + '>' + n + '</button>';
    }).join("");
    var tail = lastPage > 6
      ? '<span class="fw-pg-dots">' + ico("Ellipsis") + '</span>' +
        '<button class="fw-pg" data-page="' + lastPage + '">' + lastPage + '</button>'
      : "";

    return '<div class="fw-table__footer cli-foot">' +
        '<span class="fw-table__records">Showing 1 to ' + shown + ' of ' +
          total.toLocaleString("en-US") + ' entries</span>' +
        '<div class="fw-pagination">' +
          '<button class="fw-pg-icon disabled" aria-label="Previous page">' + ico("ChevronLeft") + '</button>' +
          pages + tail +
          '<button class="fw-pg-icon next" data-page="2" aria-label="Next page">' + ico("ChevronRight") + '</button>' +
        '</div>' +
        '<div class="fw-table__show">' +
          '<span>Show</span>' +
          '<span class="fw-select" data-pagesize tabindex="0" role="button">10' + ico("ChevronDown") + '</span>' +
          '<span>entries</span>' +
        '</div>' +
      '</div>';
  }

  function render() {
    var def = PAGES[V1.state.clientsSub] || PAGES.companies;

    // DS Table headers — .fw-th label + .fw-sort glyph (sortable cols only).
    var heads = def.cols.map(function (c) {
      return '<th' + (c.sort ? ' class="is-sortable" data-sort="' + c.key + '"' : "") + '>' +
          '<span class="fw-th"><span class="fw-th-label">' + esc(c.label) + '</span>' + sortGlyph(c) + '</span>' +
        '</th>';
    }).join("") + '<th class="cli-c-act"></th>';

    var isCompanies = V1.state.clientsSub === "companies";
    var rows = sortedRows(def).map(function (r) {
      var cells = r.map(function (v) { return '<td>' + esc(v) + '</td>'; }).join("");
      var name = r[1];
      if (isCompanies) {
        // company rows open the company record detail (row + open icon)
        return '<tr class="cli-row cli-row--link" data-company-row' +
            ' data-fv-district="' + esc(COMPANY_DISTRICT[name] || "No District Defined") + '"' +
            ' data-c-name="' + esc(name) + '"' +
            ' data-c-joined="' + esc(r[0]) + '"' +
            ' data-c-divisions="' + esc(r[2]) + '"' +
            ' data-c-units="' + esc(r[3]) + '"' +
            ' data-c-gross="' + esc(r[4]) + '">' + cells +
          '<td class="cli-c-act"><span class="cli-open" aria-hidden="true">' +
            ico("ExternalLink") + '</span></td>' +
        '</tr>';
      }
      // division / unit / sub-unit rows open the record detail page
      var sub = V1.state.clientsSub, attrs = '';
      if (sub === "divisions") {
        attrs = ' data-rec-kind="division"' +
          ' data-rec-name="' + esc(r[1]) + '" data-rec-joined="' + esc(r[0]) + '"' +
          ' data-rec-units="' + esc(r[2]) + '" data-rec-past="' + esc(r[3]) + '"' +
          ' data-rec-active="' + esc(r[4]) + '" data-rec-future="' + esc(r[5]) + '"' +
          ' data-rec-gross="' + esc(r[6]) + '" data-rec-parent="' + esc(DIVISION_PARENT[name] || "") + '"';
      } else if (sub === "units") {
        attrs = ' data-rec-kind="unit"' +
          ' data-rec-name="' + esc(r[1]) + '" data-rec-joined="' + esc(r[0]) + '"' +
          ' data-rec-rating="' + esc(r[2]) + '" data-rec-past="' + esc(r[3]) + '"' +
          ' data-rec-active="' + esc(r[4]) + '" data-rec-future="' + esc(r[5]) + '"' +
          ' data-rec-gross="' + esc(r[6]) + '" data-rec-size="' + esc(r[7]) + '" data-rec-manager="' + esc(r[8]) + '"';
      } else { // subunits
        attrs = ' data-rec-kind="subunit"' +
          ' data-rec-name="' + esc(r[1]) + '" data-rec-joined="' + esc(r[0]) + '"' +
          ' data-rec-rating="' + esc(r[2]) + '" data-rec-past="' + esc(r[3]) + '"' +
          ' data-rec-active="' + esc(r[4]) + '" data-rec-future="' + esc(r[5]) + '"' +
          ' data-rec-gross="' + esc(r[6]) + '"';
      }
      return '<tr class="cli-row cli-row--link" data-rec-row' + attrs + '>' + cells +
        '<td class="cli-c-act"><span class="cli-open" aria-hidden="true">' +
          ico("ExternalLink") + '</span></td>' +
      '</tr>';
    }).join("");

    var pills = def.pills.map(function (p) {
      return '<button class="cli-pill" data-filter="' + esc(p) + '">' + esc(p) + '</button>';
    }).join("");

    return V1.crumb([{ label: def.crumb }]) +
      '<section class="fw-section cli-section">' +
        '<div class="fw-section__header cli-section__header">' +
          '<span class="fw-section__icon cli-section__icon">' + ico("Person") + '</span>' +
          '<span class="fw-section__title cli-section__title">' + esc(def.title) + '</span>' +
          '<div class="fw-section__actions">' +
            '<button class="proto-btn proto-btn--primary cmp-add" data-add="' + esc(def.add) + '">' +
              ico("CirclePlus") + '<span>' + esc(def.add) + '</span></button>' +
          '</div>' +
        '</div>' +
        '<div class="fw-section__body cli-section__body">' +
          '<div class="cli-search">' +
            '<input class="cli-search-input" type="text" placeholder="Search" aria-label="Search ' + esc(def.title) + '" />' +
            '<button class="cli-search-btn" data-search-btn aria-label="Search">' + ico("Search") + '</button>' +
          '</div>' +
          '<div class="cli-filters">' + pills + '</div>' +
          '<div class="fw-table-wrap cli-table-wrap">' +
            '<table class="fw-table cli-table">' +
              '<thead><tr>' + heads + '</tr></thead>' +
              '<tbody>' + rows + '</tbody>' +
            '</table>' +
          '</div>' +
          footer(def) +
        '</div>' +
      '</section>';
  }

  // Live search — filter rows in place (keeps input focus), no re-render.
  function applyFilter(app) {
    var input = app.querySelector(".cli-search-input");
    var q = input ? input.value.trim().toLowerCase() : "";
    app.querySelectorAll(".cli-table tbody tr").forEach(function (tr) {
      var hit = !q || tr.textContent.toLowerCase().indexOf(q) !== -1;
      tr.style.display = hit ? "" : "none";
    });
  }

  function wire(app) {
    // header sort — asc → desc → off
    app.querySelectorAll("[data-sort]").forEach(function (th) {
      th.addEventListener("click", function () {
        var key = th.getAttribute("data-sort");
        var s = curSort();
        if (!s || s.key !== key) setSort({ key: key, dir: "asc" });
        else if (s.dir === "asc") setSort({ key: key, dir: "desc" });
        else setSort(null);
        V1.render();
      });
    });

    // search — filter in place
    var input = app.querySelector(".cli-search-input");
    if (input) input.addEventListener("input", function () { applyFilter(app); });
    var sbtn = app.querySelector("[data-search-btn]");
    if (sbtn) sbtn.addEventListener("click", function () { if (input) input.focus(); applyFilter(app); });

    // filter pills — inert
    app.querySelectorAll("[data-filter]").forEach(function (b) {
      b.addEventListener("click", function () {
        V1.toast(b.getAttribute("data-filter") + " filter isn’t part of this prototype");
      });
    });

    // Add button — inert
    app.querySelectorAll("[data-add]").forEach(function (b) {
      b.addEventListener("click", function () {
        V1.toast(b.getAttribute("data-add") + " isn’t part of this prototype");
      });
    });

    // company rows — open the company record detail
    app.querySelectorAll("[data-company-row]").forEach(function (tr) {
      tr.addEventListener("click", function () {
        V1.state.companyDetail = {
          name: tr.getAttribute("data-c-name"),
          activation: tr.getAttribute("data-c-joined"),
          divisions: tr.getAttribute("data-c-divisions"),
          units: tr.getAttribute("data-c-units"),
          gross: tr.getAttribute("data-c-gross"),
        };
        V1.state.companyAcc = {};
        V1.render();
      });
    });

    // division / unit / sub-unit rows — open the record detail page
    app.querySelectorAll("[data-rec-row]").forEach(function (tr) {
      tr.addEventListener("click", function () {
        V1.openRecord({
          kind: tr.getAttribute("data-rec-kind"),
          name: tr.getAttribute("data-rec-name"),
          activation: tr.getAttribute("data-rec-joined"),
          units: tr.getAttribute("data-rec-units"),
          rating: tr.getAttribute("data-rec-rating"),
          past: tr.getAttribute("data-rec-past"),
          active: tr.getAttribute("data-rec-active"),
          future: tr.getAttribute("data-rec-future"),
          gross: tr.getAttribute("data-rec-gross"),
          size: tr.getAttribute("data-rec-size"),
          manager: tr.getAttribute("data-rec-manager"),
          parent: tr.getAttribute("data-rec-parent") || undefined,
        });
      });
    });

    // pagination — page nav + page-size are inert chrome
    app.querySelectorAll("[data-page]").forEach(function (b) {
      b.addEventListener("click", function () {
        V1.toast("Page " + b.getAttribute("data-page") + " isn’t part of this prototype");
      });
    });
    var psize = app.querySelector("[data-pagesize]");
    if (psize) psize.addEventListener("click", function () {
      V1.toast("Changing the page size isn’t part of this prototype");
    });
  }

  V1.pages.clients = { id: "clients", render: render, wire: wire };

  // ---------------------------------------------------------------------
  // Open a client record detail by name, pulling the row straight from the
  // Clients tables above. Shared with pages/leads.js so a converted lead
  // can jump to the company / division / unit / sub-unit it became.
  // kind: "company" | "division" | "unit" | "subunit".
  // ---------------------------------------------------------------------
  V1.openClientByName = function (kind, name) {
    var defKey = kind === "company" ? "companies"
      : kind === "division" ? "divisions"
      : kind === "unit" ? "units" : "subunits";
    var def = PAGES[defKey];
    var row = null;
    for (var i = 0; i < def.rows.length; i++) {
      if (def.rows[i][1] === name) { row = def.rows[i]; break; }
    }
    if (!row) { V1.toast(name + " record isn’t part of this prototype"); return false; }

    V1.state.view = "clients";
    V1.state.clientsSub = defKey;
    V1.state.navExpanded.clients = true;

    if (kind === "company") {
      V1.state.clientDetail = null;
      V1.state.companyDetail = {
        name: row[1], activation: row[0], divisions: row[2], units: row[3], gross: row[4],
      };
      V1.state.companyAcc = {};
      V1.render();
      return true;
    }

    V1.state.companyDetail = null;
    var data;
    if (kind === "division") {
      data = {
        kind: "division", name: row[1], activation: row[0], units: row[2],
        past: row[3], active: row[4], future: row[5], gross: row[6],
        parent: DIVISION_PARENT[row[1]] || undefined,
      };
    } else { // unit / subunit share the joined·name·rating·past·active·future·gross layout
      data = {
        kind: kind, name: row[1], activation: row[0], rating: row[2],
        past: row[3], active: row[4], future: row[5], gross: row[6],
        size: row[7], manager: row[8],
      };
    }
    V1.openRecord(data); // sets clientDetail, generates GUID, renders
    return true;
  };
})(window.V1);
