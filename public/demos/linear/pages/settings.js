// =====================================================================
//  FLEX WORK V1 · pages/settings  (IA version: V1)
//  ---------------------------------------------------------------------
//  The Settings area's non-Pricing sub-items. Pricing is its own page
//  module (pages/pricing.js); every other Settings sub-nav item resolves
//  to this stub, which names the screen and points back at Pricing — the
//  one Configuration surface wired in this V1 build.
//
//  Registers window.V1.pages.settings = { renderStub }.
//  Loaded AFTER core.js.
// =====================================================================
(function (V1) {
  "use strict";
  var ico = V1.ico;

  function renderStub() {
    var state = V1.state;
    var label = "";
    V1.SETTINGS_NAV.forEach(function (g) {
      g.items.forEach(function (it) { if (it.id === state.settingsItem) label = it.label; });
    });
    return V1.crumb([{ label: "Settings – " + label }]) +
      '<div class="proto-card proto-card--section"><div class="dsh-board dsh-board--empty">' +
        '<div class="dsh-empty">' +
          '<span class="dsh-empty-ico">' + ico("FolderOpen") + '</span>' +
          '<div class="dsh-empty-copy">' +
            '<p class="dsh-empty-title">' + V1.escapeHtml(label) + ' is being designed</p>' +
            '<p class="dsh-empty-text">This page is in progress. We’ll add it here soon.</p>' +
          '</div>' +
        '</div>' +
      '</div></div>';
  }

  V1.pages.settings = { id: "settings", renderStub: renderStub };
})(window.V1);
