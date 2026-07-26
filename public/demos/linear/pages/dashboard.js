// =====================================================================
//  FLEX WORK V1 · pages/dashboard  (IA version: V1)
//  ---------------------------------------------------------------------
//  Dashboards → Insights: the program owner's real-time command center
//  and the linear demo's opening beat. The outer "Dashboard - Insights"
//  panel (crumb, icon header, Live badge + region-local date) wraps the
//  V1.insightsCards() chart stack from pages/dashboard-insights.js.
//  Registers window.V1.pages.dashboard = { render, wire }.        v1.28
// =====================================================================
(function (V1) {
  "use strict";
  var ico = V1.ico, esc = V1.escapeHtml;

  // Today, formatted in the active region's locale — "Friday, July 24,
  // 2026" (US) vs "Friday 24 July 2026" (UK / AU).
  function todayLabel() {
    var loc = ((V1.country && V1.country().currency) || {}).locale || "en-US";
    return new Date().toLocaleDateString(loc, { weekday: "long", year: "numeric", month: "long", day: "numeric" });
  }

  function render() {
    return '' +
      V1.crumb([{ label: "Dashboards" }]) +
      '<section class="dsh-panel">' +
        '<header class="dsh-panel-head">' +
          '<span class="dsh-panel-ico">' + ico("ChartBar") + '</span>' +
          '<h1 class="dsh-panel-title">Dashboard - Insights</h1>' +
          '<span class="dsh-panel-date">' + esc(todayLabel()) + '</span>' +
        '</header>' +
        '<div class="dsh-panel-body dsh-panel-body--insights">' +
          '<div class="ins-stack">' + V1.insightsCards() + '</div>' +
        '</div>' +
      '</section>';
  }

  function wire(app) {
    // Hover/focus tooltips on the chart cards.
    if (V1.insightsWire) V1.insightsWire();
  }

  V1.pages.dashboard = { id: "dashboard", render: render, wire: wire };
})(window.V1);
