// =====================================================================
//  FLEX WORK V1 · pages/agency-settings  (IA version: V1)
//  ---------------------------------------------------------------------
//  Agency Member role — Settings sub-nav pages. Every Settings item
//  (Coverage & Contracts, Positions, Dev Tools, Users, Sectors,
//  Accreditations) resolves to this stub, which names the screen and
//  shows the shared V1 empty state ("… is being designed") — the same
//  treatment used by the Admin Settings pages (pages/settings.js).
//
//  Registers window.V1.pages.agencySettings = { render }.
//  Loaded AFTER core.js.
// =====================================================================
(function (V1) {
  "use strict";
  var ico = V1.ico;

  // Resolve the active item's label from the agency Settings sub-nav.
  function activeLabel() {
    var id = V1.state.amSettingsItem, label = "";
    V1.AGENCY_MEMBER_NAV.forEach(function (n) {
      if (n.id !== "am-settings" || !n.subs) return;
      n.subs.forEach(function (s) { if (s.id === id) label = s.label; });
    });
    return label;
  }

  function render() {
    var label = activeLabel();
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

  V1.pages.agencySettings = { id: "agency-settings", render: render };
})(window.V1);
