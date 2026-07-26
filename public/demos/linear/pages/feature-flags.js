// =====================================================================
//  FLEX WORK V1 · pages/feature-flags  (IA version: V1)
//  ---------------------------------------------------------------------
//  Settings → Other → Feature Flags. The admin surface for opt-in
//  capabilities that change functionality ONLY when turned on — each
//  flag, when enabled, threads different data + UI through the whole
//  experience (the booking flow, talent records, unit records).
//
//  Flag state + definitions live on V1 (core.js): V1.FEATURE_FLAGS,
//  V1.flagOn(id), V1.setFlag(id, on). Toggling re-renders so a flag
//  takes effect immediately, no reload. Registers
//  window.V1.pages.featureFlags = { render, wire }. Loaded AFTER core.js.
// =====================================================================
(function (V1) {
  "use strict";
  var ico = V1.ico, esc = V1.escapeHtml;

  function flagRow(f) {
    var on = V1.flagOn(f.id);
    return '<li class="ff-flag' + (on ? " is-on" : "") + '" data-flag-row="' + esc(f.id) + '">' +
      '<span class="ff-flag-ico">' + ico(f.icon) + '</span>' +
      '<div class="ff-flag-main">' +
        '<div class="ff-flag-top">' +
          '<h3 class="ff-flag-name">' + esc(f.label) + '</h3>' +
          '<span class="ff-flag-area">' + ico("Location", "ff-flag-area-ico") + esc(f.area) + '</span>' +
        '</div>' +
        '<p class="ff-flag-summary">' + esc(f.summary) + '</p>' +
        '<p class="ff-flag-effect">' +
          '<span class="ff-flag-effect-tag">When on</span>' + esc(f.effect) +
        '</p>' +
      '</div>' +
      '<div class="ff-flag-control">' +
        '<button class="ff-switch" role="switch" aria-checked="' + (on ? "true" : "false") + '" ' +
          'data-flag="' + esc(f.id) + '" aria-label="' + esc(f.label) + '" type="button">' +
          '<span class="ff-switch-track"><span class="ff-switch-thumb"></span></span>' +
        '</button>' +
        '<span class="ff-state">' + (on ? "On" : "Off") + '</span>' +
      '</div>' +
    '</li>';
  }

  function render() {
    var flags = V1.FEATURE_FLAGS || [];
    var onCount = flags.filter(function (f) { return V1.flagOn(f.id); }).length;

    return V1.crumb([{ label: "Settings – Feature Flags" }]) +
      '<section class="proto-card proto-card--section ff-card" data-screen-label="Settings · Feature Flags">' +
        '<header class="ff-head">' +
          '<span class="ff-head-ico">' + ico("Bolt") + '</span>' +
          '<div class="ff-head-copy">' +
            '<h2 class="ff-head-title">Feature Flags</h2>' +
            '<p class="ff-head-sub">These flags change functionality only when turned on. Enabling a flag threads different data and screens through the entire experience.</p>' +
          '</div>' +
          '<span class="ff-head-count' + (onCount ? " is-active" : "") + '">' +
            '<b>' + onCount + '</b> of ' + flags.length + ' on</span>' +
        '</header>' +
        '<ul class="ff-list">' + flags.map(flagRow).join("") + '</ul>' +
      '</section>';
  }

  function wire(app) {
    app.querySelectorAll(".ff-switch").forEach(function (sw) {
      sw.addEventListener("click", function () {
        var id = sw.getAttribute("data-flag");
        var next = !V1.flagOn(id);
        V1.setFlag(id, next);
        var meta = V1.flagMeta(id) || { label: id };
        V1.render();
        V1.toast(meta.label + (next ? " turned on" : " turned off"));
      });
    });
  }

  V1.pages.featureFlags = { id: "featureFlags", render: render, wire: wire };
})(window.V1);
