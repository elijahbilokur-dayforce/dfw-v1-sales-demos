// =====================================================================
//  FLEX WORK V1 · data/store  (multi-org demo)
//  ---------------------------------------------------------------------
//  Owns the org registry + active-org selection. Builds V1.ORGS (the
//  account-menu list) from the industry profiles, persists the chosen org
//  to localStorage (switching reloads, like the role switch), and exposes
//  V1.org() — the lazily-generated, memoized dataset for the ACTIVE org
//  that every page reads from.
//
//  Loaded AFTER data/industries.js + data/generate.js, BEFORE chrome.js
//  and the page modules (so module-scope `var X = V1.org().x;` is valid).
// =====================================================================
(function (V1) {
  "use strict";

  // The account-menu org list (lightweight identity only).
  V1.ORGS = (V1.INDUSTRIES || []).map(function (p) {
    return { id: p.id, name: p.name, short: p.short, initials: p.initials, accent: p.accent, industry: p.industry };
  });

  // ---- Persisted active org (switch → save → reload) -----------------
  V1.ORG_KEY = "flexwork-v1-org";
  V1.savedOrg = function () {
    try { return localStorage.getItem(V1.ORG_KEY); } catch (e) { return null; }
  };
  V1.saveOrg = function (id) {
    try { localStorage.setItem(V1.ORG_KEY, id); } catch (e) {}
  };

  // Resolve the active org id: saved choice if valid, else the first org.
  function resolveActive() {
    var saved = V1.savedOrg();
    var ok = saved && V1.ORGS.some(function (o) { return o.id === saved; });
    return ok ? saved : (V1.ORGS[0] && V1.ORGS[0].id);
  }
  V1.activeOrgId = resolveActive();

  // The profile + lightweight identity for the active org.
  V1.activeOrg = function () {
    var id = V1.activeOrgId;
    return V1.ORGS.filter(function (o) { return o.id === id; })[0] || V1.ORGS[0];
  };

  // ---- The active org's generated dataset (memoized) -----------------
  var cache = null;
  V1.org = function () {
    if (cache) return cache;
    var profile = (V1.INDUSTRIES || []).filter(function (p) { return p.id === V1.activeOrgId; })[0] || V1.INDUSTRIES[0];
    cache = V1.generateOrg(profile);
    return cache;
  };
})(window.V1);
