// =====================================================================
//  FLEX WORK V1 · pages/my-team  (IA version: V1)
//  ---------------------------------------------------------------------
//  Manager role → My Team. The manager's saved roster of preferred
//  workers ("My Team members") plus a Recent Activity feed. Rebuilt 1:1
//  from the supplied screenshots on Flex Work V1 components: a section
//  card with a header action row (Add to My Team + export) and a
//  centered empty state, followed by a Recent Activity section card with
//  its own empty state. In this build both start empty, matching the
//  screenshots. v0.79.
//
//  Reuses the app's canonical Section vocabulary (the fw-section /
//  cli-section header: 60px row, hairline divider, 24px icon, 20px Gilroy
//  title, .fw-section__actions with the .cmp-add pill) shared by Clients,
//  Jobs, Timesheets and Company, plus the canonical empty state
//  (.dsh-empty, from Dashboards › Insights). Styling in styles-manager.css.
//
//  Registers window.V1.pages.myTeam = { render, wire }.
// =====================================================================
(function (V1) {
  "use strict";
  var ico = V1.ico, esc = V1.escapeHtml, toast = V1.toast;

  // The card title carries the manager's org context, like the screenshot.
  function teamLabel() {
    return "My Team - [Elijah Test] Flex Work";
  }

  function render() {
    // In this build the roster and the activity feed are both empty,
    // matching the supplied screenshots.
    var members = [];
    var activity = [];

    var teamBody = members.length
      ? '' // (roster rows would render here once members exist)
      : '<div class="dsh-empty mt-empty">' +
          '<span class="dsh-empty-ico">' + ico("UserFriends") + '</span>' +
          '<div class="dsh-empty-copy">' +
            '<p class="dsh-empty-title">You don’t have any My Team members.</p>' +
            '<p class="dsh-empty-text">Let’s add one now!</p>' +
          '</div>' +
          '<button class="proto-btn proto-btn--secondary mt-empty-btn" data-mtact="add">Add My Team members</button>' +
        '</div>';

    var activityBody = activity.length
      ? ''
      : '<div class="dsh-empty">' +
          '<span class="dsh-empty-ico">' + ico("History") + '</span>' +
          '<div class="dsh-empty-copy">' +
            '<p class="dsh-empty-title">You don’t have any recent activity.</p>' +
          '</div>' +
        '</div>';

    return V1.crumb([{ label: "My Team" }]) +
      '<div class="mt-page" data-screen-label="Manager · My Team">' +
        '<section class="fw-section mt-section" aria-label="My Team">' +
          '<div class="fw-section__header mt-section__header">' +
            '<span class="fw-section__icon mt-section__icon">' + ico("Employees") + '</span>' +
            '<span class="fw-section__title mt-section__title">' + esc(teamLabel()) + '</span>' +
            '<div class="fw-section__actions mt-section__actions">' +
              '<button class="proto-btn proto-btn--primary cmp-add" data-mtact="add">' +
                ico("CirclePlus") + '<span>Add to My Team</span></button>' +
              '<button class="mt-section__icon-btn" data-mtact="export" aria-label="Export My Team">' +
                ico("CloudArrowDown") + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="fw-section__body mt-section__body"><div class="mt-well">' + teamBody + '</div></div>' +
        '</section>' +
        '<section class="fw-section mt-section" aria-label="Recent activity">' +
          '<div class="fw-section__header mt-section__header">' +
            '<span class="fw-section__icon mt-section__icon">' + ico("ListCheck") + '</span>' +
            '<span class="fw-section__title mt-section__title">Recent Activity</span>' +
          '</div>' +
          '<div class="fw-section__body mt-section__body"><div class="mt-well mt-well--activity">' + activityBody + '</div></div>' +
        '</section>' +
      '</div>';
  }

  function wire(root) {
    root.querySelectorAll("[data-mtact]").forEach(function (b) {
      b.addEventListener("click", function () {
        var a = b.getAttribute("data-mtact");
        if (a === "add") toast("Add My Team members isn’t part of this prototype");
        else if (a === "export") toast("Export My Team isn’t part of this prototype");
      });
    });
  }

  V1.pages.myTeam = { id: "my-team", render: render, wire: wire };
})(window.V1);
