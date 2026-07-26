// =====================================================================
//  FLEX WORK V1 · chrome  (IA version: V1)
//  ---------------------------------------------------------------------
//  The V1 app shell, in the LEGACY design (not Everest components):
//  top nav bar (brand, locale flag, notifications, name + account/role
//  menu), the search pill, the primary left sidebar (with the expandable
//  Agencies sub-nav), the Settings sub-nav sidebar, and the page footer
//  (User Guides / API Docs / Changelog · powered by). Pure render
//  functions returning HTML strings; app.js stitches them around the
//  active page and wires them.
//
//  Loaded AFTER core.js and BEFORE app.js.
// =====================================================================
(function (V1) {
  "use strict";
  var ico = V1.ico;

  // Country selector — just the active flag in the top bar; opens a
  // "Country Select" menu (Australia / USA / UK). Switching region re-
  // localizes every org's data (cities, addresses, currency, timezones)
  // and reloads. The regions + flags live in data/countries.js
  // (V1.COUNTRIES / V1.country()).

  var chrome = {};

  // ---------- Top bar ----------
  chrome.topbar = function () {
    var state = V1.state;
    var roleLabel = (V1.ROLES.filter(function (r) { return r.id === state.role; })[0] || V1.ROLES[0]).label;

    // Country selector — the active flag in the top bar opens a menu of
    // every region; the active one carries a green check badge on its flag.
    var country = (V1.country && V1.country()) || (V1.COUNTRIES && V1.COUNTRIES[0]) || { label: "USA", short: "US", flag: "" };
    var countriesHtml = (V1.COUNTRIES || []).map(function (c) {
      var active = c.id === V1.activeCountryId;
      return '<button class="proto-country-item' + (active ? " is-active" : "") + '" data-country="' + c.id + '" role="menuitemradio" aria-checked="' + (active ? "true" : "false") + '">' +
        '<span class="proto-country-flagwrap">' +
          '<span class="proto-flag" aria-hidden="true">' + c.flag + '</span>' +
          (active ? '<span class="proto-country-badge" aria-hidden="true"><i class="fas fa-check"></i></span>' : "") +
        '</span>' +
        '<span class="proto-country-name">' + c.label + '</span>' +
      '</button>';
    }).join("");

    // Available Orgs — every org is expandable to its four roles. The active
    // org is expanded with its current role marked "Current"; picking any
    // role on any org switches into that org + role.
    var orgsHtml = V1.ORGS.map(function (o) {
      var isActive = o.id === V1.activeOrgId;
      var roleRows = V1.ROLES.map(function (r) {
        var cur = isActive && r.id === state.role;
        return '<button class="proto-role-row' + (cur ? " is-current" : "") + '" data-org="' + o.id + '" data-role="' + r.id + '">' +
          '<span class="proto-role-name">' + r.label + '</span>' +
          '<span class="proto-role-action proto-role-action--' + (cur ? "current" : "switch") + '">' +
            (cur ? "Current" : "Switch") +
          '</span>' +
        '</button>';
      }).join("");
      return '<div class="proto-org' + (isActive ? " is-active" : "") + '">' +
        '<button class="proto-org-head" data-act="org-toggle" data-org="' + o.id + '" aria-expanded="' + (isActive ? "true" : "false") + '">' +
          '<span class="proto-avatar proto-avatar--org" style="background:' + o.accent + '">' + o.initials + '</span>' +
          '<span class="proto-org-name">' + o.name + '</span>' +
          '<span class="proto-org-chev proto-ico" data-icon="' + (isActive ? "ChevronUp" : "ChevronDown") + '" aria-hidden="true"></span>' +
        '</button>' +
        '<div class="proto-org-roles"' + (isActive ? "" : " hidden") + '>' + roleRows + '</div>' +
      '</div>';
    }).join("");

    return '<header class="proto-topbar">' +
      '<button class="proto-hamburger" data-act="mobile-nav" aria-label="Open navigation" aria-expanded="' + (state.mobileNavOpen ? "true" : "false") + '">' +
        '<i class="fas ' + (state.mobileNavOpen ? "fa-times" : "fa-bars") + '"></i>' +
      '</button>' +
      '<a class="proto-topbar-brand" href="#" data-act="home" aria-label="Dayforce Flex Work">' +
        '<img class="proto-logo proto-logo--h" src="vendor/dfw_logo_horizontal.svg" alt="Dayforce Flex Work" />' +
        '<img class="proto-logo proto-logo--v" src="vendor/dfw_logo_vertical.svg" alt="Dayforce Flex Work" />' +
      '</a>' +
      '<span class="proto-topbar-spacer"></span>' +
      '<div class="proto-topbar-actions">' +
        '<div class="proto-locale">' +
          '<button class="proto-localebtn" data-act="country-menu" aria-haspopup="true" aria-expanded="false" aria-label="Country Select: ' + country.label + '">' +
            '<span class="proto-flag" aria-hidden="true">' + country.flag + '</span>' +
          '</button>' +
          '<div class="proto-country-menu" id="country-menu" role="menu" hidden>' +
            '<span class="proto-account-arrow" aria-hidden="true"></span>' +
            '<div class="proto-account-title">Country Select</div>' +
            countriesHtml +
          '</div>' +
        '</div>' +
        '<button class="proto-iconbtn" data-act="bell" aria-label="Notifications">' + ico("Bell") + '</button>' +
        '<div class="proto-account">' +
          '<button class="proto-userbtn" data-act="account" aria-haspopup="true" aria-label="Your account">' +
            '<span class="proto-userbtn-name">' + V1.USER.name + '</span>' +
            '<span class="proto-userbtn-chev proto-ico" data-icon="ChevronDown"></span>' +
            '<span class="proto-avatar">' + V1.USER.initials + '</span>' +
          '</button>' +
          '<div class="proto-account-menu" id="acct-menu" hidden>' +
            '<span class="proto-account-arrow" aria-hidden="true"></span>' +
            '<div class="proto-account-title">Available Orgs</div>' +
            orgsHtml +
            '<div class="proto-account-sep"></div>' +
            '<button class="proto-account-item" data-act="profile">' +
              '<span class="proto-ico" data-icon="CircleUser" aria-hidden="true"></span>Profile</button>' +
            '<button class="proto-account-item" data-act="signout">' +
              '<span class="proto-ico" data-icon="SignOut" aria-hidden="true"></span>Logout</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</header>';
  };

  // ---------- Search pill (Sidebar · Search) ----------
  chrome.searchBox = function () {
    // The pill is a launcher, not a live field — clicking anywhere on it
    // (or ⌘K) opens the global search overlay. The input is read-only so it
    // never accepts typing in place; search.js handles the open + focus.
    return '<div class="nav-search" role="button" tabindex="0" aria-label="Search (Command K)">' +
      '<span class="nav-search__icon proto-ico" data-icon="Search" aria-hidden="true"></span>' +
      '<input class="nav-search__input" type="text" placeholder="Search" aria-label="Search" readonly />' +
      '<span class="nav-search__keys"><span class="nav-search__key">⌘</span><span class="nav-search__key">K</span></span>' +
    '</div>';
  };

  // ---------- Collapse / expand rail ----------
  chrome.collapseBtn = function () {
    var collapsed = V1.state.collapsed;
    return '<a class="nav-tab nav-tab--muted" data-act="collapse" role="button" tabindex="0" aria-label="' +
        (collapsed ? "Expand sidebar" : "Collapse sidebar") + '">' +
      '<span class="nav-tab__icon proto-ico" data-icon="' + (collapsed ? "AnglesRight" : "AnglesLeft") + '" aria-hidden="true"></span>' +
      '<span class="nav-tab__label">' + (collapsed ? "Expand" : "Collapse sidebar") + '</span>' +
    '</a>';
  };

  // ---------- Primary sidebar — DS "Sidebar · Admin" ----------
  chrome.mainSidebar = function () {
    var state = V1.state;
    // The "Updated Naming" and "Contractors" flags both lift Invoices out of
    // the Agencies group into its own top-level tab; track when that Invoices
    // view is active so the Agencies group doesn't also light up.
    var invoicesLifted = V1.flagOn("updatedNaming") || V1.flagOn("contractors");
    var invoicesActive = state.view === "agencies" && state.agencySub === "invoices";

    var items = V1.mainNav().map(function (n) {
      // Expandable section (Clients / Workforce / Jobs / Agencies).
      if (n.subs) {
        var isAgencies = n.id === "agencies";
        var isClients = n.id === "clients";
        var isWorkforce = n.id === "workforce";
        var isJobs = n.id === "jobs";
        // a child of this section is currently selected
        var groupActive = (isAgencies && state.view === "agencies" && !(invoicesLifted && invoicesActive)) ||
                          (isClients && state.view === "clients") ||
                          (isWorkforce && (state.view === "applicants" || state.view === "talent" || state.view === "denied" || state.view === "terminated")) ||
                          (isJobs && state.view === "jobs");
        var expanded = !!state.navExpanded[n.id] || groupActive;
        var subHtml = n.subs.map(function (s) {
          var attr, active = false;
          if (isClients) {
            active = groupActive && state.clientsSub === s.id;
            attr = ' data-clientsub="' + s.id + '"';
          } else if (isJobs) {
            active = groupActive && state.jobsTab === s.id;
            attr = ' data-jobssub="' + s.id + '"';
          } else if (isWorkforce && s.nav) {
            active = groupActive && state.view === s.id;
            attr = ' data-workforcesub="' + s.id + '"';
          } else if (isAgencies && s.nav) {
            active = groupActive && state.agencySub === s.id;
            attr = ' data-agencysub="' + s.id + '"';
          } else {
            attr = ' data-stub="' + V1.escapeHtml(s.label) + '"';
          }
          return '<a class="nav-subtab' + (active ? " active" : "") + '"' + attr + '>' + s.label + '</a>';
        }).join("");
        return '<div class="nav-group' + (expanded ? " expanded" : "") + (groupActive ? " has-active" : "") + '" data-group="' + n.id + '">' +
            '<span class="nav-group__bar"></span>' +
            '<a class="nav-tab nav-tab--toggle" data-toggle="' + n.id + '" role="button" tabindex="0">' +
              '<span class="nav-tab__icon proto-ico" data-icon="' + n.icon + '" aria-hidden="true"></span>' +
              '<span class="nav-tab__label">' + n.label + '</span>' +
              '<span class="nav-tab__chevron proto-ico" data-icon="ChevronDown" aria-hidden="true"></span>' +
            '</a>' +
            '<div class="nav-subitems">' + subHtml + '</div>' +
          '</div>';
      }
      // Simple tab (Dashboards / Leads / Timesheets / Invoices / Settings).
      var isActive = state.view === n.id || (n.id === "invoices" && invoicesActive);
      return '<a class="nav-tab' + (isActive ? " active" : "") + '" data-nav="' + n.id + '" role="button" tabindex="0">' +
        '<span class="nav-tab__icon proto-ico" data-icon="' + n.icon + '" aria-hidden="true"></span>' +
        '<span class="nav-tab__label">' + n.label + '</span>' +
      '</a>';
    }).join("");

    return '<aside class="proto-sidebar" aria-label="Primary navigation">' +
      '<nav class="nav-sidebar">' +
        '<div class="nav-sidebar__top">' +
          '<div class="nav-sidebar__search-wrap">' + chrome.searchBox() + '</div>' +
          items +
        '</div>' +
        '<div class="nav-sidebar__bottom">' + chrome.collapseBtn() + '</div>' +
      '</nav>' +
    '</aside>';
  };

  // ---------- Manager sidebar — same DS nav vocabulary, manager tabs ----
  chrome.managerSidebar = function () {
    var state = V1.state;
    // Which app view each routing tab maps to. Book Now stays highlighted
    // through its Checkout step.
    var viewFor = { dashboard: ["m-dashboard"], booknow: ["m-booknow", "m-checkout"], mystaffing: ["m-staffing"], myteam: ["m-team"], timesheets: ["m-timesheets"], managers: ["m-managers"], accreditations: ["m-accreditations"], payment: ["m-payment"], feedback: ["m-feedback"], refer: ["m-refer"] };
    var items = V1.MANAGER_NAV.map(function (n) {
      // External-link tabs (Help Center) open a real URL in a new tab.
      if (n.href) {
        return '<a class="nav-tab" href="' + n.href + '" target="_blank" rel="noopener noreferrer">' +
          '<span class="nav-tab__icon proto-ico" data-icon="' + n.icon + '" aria-hidden="true"></span>' +
          '<span class="nav-tab__label">' + n.label + '</span>' +
        '</a>';
      }
      // Dashboard and Book Now route; every other tab is inert chrome → toast.
      var attr = n.nav
        ? ' data-mnav="' + n.id + '"'
        : ' data-stub="' + V1.escapeHtml(n.label) + '"';
      var active = n.nav && (viewFor[n.id] || []).indexOf(state.view) !== -1;
      return '<a class="nav-tab' + (active ? " active" : "") + '"' + attr + ' role="button" tabindex="0">' +
        '<span class="nav-tab__icon proto-ico" data-icon="' + n.icon + '" aria-hidden="true"></span>' +
        '<span class="nav-tab__label">' + n.label + '</span>' +
      '</a>';
    }).join("");
    return '<aside class="proto-sidebar" aria-label="Primary navigation">' +
      '<nav class="nav-sidebar">' +
        '<div class="nav-sidebar__top">' + items + '</div>' +
        '<div class="nav-sidebar__bottom">' + chrome.collapseBtn() + '</div>' +
      '</nav>' +
    '</aside>';
  };

  // ---------- Agency Member sidebar — same DS nav vocabulary ----------
  // Expandable sections like the Admin sidebar (Dashboard / Workforce /
  // Jobs / Settings) plus a simple Invoices tab. Dashboard → Clients,
  // Workforce → Active / Suspended / Terminated and Jobs → Past /
  // Active / Future route in this build; everything else is inert
  // chrome → toast.
  chrome.agencyMemberSidebar = function () {
    var state = V1.state;
    var items = V1.AGENCY_MEMBER_NAV.map(function (n) {
      if (n.subs) {
        var isDashboard = n.id === "am-dashboard";
        var groupActive = (isDashboard && state.view === "am-clients") ||
          (n.id === "am-workforce" && state.view === "am-workforce") ||
          (n.id === "am-jobs" && (state.view === "am-jobs" || state.view === "am-job-detail" || state.view === "am-exports")) ||
          (n.id === "am-settings" && state.view === "am-settings-page");
        var expanded = !!state.navExpanded[n.id] || groupActive;
        var subHtml = n.subs.map(function (s) {
          var attr, active = false;
          if (s.nav) {
            active = groupActive && state.amSub === s.id;
            attr = ' data-amsub="' + s.id + '"';
          } else if (s.wf) {
            active = state.view === "am-workforce" && state.amWfTab === s.id;
            attr = ' data-amwf="' + s.id + '"';
          } else if (s.job) {
            active = (state.view === "am-jobs" || state.view === "am-job-detail") && state.amJobsTab === s.id;
            attr = ' data-amjob="' + s.id + '"';
          } else if (s.exp) {
            active = state.view === "am-exports";
            attr = " data-amexp";
          } else if (s.set) {
            active = state.view === "am-settings-page" && state.amSettingsItem === s.id;
            attr = ' data-amset="' + s.id + '" data-amset-label="' + V1.escapeHtml(s.label) + '"';
          } else {
            attr = ' data-stub="' + V1.escapeHtml(s.label) + '"';
          }
          return '<a class="nav-subtab' + (active ? " active" : "") + '"' + attr + '>' + V1.escapeHtml(s.label) + '</a>';
        }).join("");
        return '<div class="nav-group' + (expanded ? " expanded" : "") + (groupActive ? " has-active" : "") + '" data-group="' + n.id + '">' +
            '<span class="nav-group__bar"></span>' +
            '<a class="nav-tab nav-tab--toggle" data-toggle="' + n.id + '" role="button" tabindex="0">' +
              '<span class="nav-tab__icon proto-ico" data-icon="' + n.icon + '" aria-hidden="true"></span>' +
              '<span class="nav-tab__label">' + n.label + '</span>' +
              '<span class="nav-tab__chevron proto-ico" data-icon="ChevronDown" aria-hidden="true"></span>' +
            '</a>' +
            '<div class="nav-subitems">' + subHtml + '</div>' +
          '</div>';
      }
      // Simple tab (Invoices) — inert chrome in this build.
      return '<a class="nav-tab" data-stub="' + V1.escapeHtml(n.label) + '" role="button" tabindex="0">' +
        '<span class="nav-tab__icon proto-ico" data-icon="' + n.icon + '" aria-hidden="true"></span>' +
        '<span class="nav-tab__label">' + n.label + '</span>' +
      '</a>';
    }).join("");
    return '<aside class="proto-sidebar" aria-label="Primary navigation">' +
      '<nav class="nav-sidebar">' +
        '<div class="nav-sidebar__top">' + items + '</div>' +
        '<div class="nav-sidebar__bottom">' + chrome.collapseBtn() + '</div>' +
      '</nav>' +
    '</aside>';
  };

  // ---------- Settings sub-nav sidebar (same DS nav vocabulary) ----------
  chrome.settingsSidebar = function () {
    var state = V1.state;
    // In preview mode (Settings opened from the main nav but no page chosen
    // yet) nothing is highlighted — we haven't navigated into a page.
    var navigated = state.view === "settings";
    var groups = V1.SETTINGS_NAV.map(function (g) {
      var items = g.items.map(function (it) {
        var active = navigated && it.id === state.settingsItem;
        var icon = it.evr
          ? '<span class="nav-tab__icon"><span class="nav-evr-ico">' + ((V1.EVR_ICONS && V1.EVR_ICONS[it.evr]) || "") + '</span></span>'
          : '<span class="nav-tab__icon proto-ico" data-icon="' + it.icon + '" aria-hidden="true"></span>';
        return '<a class="nav-tab' + (active ? " active" : "") + '" data-set="' + it.id + '" role="button" tabindex="0">' +
          icon +
          '<span class="nav-tab__label">' + it.label + '</span>' +
          (it.isNew ? '<span class="nav-pill-new">New</span>' : "") +
        '</a>';
      }).join("");
      return '<div class="nav-section"><span class="nav-section__label">' + g.group + '</span></div>' + items;
    }).join("");
    return '<aside class="proto-sidebar" aria-label="Settings navigation">' +
      '<nav class="nav-sidebar">' +
        '<div class="nav-sidebar__top">' +
          '<div class="nav-sidebar__search-wrap">' + chrome.searchBox() + '</div>' +
          '<a class="nav-tab nav-tab--back" data-act="backtoapp" role="button" tabindex="0">' +
            '<span class="nav-tab__icon"><span class="nav-evr-ico">' + ((V1.EVR_ICONS && V1.EVR_ICONS.ArrowLeft) || "") + '</span></span>' +
            '<span class="nav-tab__label">Back to app</span>' +
          '</a>' +
          groups +
        '</div>' +
        '<div class="nav-sidebar__bottom">' + chrome.collapseBtn() + '</div>' +
      '</nav>' +
    '</aside>';
  };

  // ---------- Page footer ----------
  chrome.footer = function () {
    return '<footer class="proto-footer">' +
      '<div class="proto-footer-links">' +
        '<a href="#" data-act="user-guides">User Guides</a>' +
        '<a href="#" data-act="api-docs">API Docs</a>' +
        '<a href="Changelog.html">Changelog</a>' +
      '</div>' +
      '<div class="proto-footer-brand">powered by ' +
        '<img src="vendor/dfw_logo_horizontal_black.svg" alt="Dayforce Flex Work" /></div>' +
    '</footer>';
  };

  V1.chrome = chrome;
})(window.V1);
