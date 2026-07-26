// =====================================================================
//  FLEX WORK V1 · pages/manager-refer  (IA version: V1)
//  ---------------------------------------------------------------------
//  Manager role → Refer a Friend. A Section card with the Broadcast icon
//  + title over a referral pitch, the manager's referral code in a
//  read-only field and a Copy button that writes it to the clipboard.
//  Rebuilt 1:1 from the supplied screenshot on Flex Work V1 components
//  (Gilroy + Helvetica, Dayforce Blue, the canonical Section header).
//
//  Reuses the .fw-section / .mt-section card + header vocabulary plus the
//  V1 input + primary button. Styling in styles-manager.css.
//
//  Registers window.V1.pages.managerRefer = { render, wire }.
// =====================================================================
(function (V1) {
  "use strict";
  var ico = V1.ico, toast = V1.toast;

  var REFERRAL_CODE = "Elijah0607";
  var REWARD = "$200.00";

  function render() {
    return V1.crumb([{ label: "Refer a Friend" }]) +
      '<div class="rf-page" data-screen-label="Manager · Refer a Friend">' +
        '<section class="fw-section mt-section rf-section" aria-label="Refer a Friend">' +
          '<div class="fw-section__header mt-section__header">' +
            '<span class="fw-section__icon mt-section__icon">' + ico("Broadcast") + '</span>' +
            '<span class="fw-section__title mt-section__title">Refer a Friend</span>' +
          '</div>' +
          '<div class="fw-section__body mt-section__body rf-body">' +
            '<p class="rf-pitch">Invite friends to Dayforce Flex Work and you’ll save ' + REWARD +
              ' on your next booking when they make their first booking.</p>' +
            '<div class="rf-row">' +
              '<input class="rf-code" type="text" value="' + REFERRAL_CODE + '" readonly aria-label="Your referral code" />' +
              '<button class="proto-btn proto-btn--primary rf-copy" data-rfact="copy">Copy</button>' +
            '</div>' +
          '</div>' +
        '</section>' +
      '</div>';
  }

  function wire(app) {
    app.querySelectorAll('[data-rfact="copy"]').forEach(function (b) {
      b.addEventListener("click", function () {
        try { navigator.clipboard.writeText(REFERRAL_CODE); } catch (e) {}
        var input = app.querySelector(".rf-code");
        if (input) { input.focus(); input.select(); }
        toast("Referral code copied");
      });
    });
  }

  V1.pages.managerRefer = { id: "manager-refer", render: render, wire: wire };
})(window.V1);
