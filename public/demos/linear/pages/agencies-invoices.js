// =====================================================================
//  FLEX WORK V1 · pages/agencies-invoices  (IA version: V1)
//  ---------------------------------------------------------------------
//  Invoices. A V1 Section card (header icon + title) wrapping a tabbed
//  surface. Base build: two tabs (Invoice Line Items / Consolidated
//  Invoices) of agency invoices — row checkbox, Unit, Booking Date,
//  copyable blue Booking ID, Agency, Amount, Status — with the shared
//  DataTables-style pager footer.
//
//  Contractors feature flag (Settings → Feature Flags) threads a third
//  tab through this page: "Contractors" — a flat list of contractor
//  worked shifts (worker · unit · date · clock-in/out · hours · rate ·
//  amount) that can be selected and CONSOLIDATED into a single invoice
//  per contractor (one work record). Consolidated invoices then show on
//  the Consolidated Invoices tab. When the flag is on the page also
//  drops the "Agency" qualifier from its title + crumb, since it now
//  covers both agency and contractor invoices.
//
//  Reuses the shared Section card (.agl-card / .agl-head / .agl-table)
//  and the Leads pager (.leads-foot). Invoices-specific bits live in
//  styles-agencies-invoices.css. Registers V1.pages.agenciesInvoices.
// =====================================================================
(function (V1) {
  "use strict";
  var ico = V1.ico, esc = V1.escapeHtml;

  // Page-1 agency invoice line items (mirrors the production list).
  var ITEMS = V1.org().agencies.invoices;
  var TOTAL = 98, PAGES = 10;

  // Module-local view state (which tab, page size, contractor selection,
  // open Consolidated Invoice modal — an ITEMS index or null).
  var ls = { tab: "items", src: "agencies", pageSize: 10, sel: {}, invoice: null };

  var FILTERS = ["Agency", "Unit", "Status", "Date"];
  var CTR_FILTERS = ["Worker", "Unit", "Status", "Date"];

  // ---- flag + small helpers -------------------------------------------
  function ctrOn() { return V1.flagOn("contractors"); }
  function ctrs() { return V1.org().contractors || []; }
  function money2(n) { return Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function dnum(s) { var q = String(s).split("/"); return q.length === 3 ? (+q[2]) * 1e4 + (+q[0]) * 100 + (+q[1]) : 0; }

  function statusBadge(s) {
    var key = String(s).toLowerCase();
    return '<span class="inv-status inv-status--' + key + '">' + esc(s) + '</span>';
  }

  // ====================================================================
  //  Agency line items (base tab — unchanged)
  // ====================================================================
  function rowsHtml() {
    return ITEMS.map(function (r, i) {
      return '<tr class="inv-row" data-invrow="' + i + '">' +
        '<td class="inv-c-check"><span class="inv-check" role="checkbox" aria-checked="false" tabindex="0" data-check></span></td>' +
        '<td class="inv-c-unit">' + esc(r.unit) + '</td>' +
        '<td class="inv-c-date">' + esc(r.date) + '</td>' +
        '<td class="inv-c-id"><a class="inv-bookingid" href="#" data-booking="' + esc(r.id) + '" title="' + esc(r.id) + '">' + esc(r.id) + '</a></td>' +
        '<td class="inv-c-agency">' + esc(r.agency) + '</td>' +
        '<td class="inv-c-amount">$' + esc(r.amount) + '</td>' +
        '<td class="inv-c-status">' + statusBadge(r.status) + '</td>' +
      '</tr>';
    }).join("");
  }

  function tableHtml() {
    return '<div class="agl-filters inv-filters">' +
        FILTERS.map(function (f) {
          return '<button class="inv-pill" data-invfilter="' + esc(f) + '">' + esc(f) + '</button>';
        }).join("") +
      '</div>' +
      '<div class="agl-table-wrap inv-table-wrap">' +
        '<table class="agl-table inv-table">' +
          '<thead><tr>' +
            '<th class="inv-c-check"></th>' +
            '<th class="inv-c-unit">Unit</th>' +
            '<th class="inv-c-date">Booking Date</th>' +
            '<th class="inv-c-id">Booking ID</th>' +
            '<th class="inv-c-agency">Agency</th>' +
            '<th class="inv-c-amount">Amount</th>' +
            '<th class="inv-c-status">Status</th>' +
          '</tr></thead>' +
          '<tbody>' + rowsHtml() + '</tbody>' +
        '</table>' +
      '</div>' +
      footHtml();
  }

  function footHtml() {
    var nums = [1, 2, 3, 4, 5].map(function (n) {
      return '<button class="leads-pg' + (n === 1 ? " is-active" : "") + '" data-page="' + n + '">' + n + '</button>';
    }).join("") +
      '<span class="leads-pg-dots">' + ico("Ellipsis") + '</span>' +
      '<button class="leads-pg" data-page="' + PAGES + '">' + PAGES + '</button>';

    var sizes = [10, 25, 50, 100].map(function (n) {
      return '<option value="' + n + '"' + (n === ls.pageSize ? " selected" : "") + '>' + n + '</option>';
    }).join("");

    return '<div class="leads-foot inv-foot">' +
      '<span class="leads-records">Showing 1 to ' + Math.min(ITEMS.length, ls.pageSize) + ' of ' + TOTAL + ' entries</span>' +
      '<div class="leads-pagination">' +
        '<button class="leads-pg-icon" data-page="prev" aria-label="Previous page">' + ico("ChevronLeft") + '</button>' +
        nums +
        '<button class="leads-pg-icon" data-page="next" aria-label="Next page">' + ico("ChevronRight") + '</button>' +
      '</div>' +
      '<div class="leads-show">' +
        '<span>Show</span>' +
        '<span class="leads-select"><select class="leads-select-el" aria-label="Entries per page">' + sizes + '</select>' + ico("ChevronDown", "leads-select-chev") + '</span>' +
        '<span>entries</span>' +
      '</div>' +
    '</div>';
  }

  // ====================================================================
  //  Consolidated Invoice modal — opened by clicking a line-item row.
  //  One consolidated invoice per agency: every line item billed to the
  //  clicked row's agency, grouped by unit, with cancellation fee / tips
  //  / tax columns and Subtotal + Total rows. Bill To is this org; Remit
  //  To is the agency. Addresses / ZIPs / terms are derived
  //  deterministically so the record is stable across opens.
  // ====================================================================
  var INVM_STREETS = ["Central Park Blvd Suite 100", "Market Street Suite 400",
    "Lakeshore Drive", "Commerce Way Suite 210", "Union Avenue Floor 3", "Harborview Pkwy"];
  var INVM_TERMS = [7, 14, 30];
  var INVM_BADGE = {
    Paid: ["paid", "Paid"],
    Pending: ["generated", "Invoice Generated"],
    Overdue: ["overdue", "Overdue"],
  };

  function h32(s) {
    s = String(s);
    var h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
    return h;
  }
  function padN(n, w) { n = String(n); while (n.length < w) n = "0" + n; return n; }
  function invAmt(s) { return parseFloat(String(s).replace(/,/g, "")) || 0; }
  function addDaysMDY(s, days) {
    var q = String(s).split("/");
    var d = new Date(+q[2], +q[0] - 1, +q[1]);
    if (isNaN(d.getTime())) return "N/A";
    d.setDate(d.getDate() + days);
    return padN(d.getMonth() + 1, 2) + "/" + padN(d.getDate(), 2) + "/" + d.getFullYear();
  }
  function invFld(label, valueHtml) {
    return '<div class="invm-field"><span class="invm-flabel">' + label + '</span>' +
      '<span class="invm-fvalue">' + valueHtml + '</span></div>';
  }

  function invoiceModalHtml() {
    var row = ITEMS[ls.invoice];
    if (!row) return "";
    var org = V1.org();
    var sym = V1.csym ? V1.csym() : "$";

    // the agency's consolidated invoice — all of its line items on page 1
    var items = ITEMS.filter(function (x) { return x.agency === row.agency; });
    var num = "INV" + padN(100 + Math.max(0, ITEMS.indexOf(items[0])), 7);
    var ah = h32(row.agency);
    var terms = INVM_TERMS[ah % INVM_TERMS.length];
    var badge = INVM_BADGE[row.status] || INVM_BADGE.Pending;
    var payDate = row.status === "Paid" ? addDaysMDY(row.date, terms) : "N/A";

    var cities = org.cities || [];
    var city2 = cities.length ? cities[ah % cities.length] : "";
    var remitAddr = (120 + ah % 9600) + " " + INVM_STREETS[ah % INVM_STREETS.length] + (city2 ? ", " + city2 : "");
    var remitZip = padN(10000 + (ah % 89999), 5) + "-" + padN((ah >>> 7) % 10000, 4);
    var oh = h32(org.id || org.name || "org");
    var billAddr = (org.spine && org.spine.address) || remitAddr;
    var billZip = padN(10000 + (oh % 89999), 5);

    // group line items by unit, preserving list order
    var groups = [], byUnit = {};
    var total = 0;
    items.forEach(function (it) {
      if (!byUnit[it.unit]) { byUnit[it.unit] = { unit: it.unit, rows: [] }; groups.push(byUnit[it.unit]); }
      byUnit[it.unit].rows.push(it);
      total += invAmt(it.amount);
    });

    var THS = ["Unit", "Booking Date", "Booking ID", "Agency", "Cancellation fee", "Tips", "Tax Rate", "Amount"];
    var thRow = '<tr class="invm-cols">' + THS.map(function (t) { return '<th class="invm-th">' + t + '</th>'; }).join("") + '</tr>';

    var body = groups.map(function (g) {
      return '<tr class="invm-group"><td colspan="8">' + esc(g.unit) + '</td></tr>' + thRow +
        g.rows.map(function (it) {
          return '<tr class="invm-item">' +
            '<td>' + esc(it.unit) + '</td>' +
            '<td>' + esc(it.date) + '</td>' +
            '<td><a class="inv-bookingid invm-bid" href="#" data-booking="' + esc(it.id) + '" title="' + esc(it.id) + '">' + esc(it.id) + '</a></td>' +
            '<td>' + esc(it.agency) + '</td>' +
            '<td>' + sym + '0.00</td>' +
            '<td>' + sym + '0.00</td>' +
            '<td>' + sym + '0.00</td>' +
            '<td>' + sym + esc(it.amount) + '</td>' +
          '</tr>';
        }).join("");
    }).join("");

    var sums = '<tr class="invm-sum"><td colspan="6">Subtotal</td><td>' + sym + '0.00</td><td>' + sym + money2(total) + '</td></tr>' +
      '<tr class="invm-sum invm-sum--total"><td colspan="6">Total</td><td>' + sym + '0.00</td><td>' + sym + money2(total) + '</td></tr>';

    return '<div class="invm-overlay" data-invm-overlay data-screen-label="Admin · Agencies · Invoices · Consolidated Invoice modal">' +
      '<div class="invm-modal" role="dialog" aria-modal="true" aria-label="Consolidated Invoice ' + esc(num) + '">' +
        '<button class="invm-close" type="button" data-invm-close aria-label="Close">' + ico("X") + '</button>' +
        '<div class="invm-scroll">' +
          '<h2 class="invm-title">Consolidated Invoice</h2>' +
          '<div class="invm-toprow">' +
            '<div class="invm-idwrap">' +
              '<span class="invm-num">' + esc(num) + '</span>' +
              '<span class="invm-badge invm-badge--' + badge[0] + '">' + badge[1] + '</span>' +
            '</div>' +
            '<div class="invm-amount">' +
              '<span class="invm-amount-val">' + sym + money2(total) + '</span>' +
              '<span class="invm-amount-label">Invoice Amount</span>' +
            '</div>' +
          '</div>' +
          '<div class="invm-fields">' +
            invFld("Bill To", esc(org.name)) +
            invFld("Address", esc(billAddr)) +
            invFld("ZIP", esc(billZip)) +
            invFld("Remit To", esc(row.agency)) +
            invFld("Address", esc(remitAddr)) +
            invFld("ZIP", esc(remitZip)) +
            invFld("Payment Terms", terms + " days") +
            invFld("Pay Date", esc(payDate)) +
            invFld("Invoice PDF", '<a class="invm-pdf" href="#" data-invm-pdf>' + esc(num) + '.pdf</a>') +
          '</div>' +
          '<h3 class="invm-sub">Invoice Line Items</h3>' +
          '<div class="invm-items"><table class="invm-table"><tbody>' + body + sums + '</tbody></table></div>' +
          '<div class="invm-foot"><button class="proto-btn proto-btn--secondary invm-done" type="button" data-invm-close>Done</button></div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  // Animated dismissal — flag the overlay so the CSS exit motion plays,
  // then drop the modal from state. Reduced-motion closes instantly.
  var INVM_OUT_MS = 210; // keep in step with the 200ms exit animation
  function closeInvoiceModal() {
    var ov = document.querySelector("[data-invm-overlay]");
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!ov || reduce) { ls.invoice = null; V1.render(); return; }
    if (ov.classList.contains("is-closing")) return; // already on its way out
    ov.classList.add("is-closing");
    setTimeout(function () {
      if (ls.invoice == null) return;
      ls.invoice = null;
      V1.render();
    }, INVM_OUT_MS);
  }

  // Esc closes the modal. Bound while open; unbinds itself if the modal
  // is no longer in the document (e.g. the user navigated away).
  function onInvEsc(e) {
    if (e.key !== "Escape") return;
    if (!document.querySelector(".invm-overlay")) { document.removeEventListener("keydown", onInvEsc); return; }
    closeInvoiceModal();
  }

  // ====================================================================
  //  Contractors tab (Contractors flag) — flat worked-shift line items
  //  with a Consolidate action. "A worker working a shift with time."
  // ====================================================================
  function contractorLineItems() {
    var out = [];
    ctrs().forEach(function (c) {
      (c.items || []).forEach(function (it) { out.push({ c: c, it: it }); });
    });
    out.sort(function (a, b) { return dnum(b.it.date) - dnum(a.it.date); });
    return out;
  }

  function selCount() {
    return Object.keys(ls.sel).filter(function (k) { return ls.sel[k]; }).length;
  }

  // Contractor line-item footer — same DataTables-style pager as the
  // agency table, sized to the (finite) contractor list.
  function contractorFoot(n) {
    var sizes = [10, 25, 50, 100].map(function (sz) {
      return '<option value="' + sz + '"' + (sz === ls.pageSize ? " selected" : "") + '>' + sz + '</option>';
    }).join("");
    return '<div class="leads-foot inv-foot">' +
      '<span class="leads-records">Showing 1 to ' + n + ' of ' + n + ' entries</span>' +
      '<div class="leads-pagination">' +
        '<button class="leads-pg-icon" data-page="prev" aria-label="Previous page">' + ico("ChevronLeft") + '</button>' +
        '<button class="leads-pg is-active" data-page="1">1</button>' +
        '<button class="leads-pg-icon" data-page="next" aria-label="Next page">' + ico("ChevronRight") + '</button>' +
      '</div>' +
      '<div class="leads-show">' +
        '<span>Show</span>' +
        '<span class="leads-select"><select class="leads-select-el" aria-label="Entries per page">' + sizes + '</select>' + ico("ChevronDown", "leads-select-chev") + '</span>' +
        '<span>entries</span>' +
      '</div>' +
    '</div>';
  }

  // Contractors source — uses the SAME .inv-table / .inv-c-* treatment as
  // the agency line items (filter pills, checkbox, cells, status pill,
  // pager). Only the data differs, plus a Consolidate action in the
  // filter row and a locked tick on already-consolidated rows.
  function contractorsHtml() {
    var rows = contractorLineItems();
    var n = selCount();

    var filters = '<div class="agl-filters inv-filters inv-filters--ctr">' +
        CTR_FILTERS.map(function (f) {
          return '<button class="inv-pill" data-invfilter="' + esc(f) + '">' + esc(f) + '</button>';
        }).join("") +
        '<button class="proto-btn proto-btn--primary inv-consolidate" data-consolidate' + (n ? "" : " disabled") + '>' +
          ico("FileInvoiceDollar") + '<span class="ctr-consolidate-label">Consolidate' + (n ? " (" + n + ")" : "") + '</span>' +
        '</button>' +
      '</div>';

    var body = rows.map(function (row) {
      var c = row.c, it = row.it, done = !!c.consolidated;
      var checked = !!ls.sel[it.id];
      var check = done
        ? '<span class="inv-check is-locked" title="Consolidated" aria-hidden="true"></span>'
        : '<span class="inv-check' + (checked ? " is-checked" : "") + '" role="checkbox" aria-checked="' + (checked ? "true" : "false") + '" tabindex="0" data-ctrsel="' + esc(it.id) + '"></span>';
      var status = done
        ? '<span class="inv-status inv-status--consolidated">Consolidated</span>'
        : statusBadge(it.status);
      return '<tr class="inv-row">' +
        '<td class="inv-c-check">' + check + '</td>' +
        '<td class="inv-c-agency">' + esc(c.first + " " + c.last) + '</td>' +
        '<td class="inv-c-agency">' + esc(it.unit) + '</td>' +
        '<td class="inv-c-date">' + esc(it.date) + '</td>' +
        '<td class="inv-c-date">' + esc(it.clockIn) + ' – ' + esc(it.clockOut) + '</td>' +
        '<td class="inv-c-amount">' + it.hours.toFixed(2) + '</td>' +
        '<td class="inv-c-amount">' + (V1.csym ? V1.csym() : "$") + money2(it.amount) + '</td>' +
        '<td class="inv-c-status">' + status + '</td>' +
      '</tr>';
    }).join("");

    return filters +
      '<div class="agl-table-wrap inv-table-wrap">' +
        '<table class="agl-table inv-table">' +
          '<thead><tr>' +
            '<th class="inv-c-check"></th>' +
            '<th class="inv-c-agency">Worker</th>' +
            '<th class="inv-c-agency">Unit</th>' +
            '<th class="inv-c-date">Work Date</th>' +
            '<th class="inv-c-date">Shift Time</th>' +
            '<th class="inv-c-amount">Hours</th>' +
            '<th class="inv-c-amount">Amount</th>' +
            '<th class="inv-c-status">Status</th>' +
          '</tr></thead>' +
          '<tbody>' + body + '</tbody>' +
        '</table>' +
      '</div>' +
      contractorFoot(rows.length);
  }

  // ====================================================================
  //  Consolidated Invoices tab
  // ====================================================================
  function consolidatedAgenciesHtml() {
    return '<div class="inv-empty">' +
      '<span class="inv-empty-ico">' + ico("FileInvoiceDollar") + '</span>' +
      '<h2 class="inv-empty-title">No consolidated invoices yet</h2>' +
      '<p class="inv-empty-sub">Consolidated invoices group line items into a single statement per agency. None have been generated for this period.</p>' +
    '</div>';
  }

  function consolidatedContractorsHtml() {
    var cons = ctrs().filter(function (c) { return c.consolidated; });
    if (!cons.length) {
      return '<div class="inv-empty">' +
        '<span class="inv-empty-ico">' + ico("FileInvoiceDollar") + '</span>' +
        '<h2 class="inv-empty-title">No consolidated invoices yet</h2>' +
        '<p class="inv-empty-sub">Select a contractor’s shifts on Invoice Line Items → Contractors and consolidate them to generate a single invoice — one work record per contractor.</p>' +
      '</div>';
    }
    var body = cons.map(function (c) {
      return '<tr class="inv-row">' +
        '<td class="inv-c-agency">' + esc(c.first + " " + c.last) + '</td>' +
        '<td class="inv-c-id"><a class="inv-bookingid" href="#" data-invoice="' + esc(c.invoiceId) + '" title="' + esc(c.invoiceId) + '">' + esc(c.invoiceId) + '</a></td>' +
        '<td class="inv-c-date">' + esc(c.period) + '</td>' +
        '<td class="inv-c-agency"><span class="ctr-workrec">1</span></td>' +
        '<td class="inv-c-agency">' + c.items.length + '</td>' +
        '<td class="inv-c-amount">' + c.hours.toFixed(2) + '</td>' +
        '<td class="inv-c-amount">' + (V1.csym ? V1.csym() : "$") + money2(c.amount) + '</td>' +
        '<td class="inv-c-status">' + statusBadge(c.payStatus || "Pending") + '</td>' +
      '</tr>';
    }).join("");
    return '<div class="ctr-consolidated-note">' + ico("Information", "ctr-note-ico") +
        '<span>Each consolidated invoice rolls a contractor’s worked shifts into a single work record.</span>' +
      '</div>' +
      '<div class="agl-table-wrap inv-table-wrap">' +
        '<table class="agl-table inv-table">' +
          '<thead><tr>' +
            '<th class="inv-c-agency">Contractor</th>' +
            '<th class="inv-c-id">Invoice ID</th>' +
            '<th class="inv-c-date">Period</th>' +
            '<th class="inv-c-agency">Work Records</th>' +
            '<th class="inv-c-agency">Shifts</th>' +
            '<th class="inv-c-amount">Hours</th>' +
            '<th class="inv-c-amount">Amount</th>' +
            '<th class="inv-c-status">Status</th>' +
          '</tr></thead>' +
          '<tbody>' + body + '</tbody>' +
        '</table>' +
      '</div>' +
      contractorFoot(cons.length);
  }

  function render() {
    var on = ctrOn();
    if (!on) ls.src = "agencies";                       // no contractor source when flag off
    if (ls.tab !== "items" && ls.tab !== "consolidated") ls.tab = "items";

    var tab = function (id, label) {
      var sel = ls.tab === id;
      return '<button class="inv-tab' + (sel ? " is-active" : "") + '" data-invtab="' + id + '">' + label + '</button>';
    };

    // Contractors flag: a high-level Agencies / Contractors source filter
    // sits below the primary tabs and switches the source for whichever
    // tab (Invoice Line Items or Consolidated Invoices) is active.
    var srcFilter = "";
    if (on) {
      var seg = function (id, label, icon) {
        var sel = ls.src === id;
        return '<button class="inv-seg' + (sel ? " is-active" : "") + '" data-invsrc="' + id + '" role="tab" aria-selected="' + (sel ? "true" : "false") + '">' +
          V1.ico(icon, "inv-seg-ico") + '<span>' + label + '</span></button>';
      };
      srcFilter = '<div class="inv-srcfilter" role="tablist" aria-label="Invoice source">' +
        seg("agencies", "Agencies", "StreetView") + seg("contractors", "Contractors", "UserTie") + '</div>';
    }

    var contractors = on && ls.src === "contractors";
    var pane = ls.tab === "items"
      ? (contractors ? contractorsHtml() : tableHtml())
      : (contractors ? consolidatedContractorsHtml() : consolidatedAgenciesHtml());

    // Standalone crumb when Invoices is lifted out of Agencies (either flag).
    var lifted = on || V1.flagOn("updatedNaming");
    var crumb = V1.crumb(lifted
      ? [{ label: "Invoices" }]
      : [{ label: "Agencies", act: "noop" }, { label: "Invoices" }]);

    return crumb +
    '<div class="agl-card inv-card">' +
      '<div class="agl-head inv-head">' +
        '<span class="agl-head-ico">' + ico("EnvelopeOpenText") + '</span>' +
        '<h1 class="agl-title">' + (on ? "Invoices" : "Agency Invoices") + '</h1>' +
      '</div>' +
      '<div class="inv-body">' +
        '<div class="inv-tabs">' +
          tab("items", "Invoice Line Items") +
          tab("consolidated", "Consolidated Invoices") +
        '</div>' +
        srcFilter +
        pane +
      '</div>' +
    '</div>' +
    (ls.invoice != null ? invoiceModalHtml() : "");
  }

  function wire(app) {
    // tabs
    app.querySelectorAll("[data-invtab]").forEach(function (b) {
      b.addEventListener("click", function () {
        ls.tab = b.getAttribute("data-invtab");
        ls.invoice = null;
        V1.render();
      });
    });

    // invoice line-item rows → Consolidated Invoice modal (checkbox and
    // booking-id clicks keep their own behavior)
    app.querySelectorAll("[data-invrow]").forEach(function (tr) {
      tr.addEventListener("click", function (e) {
        if (e.target.closest("[data-check], a, button")) return;
        ls.invoice = parseInt(tr.getAttribute("data-invrow"), 10);
        V1.render();
      });
    });

    // Consolidated Invoice modal — X / Done / scrim close (animated), PDF
    // link toast
    app.querySelectorAll("[data-invm-close]").forEach(function (b) {
      b.addEventListener("click", closeInvoiceModal);
    });
    var invOverlay = app.querySelector("[data-invm-overlay]");
    if (invOverlay) invOverlay.addEventListener("click", function (e) {
      if (e.target === invOverlay) closeInvoiceModal();
    });
    var invPdf = app.querySelector("[data-invm-pdf]");
    if (invPdf) invPdf.addEventListener("click", function (e) {
      e.preventDefault();
      V1.toast("Invoice PDF download isn’t part of this prototype");
    });
    document.removeEventListener("keydown", onInvEsc);
    if (ls.invoice != null) document.addEventListener("keydown", onInvEsc);

    // source filter (Agencies / Contractors) — Contractors flag only
    app.querySelectorAll("[data-invsrc]").forEach(function (b) {
      b.addEventListener("click", function () {
        ls.src = b.getAttribute("data-invsrc");
        V1.render();
      });
    });

    // filter pills — inert (open a menu in production)
    app.querySelectorAll("[data-invfilter]").forEach(function (b) {
      b.addEventListener("click", function () {
        V1.toast(b.getAttribute("data-invfilter") + " filter isn’t part of this prototype");
      });
    });

    // agency row checkboxes — toggle checked state
    app.querySelectorAll("[data-check]").forEach(function (c) {
      function flip() {
        var on = c.getAttribute("aria-checked") === "true";
        c.setAttribute("aria-checked", on ? "false" : "true");
        c.classList.toggle("is-checked", !on);
      }
      c.addEventListener("click", flip);
      c.addEventListener("keydown", function (e) {
        if (e.key === " " || e.key === "Enter") { e.preventDefault(); flip(); }
      });
    });

    // contractor selection — toggle in ls.sel, update the consolidate bar
    // in place (no full re-render, so focus + scroll are preserved)
    function refreshBar() {
      var n = selCount();
      var btn = app.querySelector("[data-consolidate]");
      if (!btn) return;
      btn.disabled = !n;
      var lbl = btn.querySelector(".ctr-consolidate-label");
      if (lbl) lbl.textContent = "Consolidate" + (n ? " (" + n + ")" : "");
    }
    app.querySelectorAll("[data-ctrsel]").forEach(function (c) {
      function flip() {
        var id = c.getAttribute("data-ctrsel");
        ls.sel[id] = !ls.sel[id];
        c.setAttribute("aria-checked", ls.sel[id] ? "true" : "false");
        c.classList.toggle("is-checked", !!ls.sel[id]);
        refreshBar();
      }
      c.addEventListener("click", flip);
      c.addEventListener("keydown", function (e) {
        if (e.key === " " || e.key === "Enter") { e.preventDefault(); flip(); }
      });
    });

    // Consolidate — group selected line items by contractor and roll each
    // contractor up into a single consolidated invoice (one work record).
    var consolidateBtn = app.querySelector("[data-consolidate]");
    if (consolidateBtn) consolidateBtn.addEventListener("click", function () {
      var ids = Object.keys(ls.sel).filter(function (k) { return ls.sel[k]; });
      if (!ids.length) return;
      var affected = {};
      ctrs().forEach(function (c) {
        (c.items || []).forEach(function (it) { if (ls.sel[it.id]) affected[c.first + " " + c.last] = c; });
      });
      var names = Object.keys(affected);
      names.forEach(function (nm) { affected[nm].consolidated = true; affected[nm].payStatus = "Pending"; });
      ls.sel = {};
      ls.tab = "consolidated";
      ls.src = "contractors";
      V1.render();
      V1.toast("Consolidated " + ids.length + " line item" + (ids.length > 1 ? "s" : "") +
        " into " + names.length + " invoice" + (names.length > 1 ? "s" : ""));
    });

    // booking id links — inert
    app.querySelectorAll("[data-booking]").forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        V1.toast("Booking detail isn’t part of this prototype");
      });
    });
    // consolidated invoice links — inert
    app.querySelectorAll("[data-invoice]").forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        V1.toast("Invoice detail isn’t part of this prototype");
      });
    });

    // page size
    var sel = app.querySelector(".leads-select-el");
    if (sel) sel.addEventListener("change", function () { ls.pageSize = parseInt(sel.value, 10); V1.render(); });

    // pager — only page 1 is in this prototype
    app.querySelectorAll("[data-page]").forEach(function (b) {
      b.addEventListener("click", function () {
        var p = b.getAttribute("data-page");
        if (p === "1") return;
        V1.toast("Additional invoice pages aren’t part of this prototype");
      });
    });
  }

  V1.pages.agenciesInvoices = { id: "agencies-invoices", render: render, wire: wire };
})(window.V1);
