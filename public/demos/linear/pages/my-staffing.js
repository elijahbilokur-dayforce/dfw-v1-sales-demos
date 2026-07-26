// =====================================================================
//  FLEX WORK V1 · pages/my-staffing  (IA version: V1)
//  ---------------------------------------------------------------------
//  Manager role → My Staffing. The manager's own booking list, split
//  across Past / Active / Future tabs (the booking lifecycle). Each tab
//  lists the manager's persisted bookings for that window — records the
//  manager confirmed in Book Now → Checkout, read from V1.bookings
//  (data/bookings.js, localStorage per org) — or a centered empty state
//  when there are none. Rows reuse the manager dashboard's mgr-booking
//  component (Gilroy + Helvetica, Dayforce Blue, the centered tab bar).
//  Styling in styles-manager.css.
//
//  Registers window.V1.pages.myStaffing = { render, wire }.
// =====================================================================
(function (V1) {
  "use strict";
  var esc = V1.escapeHtml, toast = V1.toast;

  // The three booking windows.
  var TABS = [
    { id: "past",   label: "Past",   empty: "You have no past bookings" },
    { id: "active", label: "Active", empty: "You have no active bookings" },
    { id: "future", label: "Future", empty: "You have no future bookings" },
  ];

  function tabMeta(id) {
    for (var i = 0; i < TABS.length; i++) if (TABS[i].id === id) return TABS[i];
    return TABS[1];
  }

  function tabBar(active) {
    return '<div class="ms-tabs" role="tablist">' + TABS.map(function (t) {
      var on = t.id === active;
      return '<button class="ms-tab' + (on ? " active" : "") + '" role="tab" ' +
        'aria-selected="' + (on ? "true" : "false") + '" data-staffingtab="' + t.id + '">' +
        esc(t.label) + '</button>';
    }).join("") + '</div>';
  }

  // ---- Saved record → row model ---------------------------------------
  function parseISO(s) {
    var p = String(s).split("-");
    return new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10));
  }
  function fmtLong(d) {
    return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
  }
  function fmtShort(d) {
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }

  function rowFor(rec) {
    var dates = (rec.dates || []).map(parseISO).sort(function (a, b) { return a - b; });
    var s0 = (rec.staff && rec.staff[0]) || {};
    var span = s0.start ? s0.start + " – " + s0.finish : "";
    var tz = rec.timezone ? " (" + rec.timezone + ")" : "";
    var when;
    if (!dates.length) {
      when = span + tz;
    } else if (dates.length === 1) {
      when = fmtLong(dates[0]) + (span ? " · " + span + tz : "");
    } else {
      when = fmtShort(dates[0]) + " – " + fmtShort(dates[dates.length - 1]) + ", " +
        dates[dates.length - 1].getFullYear() + " · " + dates.length + " shifts" +
        (span ? " · " + span + tz : "");
    }
    return {
      where: rec.name || rec.unit || "Booking",
      when: when,
      filled: rec.filled || 0,
      total: rec.shifts || rec.headcount || 1,
    };
  }

  // A booking row — same component vocabulary as the manager dashboard.
  function bookingRow(b) {
    var pct = b.total ? Math.round((b.filled / b.total) * 100) : 0;
    var st = b.filled >= b.total ? "fulfilled" : (b.filled > 0 ? "partial" : "unfulfilled");
    return '<button class="mgr-booking" data-mact="staffing-booking">' +
      '<span class="mgr-booking-info">' +
        '<span class="mgr-booking-where">' + esc(b.where) + '</span>' +
        '<span class="mgr-booking-when">' + esc(b.when) + '</span>' +
      '</span>' +
      '<span class="mgr-fill mgr-fill--' + st + '">' + b.filled + "/" + b.total + " - " + pct + "%</span>" +
    '</button>';
  }

  function render() {
    var active = V1.state.staffingTab || "active";
    var meta = tabMeta(active);
    // Persisted bookings for this window — soonest first for Active /
    // Future, most recent first for Past.
    var recs = V1.bookings ? V1.bookings.byWindow(active) : [];
    recs.sort(function (a, b) {
      var af = (a.dates && a.dates[0]) || "", bf = (b.dates && b.dates[0]) || "";
      if (af === bf) return 0;
      var asc = af < bf ? -1 : 1;
      return active === "past" ? -asc : asc;
    });
    var rows = recs.map(rowFor);
    var body = rows.length
      ? '<div class="ms-list">' + rows.map(bookingRow).join("") + '</div>'
      : '<div class="ms-empty"><span class="ms-empty-text">' + esc(meta.empty) + '</span></div>';

    return V1.crumb([{ label: "My Staffing - " + meta.label }]) +
      '<section class="proto-card ms-card" data-screen-label="Manager · My Staffing">' +
        '<div class="ms-card-head">' + tabBar(active) + '</div>' +
        '<div class="ms-card-body">' + body + '</div>' +
      '</section>';
  }

  function wire(app) {
    app.querySelectorAll("[data-staffingtab]").forEach(function (b) {
      b.addEventListener("click", function () {
        V1.state.staffingTab = b.getAttribute("data-staffingtab");
        V1.render();
      });
    });
    app.querySelectorAll('[data-mact="staffing-booking"]').forEach(function (b) {
      b.addEventListener("click", function () {
        toast("Booking details aren’t part of this prototype");
      });
    });
  }

  V1.pages.myStaffing = { id: "my-staffing", render: render, wire: wire };
})(window.V1);
