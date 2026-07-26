// =====================================================================
//  FLEX WORK V1 · pages/manager-dashboard  (IA version: V1)
//  ---------------------------------------------------------------------
//  Manager role → Dashboard. The manager landing page: date + greeting,
//  the "Create a new booking" CTA, today's bookings card, the Recent
//  Activity feed, and the month Calendar with fulfillment legend in the
//  right rail. v0.78.
//
//  Only this page is live for the Manager role in this build — every
//  other manager tab answers with the standard prototype toast.
//  Registers window.V1.pages.managerDashboard = { render, wire }.
// =====================================================================
(function (V1) {
  "use strict";
  var ico = V1.ico, esc = V1.escapeHtml;

  var MONTHS = ["January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"];
  var DOWS = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];

  // Calendar month in view — defaults to the real today's month so the
  // current day statuses are visible on first load.
  var _now = new Date();
  var cal = { y: _now.getFullYear(), m: _now.getMonth() };

  // Per-day fulfillment status, keyed "YYYY-M-D" (month 0-based) — from
  // the org dataset (anchored to the real today) + persisted bookings.
  var DAY_STATUS = V1.org().manager.dayStatus;

  var BOOKINGS = V1.org().manager.bookings;

  var ACTIVITY = V1.org().manager.activity;

  function todayLabel() {
    var loc = ((V1.country && V1.country().currency) || {}).locale || "en-US";
    return new Date().toLocaleDateString(loc, {
      weekday: "long", month: "long", day: "2-digit", year: "numeric",
    });
  }

  // ---- Bookings card --------------------------------------------------
  function bookingRow(b) {
    var pct = b.total ? Math.round((b.filled / b.total) * 100) : 0;
    var st = b.filled >= b.total ? "fulfilled" : (b.filled > 0 ? "partial" : "unfulfilled");
    return '<button class="mgr-booking" data-mact="booking">' +
      '<span class="mgr-booking-info">' +
        '<span class="mgr-booking-where">' + esc(b.where) + '</span>' +
        '<span class="mgr-booking-when">' + esc(b.when) + '</span>' +
      '</span>' +
      '<span class="mgr-fill mgr-fill--' + st + '">' + b.filled + "/" + b.total + " - " + pct + "%</span>" +
    '</button>';
  }

  // ---- Recent Activity card -------------------------------------------
  function activityRow(a) {
    var glyph = a.kind === "job-add" ? "ClipboardList"
      : a.kind === "job-done" ? "ClipboardCheck" : "UserSolid";
    return '<div class="mgr-act">' +
      '<span class="mgr-act-bubble mgr-act-bubble--' + (a.kind === "worker" ? "worker" : "job") + '">' +
        ico(glyph) +
      '</span>' +
      '<span class="mgr-act-body">' +
        '<span class="mgr-act-text">' + esc(a.text) + '</span>' +
        '<span class="mgr-act-time">' + esc(a.time) + '</span>' +
      '</span>' +
    '</div>';
  }

  // ---- Calendar ---------------------------------------------------------
  // Days from persisted bookings (V1.bookings) — keyed "YYYY-M-D" (month
  // 0-based) like DAY_STATUS, so new bookings mark the calendar too.
  function bookedDayStatus() {
    var map = {};
    if (!V1.bookings) return map;
    V1.bookings.all().forEach(function (rec) {
      var st = (rec.filled || 0) >= (rec.shifts || 1) ? "fulfilled"
        : ((rec.filled || 0) > 0 ? "partial" : "unfulfilled");
      (rec.dates || []).forEach(function (iso) {
        var p = iso.split("-");
        map[parseInt(p[0], 10) + "-" + (parseInt(p[1], 10) - 1) + "-" + parseInt(p[2], 10)] = st;
      });
    });
    return map;
  }
  function calGrid() {
    var startDow = new Date(cal.y, cal.m, 1).getDay();
    var booked = bookedDayStatus();
    var cells = "";
    for (var i = 0; i < 42; i++) {
      var d = new Date(cal.y, cal.m, 1 - startDow + i);
      var inMonth = d.getMonth() === cal.m;
      var key = d.getFullYear() + "-" + d.getMonth() + "-" + d.getDate();
      var st = DAY_STATUS[key] || booked[key];
      cells += '<span class="mgr-cal-day' + (inMonth ? "" : " is-out") +
        (st ? " is-" + st : "") + '">' + d.getDate() + "</span>";
    }
    return cells;
  }
  function calCard() {
    return '<section class="proto-card proto-card--section mgr-card mgr-cal" aria-label="Calendar">' +
      '<header class="mgr-card-head">' + ico("CalendarDays", "mgr-card-ico") +
        '<h2 class="mgr-card-title">Calendar</h2></header>' +
      '<div class="mgr-cal-body">' +
        '<div class="mgr-cal-nav">' +
          '<button class="mgr-cal-arrow" data-mact="cal-prev" aria-label="Previous month">' + ico("ChevronLeft") + '</button>' +
          '<span class="mgr-cal-month">' + MONTHS[cal.m] + " " + cal.y + '</span>' +
          '<button class="mgr-cal-arrow" data-mact="cal-next" aria-label="Next month">' + ico("ChevronRight") + '</button>' +
        '</div>' +
        '<div class="mgr-cal-grid mgr-cal-grid--head">' +
          DOWS.map(function (d) { return '<span class="mgr-cal-dow">' + d + '</span>'; }).join("") +
        '</div>' +
        '<div class="mgr-cal-grid">' + calGrid() + '</div>' +
      '</div>' +
    '</section>';
  }

  // ---- Page -------------------------------------------------------------
  function render() {
    return '<div class="mgr-dash" data-screen-label="Manager · Dashboard">' +
      '<div class="mgr-head">' +
        '<div class="mgr-head-text">' +
          '<div class="mgr-date">' + esc(todayLabel()) + '</div>' +
          '<h1 class="mgr-hi">Hi ' + esc(V1.USER.name) + ',</h1>' +
          '<p class="mgr-sub">We incentivize great performance with cool rewards.</p>' +
        '</div>' +
        '<button class="proto-btn proto-btn--primary mgr-cta" data-mact="new-booking">Create a New Booking</button>' +
      '</div>' +
      '<div class="mgr-grid">' +
        '<div class="mgr-col-main">' +
          '<section class="proto-card proto-card--section mgr-card" aria-label="Your bookings">' +
            '<header class="mgr-card-head">' + ico("Clipboard", "mgr-card-ico") +
              '<h2 class="mgr-card-title">Your bookings on ' + esc(V1.org().manager.today) + '</h2></header>' +
            '<div class="mgr-card-body">' + BOOKINGS.map(bookingRow).join("") + '</div>' +
          '</section>' +
          '<section class="proto-card proto-card--section mgr-card" aria-label="Recent activity">' +
            '<header class="mgr-card-head">' + ico("ListCheck", "mgr-card-ico") +
              '<h2 class="mgr-card-title">Recent Activity</h2></header>' +
            '<div class="mgr-card-body mgr-act-list">' + ACTIVITY.map(activityRow).join("") + '</div>' +
          '</section>' +
        '</div>' +
        '<aside class="mgr-col-side">' + calCard() + '</aside>' +
      '</div>' +
    '</div>';
  }

  function wire(root) {
    root.querySelectorAll("[data-mact]").forEach(function (b) {
      b.addEventListener("click", function () {
        var a = b.getAttribute("data-mact");
        if (a === "cal-prev" || a === "cal-next") {
          cal.m += a === "cal-next" ? 1 : -1;
          if (cal.m < 0) { cal.m = 11; cal.y--; }
          if (cal.m > 11) { cal.m = 0; cal.y++; }
          V1.render();
        } else if (a === "new-booking") {
          V1.state.view = "m-booknow";
          V1.render();
          window.scrollTo(0, 0);
        } else if (a === "booking") {
          V1.toast("Booking details aren’t part of this prototype");
        }
      });
    });
  }

  V1.pages.managerDashboard = { render: render, wire: wire };
})(window.V1);
