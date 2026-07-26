// =====================================================================
//  FLEX WORK V1 · pages/manager-feedback  (IA version: V1)
//  ---------------------------------------------------------------------
//  Manager role → Feedback. A single Section card with the Comment icon
//  + "Feedback" title over a labelled free-text area and a right-aligned
//  Send button that stays disabled until the field has content. Rebuilt
//  1:1 from the supplied screenshot on Flex Work V1 components (Gilroy +
//  Helvetica, Dayforce Blue, the canonical Section header + pill button).
//
//  Reuses the My Team / Accreditations section card vocabulary
//  (.fw-section / .mt-section header). Styling in styles-manager.css.
//
//  Registers window.V1.pages.managerFeedback = { render, wire }.
// =====================================================================
(function (V1) {
  "use strict";
  var ico = V1.ico, esc = V1.escapeHtml, toast = V1.toast;

  // The draft survives re-renders within the session (e.g. month nav, role
  // round-trips) so a half-typed note isn't lost on an incidental render.
  var draft = "";

  function render() {
    var has = draft.trim().length > 0;
    return V1.crumb([{ label: "Feedback" }]) +
      '<div class="fb-page" data-screen-label="Manager · Feedback">' +
        '<section class="fw-section mt-section fb-section" aria-label="Feedback">' +
          '<div class="fw-section__header mt-section__header">' +
            '<span class="fw-section__icon mt-section__icon">' + ico("Comment") + '</span>' +
            '<span class="fw-section__title mt-section__title">Feedback</span>' +
          '</div>' +
          '<div class="fw-section__body mt-section__body fb-body">' +
            '<label class="fb-label" for="fb-input">Please give us your feedback on Dayforce Flex Work</label>' +
            '<textarea class="fb-input" id="fb-input" rows="8" ' +
              'placeholder="">' + esc(draft) + '</textarea>' +
            '<div class="fb-actions">' +
              '<button class="proto-btn proto-btn--primary fb-send"' + (has ? "" : " disabled") + ' data-fbact="send">Send</button>' +
            '</div>' +
          '</div>' +
        '</section>' +
      '</div>';
  }

  function wire(app) {
    var input = app.querySelector("#fb-input");
    var send = app.querySelector(".fb-send");
    if (input) {
      input.addEventListener("input", function () {
        draft = input.value;
        if (send) send.disabled = draft.trim().length === 0;
      });
    }
    if (send) send.addEventListener("click", function () {
      if (send.disabled) return;
      draft = "";
      if (input) input.value = "";
      send.disabled = true;
      toast("Thanks — your feedback has been sent");
    });
  }

  V1.pages.managerFeedback = { id: "manager-feedback", render: render, wire: wire };
})(window.V1);
