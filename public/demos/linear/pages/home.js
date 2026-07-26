// =====================================================================
//  FLEX WORK V1 · pages/home  (IA version: V1)
//  ---------------------------------------------------------------------
//  The admin landing ("Home"). Reached by clicking the Dayforce Flex Work
//  wordmark in the top-left — it is intentionally NOT a sidebar nav item.
//
//  Layout: a date line, a "Hi {name}," greeting + welcome subtitle, then a
//  stack of collapsible section cards (New Skills Applications, Infractions
//  Exceptions, Recruiter Metrics, Predictions, Jobs at Risk, Pools
//  Breakdown, Unmatched Trends, Unclosed Jobs). Every section is COLLAPSED
//  by default; expanding one reveals the shared V1 empty state (reused 1:1
//  from the Dashboards › Insights page, .dsh-empty), with copy tuned to the
//  section. Toggling is done in place (no full re-render) so the max-height
//  animation plays; the open set is persisted on V1.state.homeOpen.
//
//  Registers window.V1.pages.home = { render, wire }.
// =====================================================================
(function (V1) {
  "use strict";
  var ico = V1.ico, esc = V1.escapeHtml;

  // The landing date — always the user's actual current date.
  function todayLabel() {
    var d = new Date();
    return d.toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "2-digit" });
  }

  // ---- Sections (order matches the approved Home spec) ---------------
  //  empty: { title, text } drives the per-section empty state copy.
  var SECTIONS = [
    { id: "skills", icon: "Toolbox", title: "New Skills Applications", empty: {
      title: "No new skills applications",
      text: "New skill applications from talent will appear here as they come in.",
    }},
    { id: "infractions", icon: "UserSlash", title: "Infractions Exceptions", empty: {
      title: "No infractions exceptions",
      text: "Flagged infractions and their exceptions will show up here.",
    }},
    { id: "recruiter", icon: "ChartPie", title: "Recruiter Metrics", empty: {
      title: "No recruiter metrics yet",
      text: "Recruiter performance metrics will populate here once activity is recorded.",
    }},
    { id: "predictions", icon: "ChartBar", title: "Predictions – Over 30 Days", empty: {
      title: "No predictions to display",
      text: "Forecasts beyond 30 days will appear here once enough data is available.",
    }},
    { id: "jobsatrisk", icon: "ChartBar", title: "Jobs at Risk", empty: {
      title: "No jobs at risk",
      text: "Jobs flagged at risk of going unfilled will be listed here.",
    }},
    { id: "pools", icon: "ChartBar", title: "Pools Breakdown", empty: {
      title: "No pools to break down",
      text: "A breakdown of your talent pools will appear here once pools are populated.",
    }},
    { id: "unmatched", icon: "ChartBar", title: "Unmatched Trends – Talent Declined Jobs", empty: {
      title: "No unmatched trends yet",
      text: "Trends for jobs talent have declined will show up here.",
    }},
    { id: "unclosed", icon: "CalendarTimes", title: "Unclosed Jobs", empty: {
      title: "No unclosed jobs",
      text: "Jobs that remain open past their close date will appear here.",
    }},
  ];

  // ---- Section card (accordion) --------------------------------------
  function sectionCard(s, open) {
    return '<section class="home-sec' + (open ? " is-open" : "") + '" data-home-sec="' + s.id + '">' +
      '<button class="home-sec-head" type="button" aria-expanded="' + (open ? "true" : "false") + '">' +
        '<span class="home-sec-ico">' + ico(s.icon) + '</span>' +
        '<span class="home-sec-title">' + esc(s.title) + '</span>' +
        '<span class="home-sec-chev proto-ico" data-icon="ChevronDown" aria-hidden="true"></span>' +
      '</button>' +
      '<div class="home-sec-body">' +
        '<div class="home-sec-body-inner">' +
          '<div class="dsh-empty">' +
            '<span class="dsh-empty-ico">' + ico("FolderOpen") + '</span>' +
            '<div class="dsh-empty-copy">' +
              '<p class="dsh-empty-title">' + esc(s.empty.title) + '</p>' +
              '<p class="dsh-empty-text">' + esc(s.empty.text) + '</p>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</section>';
  }

  // ---- Render --------------------------------------------------------
  function render() {
    var openSet = V1.state.homeOpen || {};
    var cards = SECTIONS.map(function (s) { return sectionCard(s, !!openSet[s.id]); }).join("");

    return '' +
      '<div class="home-page">' +
        '<p class="home-date">' + esc(todayLabel()) + '</p>' +
        '<h1 class="home-greeting">Hi ' + esc(V1.USER.name) + ',</h1>' +
        '<p class="home-welcome">Welcome back to Dash by Dayforce Flex Work</p>' +
        '<div class="home-sections">' + cards + '</div>' +
      '</div>';
  }

  // ---- Wire ----------------------------------------------------------
  //  Toggle a section open/closed in place so the max-height transition
  //  plays; persist the open set on V1.state so it survives re-renders.
  function wire(app) {
    app.querySelectorAll(".home-sec-head").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var sec = btn.closest(".home-sec");
        if (!sec) return;
        var id = sec.getAttribute("data-home-sec");
        var open = sec.classList.toggle("is-open");
        btn.setAttribute("aria-expanded", open ? "true" : "false");
        V1.state.homeOpen = V1.state.homeOpen || {};
        V1.state.homeOpen[id] = open;
      });
    });
  }

  V1.pages.home = { id: "home", render: render, wire: wire };
})(window.V1);
