// =====================================================================
//  FLEX WORK V1 · pages/manager-accreditations  (IA version: V1)
//  ---------------------------------------------------------------------
//  Manager role → Accreditations. The manager's library of accreditations
//  used to curate worker matches. A single section card with the Award
//  icon + title and an "Add accreditations" primary pill in the header,
//  over a centered empty state in this build. Rebuilt 1:1 from the
//  supplied screenshot on Flex Work V1 components (Gilroy + Helvetica,
//  Dayforce Blue, the canonical Section header).
//
//  Reuses the My Team section card vocabulary (.fw-section / .mt-section
//  header: 60px row, hairline divider, 24px icon, 20px Gilroy title,
//  .fw-section__actions with the .cmp-add pill) shared across the app.
//  Styling in styles-manager.css.
//
//  Registers window.V1.pages.managerAccreditations = { render, wire }.
// =====================================================================
(function (V1) {
  "use strict";
  var ico = V1.ico, toast = V1.toast;

  function render() {
    // No accreditations in this build → centered two-line empty state.
    var rows = [];
    var body = rows.length
      ? '' // (accreditation rows would render here once a library exists)
      : '<div class="acc-empty">' +
          '<p class="acc-empty-line">Add Accreditations to help curate the best match for your staffing requirements.</p>' +
          '<p class="acc-empty-line">Accreditations can apply to one or many roles, you have the ability to customize it.</p>' +
        '</div>';

    return V1.crumb([{ label: "Accreditations" }]) +
      '<div class="acc-page" data-screen-label="Manager · Accreditations">' +
        '<section class="fw-section mt-section acc-section" aria-label="Accreditations">' +
          '<div class="fw-section__header mt-section__header">' +
            '<span class="fw-section__icon mt-section__icon">' + ico("Award") + '</span>' +
            '<span class="fw-section__title mt-section__title">Accreditations</span>' +
            '<div class="fw-section__actions mt-section__actions">' +
              '<button class="proto-btn proto-btn--primary cmp-add" data-accact="add">' +
                ico("CirclePlus") + '<span>Add accreditations</span></button>' +
            '</div>' +
          '</div>' +
          '<div class="fw-section__body mt-section__body"><div class="acc-well">' + body + '</div></div>' +
        '</section>' +
      '</div>';
  }

  function wire(app) {
    app.querySelectorAll("[data-accact]").forEach(function (b) {
      b.addEventListener("click", function () {
        toast("Add accreditations isn’t part of this prototype");
      });
    });
  }

  V1.pages.managerAccreditations = { id: "manager-accreditations", render: render, wire: wire };
})(window.V1);
