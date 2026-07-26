// =====================================================================
//  FLEX WORK V1 · pages/manager-payment  (IA version: V1)
//  ---------------------------------------------------------------------
//  Manager role → Payment. The manager's billing surface: a Credit Cards
//  section (with an Add Card action over a centered "Please add a card"
//  empty state) and a Dayforce Flex Work Credits section with a contact
//  prompt. Rebuilt 1:1 from the supplied screenshot on Flex Work V1
//  components (Gilroy + Helvetica, Dayforce Blue, the canonical Section
//  header).
//
//  Reuses the My Team / Accreditations section card vocabulary
//  (.fw-section / .mt-section header: 60px row, hairline divider, 24px
//  icon, 20px Gilroy title, .fw-section__actions with the .cmp-add pill).
//  Styling in styles-manager.css.
//
//  Registers window.V1.pages.managerPayment = { render, wire }.
// =====================================================================
(function (V1) {
  "use strict";
  var ico = V1.ico, toast = V1.toast;

  function render() {
    // No saved cards in this build → centered "Please add a card" state.
    var cards = [];
    var cardsBody = cards.length
      ? '' // (saved-card rows would render here once cards exist)
      : '<div class="pay-empty"><span class="pay-empty-text">Please add a card</span></div>';

    return V1.crumb([{ label: "Payments" }]) +
      '<div class="pay-page" data-screen-label="Manager · Payment">' +
        '<section class="fw-section mt-section pay-section" aria-label="Credit Cards">' +
          '<div class="fw-section__header mt-section__header">' +
            '<span class="fw-section__icon mt-section__icon">' + ico("CreditCard") + '</span>' +
            '<span class="fw-section__title mt-section__title">Credit Cards</span>' +
            '<div class="fw-section__actions mt-section__actions">' +
              '<button class="proto-btn proto-btn--primary cmp-add" data-payact="add-card">' +
                ico("CirclePlus") + '<span>Add Card</span></button>' +
            '</div>' +
          '</div>' +
          '<div class="fw-section__body mt-section__body"><div class="pay-well">' + cardsBody + '</div></div>' +
        '</section>' +
        '<section class="fw-section mt-section pay-section" aria-label="Dayforce Flex Work Credits">' +
          '<div class="fw-section__header mt-section__header">' +
            '<span class="fw-section__icon mt-section__icon">' + ico("Pay") + '</span>' +
            '<span class="fw-section__title mt-section__title">Dayforce Flex Work Credits</span>' +
          '</div>' +
          '<div class="fw-section__body mt-section__body">' +
            '<p class="pay-credits-text">Please contact Dayforce Flex Work to learn how to earn credits</p>' +
          '</div>' +
        '</section>' +
      '</div>';
  }

  function wire(app) {
    app.querySelectorAll('[data-payact="add-card"]').forEach(function (b) {
      b.addEventListener("click", function () {
        toast("Add Card isn’t part of this prototype");
      });
    });
  }

  V1.pages.managerPayment = { id: "manager-payment", render: render, wire: wire };
})(window.V1);
