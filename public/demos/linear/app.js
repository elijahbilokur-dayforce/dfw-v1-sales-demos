// =====================================================================
//  FLEX WORK V1 · app  (IA version: V1)
//  ---------------------------------------------------------------------
//  The V1 root. Owns the single app state, the render loop, the content
//  router (which page renders for the current view) and the chrome-level
//  event wiring (nav, settings sub-nav, account/role menu, and the
//  delegated [data-act] actions). Loaded LAST — after core.js, chrome.js
//  and every page module — then boots by calling render(), exactly like
//  v2's app.jsx mounts after its page modules are on window.
//
//  Single-page behaviour: every state, page and role runs from this one
//  index.html. Pages are pure render(state)→HTML functions re-invoked on
//  each render(); page-specific element listeners are attached by each
//  page's wire(root). No React, no Babel — the V1 convention.
// =====================================================================
(function (V1) {
  "use strict";
  var toast = V1.toast;

  // ============================================================
  //  App state — the single source of truth for the whole shell.
  // ============================================================
  var state = {
    view: "dashboards",      // "home" | "dashboards" | "clients" | "applicants" | "talent" | "agencies" | "settings"
    homeOpen: {},            // Home (admin landing): which sections are expanded (all collapsed by default)
    clientsSub: "companies", // within Clients: "companies" | "divisions" | "units" | "subunits"
    companyDetail: null,     // when set (a company row object), Clients shows the company record detail
    companyAcc: {},          // company record: which sections are expanded (all collapsed by default)
    clientDetail: null,      // when set, Clients shows a Division / Unit / Sub-Unit record detail
    recordAcc: {},           // division/unit/sub-unit record: which sections are expanded
    talentDetail: null,      // when set (a talent row object), Workforce → Talent shows the talent record detail
    talentAcc: {},           // talent record: which sections are expanded (all collapsed by default)
    applicantDetail: null,   // when set (an applicant row object), Workforce → Applicants shows the applicant record detail
    applicantAcc: {},        // applicant record: which sections are expanded (all collapsed by default)
    jobsTab: "past",         // within Jobs: "past" | "active" | "future" | "calendar" | "attention"
    staffingTab: "active",   // Manager → My Staffing: "past" | "active" | "future"    jobDetail: null,         // when set (a derived booking record), Jobs shows the Past job record detail
    jobAcc: {},              // job record: which sections are expanded (all collapsed by default)
    agencyTab: "list",       // within Agencies: "list" | "detail" | "contract" (Update Agency Contract flow)
    agencySub: "active",     // active Agencies sub-nav item
    agencySort: null,        // { key: "sent"|"activated", dir: "asc"|"desc" } | null
    deactivatedPage: 1,      // Agencies → Deactivated: current pager page
    deactivatedPageSize: 10, // Agencies → Deactivated: entries per page
    settingsItem: "pricing", // active settings sub-nav id
    settingsMenuOpen: false, // Settings sub-nav previewed as a flyout (no page nav yet)
    settingsReturn: "dashboards", // the page to fall back to when leaving Settings
    role: "admin",           // "viewing as" role (see V1.ROLES)
    collapsed: false,
    mobileNavOpen: false,    // mobile (≤768): off-canvas sidebar drawer open?
    _bp: null,               // last-seen responsive breakpoint (see V1.bp)
    // Which primary-nav sections are expanded (Clients / Workforce / Jobs /
    // Agencies). Agencies auto-expands whenever its area is in view.
    navExpanded: { clients: false, workforce: false, jobs: false, agencies: false,
      "am-dashboard": false, "am-workforce": false, "am-jobs": false, "am-settings": false },
    amSub: "clients",        // Agency Member: active Dashboard sub-nav item
    amWfTab: "active",       // Agency Member → Workforce: "active" | "suspended" | "terminated"
    amJobsTab: "past",       // Agency Member → Jobs: "past" | "active" | "future"
    amExpBegin: "",          // Agency Member → Jobs → Exports: typed period dates
    amExpEnd: "",
    amSettingsItem: "coverage", // Agency Member: active Settings sub-nav id
    amClientsPage: 1,        // Agency Member → Clients: current pager page
    clientsSort: {},         // per-page sort: { companies: {key,dir}, ... }
    upload: null,            // { name, size, rows, cols, processed, parsed }
    exampleRole: 0,          // index into the computed rate card for the worked example
    openAcc: { pricing: false }, // which agency accordion sections are expanded
    // Agency-level pay rate engine settings (edited in the agency detail,
    // consumed by the Pricing engine + computed rate card).
    engine: {
      margin: 18,            // agency margin, % of charge build-up
      ot: 1.5,               // overtime multiplier
      rounding: 0,           // 0 = none; else round charge UP to nearest (e.g. 0.05)
      onCosts: [
        { key: "holiday", label: "Holiday pay accrual",   sub: "12.07% statutory",        pct: 12.07, on: true },
        { key: "ni",      label: "Employer's National Insurance", sub: "Secondary Class 1", pct: 13.80, on: true },
        { key: "pension", label: "Workplace pension",      sub: "Auto-enrolment minimum",  pct: 3.00,  on: true },
        { key: "levy",    label: "Apprenticeship levy",    sub: "0.5% of paybill",         pct: 0.50,  on: true },
      ],
    },
  };
  V1.state = state;
  // Restore the persisted "viewing as" role (account menu → Switch →
  // page reload). Admin, Manager and Agency Member are full shell roles;
  // anything else saved falls back to Admin. Managers land on their
  // Dashboard; Agency Members land on Dashboard → Clients.
  (function () {
    var saved = V1.savedRole();
    if (saved === "manager") { state.role = "manager"; state.view = "m-dashboard"; }
    else if (saved === "agency-member") { state.role = "agency-member"; state.view = "am-clients"; }
  })();
  // Default engine snapshot, for "Reset to defaults".
  V1.DEFAULT_ENGINE = JSON.parse(JSON.stringify(state.engine));

  // ============================================================
  //  Responsive breakpoints (align with the V1/Everest grid):
  //    desktop  > 1024px  — full sidebar, manual collapse rail
  //    tablet   769–1024  — sidebar auto-collapses to the icon rail
  //    mobile   ≤ 768px   — sidebar hidden as an off-canvas drawer,
  //                         opened from the top-bar hamburger
  // ============================================================
  V1.BP = { tablet: 1024, mobile: 768 };
  V1.bp = function () {
    var w = window.innerWidth;
    if (w <= V1.BP.mobile) return "mobile";
    if (w <= V1.BP.tablet) return "tablet";
    return "desktop";
  };
  // Reconcile state with the current breakpoint when it changes. Returns
  // true if anything changed (so the caller can re-render). Tablet auto-
  // collapses the rail; desktop restores the expanded sidebar; entering
  // or leaving mobile always closes the off-canvas drawer.
  function syncBreakpoint() {
    var bp = V1.bp();
    if (bp === state._bp) return false;
    var prev = state._bp;
    state._bp = bp;
    if (bp === "tablet") state.collapsed = true;
    else if (bp === "desktop" && prev !== null) state.collapsed = false;
    if (bp === "mobile" || prev === "mobile") state.mobileNavOpen = false;
    return true;
  }

  // ============================================================
  //  Content router — which page renders for the current view.
  // ============================================================
  function content() {
    // Manager role — Dashboard, Book Now and its Checkout step are live.
    if (state.role === "manager") {
      if (state.view === "m-booknow") return V1.pages.bookNow.render();
      if (state.view === "m-checkout") return V1.pages.bookNowCheckout.render();
      if (state.view === "m-staffing") return V1.pages.myStaffing.render();
      if (state.view === "m-team") return V1.pages.myTeam.render();
      if (state.view === "m-managers") return V1.pages.managers.render();
      if (state.view === "m-accreditations") return V1.pages.managerAccreditations.render();
      if (state.view === "m-payment") return V1.pages.managerPayment.render();
      if (state.view === "m-feedback") return V1.pages.managerFeedback.render();
      if (state.view === "m-refer") return V1.pages.managerRefer.render();
      if (state.view === "m-timesheets") return V1.pages.timesheets.render();
      return V1.pages.managerDashboard.render();
    }
    // Agency Member role — Dashboard → Clients, Workforce (Active /
    // Suspended / Terminated) and Jobs (Past / Active / Future + the
    // job record) are live in this build.
    if (state.role === "agency-member") {
      if (state.view === "am-settings-page") return V1.pages.agencySettings.render();
      if (state.view === "am-workforce") return V1.pages.agencyWorkforce.render();
      if (state.view === "am-job-detail") return V1.pages.agencyJobDetail.render();
      if (state.view === "am-jobs") return V1.pages.agencyJobs.render();
      if (state.view === "am-exports") return V1.pages.agencyExports.render();
      return V1.pages.agencyClients.render();
    }
    if (state.view === "home") {
      return V1.pages.home.render();
    }
    if (state.view === "dashboards") {
      return V1.pages.dashboard.render();
    }
    if (state.view === "leads") {
      return V1.pages.leads.render();
    }
    if (state.view === "clients") {
      if (state.companyDetail) return V1.pages.company.render();
      if (state.clientDetail) {
        return state.clientDetail.kind === "division"
          ? V1.pages.division.render()
          : V1.pages.unit.render();
      }
      return V1.pages.clients.render();
    }
    if (state.view === "jobs") {
      if (state.jobDetail) return V1.pages.jobDetail.render();
      return V1.pages.jobs.render();
    }
    if (state.view === "timesheets") {
      return V1.pages.timesheets.render();
    }
    if (state.view === "applicants") {
      if (state.applicantDetail) return V1.pages.applicantDetail.render();
      return V1.pages.applicants.render();
    }
    if (state.view === "talent") {
      if (state.talentDetail) return V1.pages.talentDetail.render();
      return V1.pages.talent.render();
    }
    if (state.view === "denied") {
      if (state.talentDetail) return V1.pages.talentDetail.render();
      return V1.pages.denied.render();
    }
    if (state.view === "terminated") {
      if (state.talentDetail) return V1.pages.talentDetail.render();
      return V1.pages.terminated.render();
    }
    if (state.view === "settings") {
      if (state.settingsItem === "pricing") return V1.pages.pricing.render();
      if (state.settingsItem === "featureflags") return V1.pages.featureFlags.render();
      return V1.pages.settings.renderStub();
    }
    // Agencies area (the contract flow, then the record detail, win over
    // whichever list is active)
    if (state.agencyTab === "contract") return V1.pages.agencyContract.render();
    if (state.agencyTab === "detail") return V1.pages.agencies.render();
    if (state.agencySub === "invite") {
      return V1.pages.agenciesInvite.render();
    }
    if (state.agencySub === "deactivated") return V1.pages.agenciesDeactivated.render();
    if (state.agencySub === "invoices") return V1.pages.agenciesInvoices.render();
    return V1.pages.agenciesList.render();
  }

  // ============================================================
  //  Render — shell + active page, then wire.
  // ============================================================
  function render() {
    var app = V1.app = document.getElementById("app");
    // Drop any collapsed-rail tooltip left showing across a re-render.
    var staleTip = document.querySelector(".nav-tip.show");
    if (staleTip) staleTip.classList.remove("show");
    var bp = V1.bp();
    var bodyCls = "proto-body";
    if (bp === "mobile") {
      bodyCls += " is-mobile" + (state.mobileNavOpen ? " nav-open" : "");
    } else {
      if (bp === "tablet") bodyCls += " is-tablet";
      if (state.collapsed) bodyCls += " is-collapsed";
    }
    app.innerHTML =
      V1.chrome.topbar() +
      '<div class="' + bodyCls + '">' +
        (state.role === "manager"
          ? V1.chrome.managerSidebar()
          : state.role === "agency-member"
          ? V1.chrome.agencyMemberSidebar()
          : (state.view === "settings" || state.settingsMenuOpen ? V1.chrome.settingsSidebar() : V1.chrome.mainSidebar())) +
        '<div class="proto-scrim" data-act="close-mobile-nav" aria-hidden="true"></div>' +
        '<main class="proto-main"><div class="proto-main-inner' + (state.view === "home" || state.view === "dashboards" || state.view === "jobs" || state.view === "timesheets" || state.view === "m-dashboard" || state.view === "m-booknow" || state.view === "m-checkout" || state.view === "m-staffing" || state.view === "m-team" || state.view === "m-managers" || state.view === "m-accreditations" || state.view === "m-payment" || state.view === "m-feedback" || state.view === "m-refer" || state.view === "m-timesheets" ? " proto-main-inner--full" : "") + '">' + content() + '</div>' + V1.chrome.footer() + '</main>' +
      '</div>';
    V1.fillIcons(app);
    wire(app);
    // Global: single-line truncation + hover reveal across every table.
    if (V1.enhanceTables) V1.enhanceTables(app);
    // Global: interactive checkbox filter popovers on every value-filter pill.
    if (V1.filters) V1.filters.enhance(app);
  }
  V1.render = render;

  // ============================================================
  //  Event wiring (delegated per render)
  // ============================================================
  function wire(app) {
    // Mobile: tapping any routing link in the off-canvas drawer dismisses it.
    // Capture-phase so the flag is cleared before the link's own handler
    // re-renders. Section expand/collapse toggles deliberately keep it open.
    var sb = app.querySelector(".proto-sidebar");
    if (sb) sb.addEventListener("click", function (e) {
      if (V1.bp() !== "mobile") return;
      if (e.target.closest("[data-nav],[data-mnav],[data-amsub],[data-amwf],[data-amjob],[data-amexp],[data-amset],[data-clientsub],[data-jobssub],[data-workforcesub],[data-agencysub],[data-set],[data-act='home']")) {
        state.mobileNavOpen = false;
      }
    }, true);

    // primary nav — simple tabs (Dashboards / Leads / Timesheets / Settings)
    app.querySelectorAll("[data-nav]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        var id = b.getAttribute("data-nav");
        if (id === "dashboards") { state.view = "dashboards"; render(); }
        else if (id === "leads") { state.view = "leads"; render(); }
        else if (id === "timesheets") { state.view = "timesheets"; render(); }
        else if (id === "invoices") { state.view = "agencies"; state.agencySub = "invoices"; state.agencyTab = "list"; render(); }
        else if (id === "settings") {
          // Open the Settings sub-nav as a flyout WITHOUT leaving the
          // current page. The user picks a settings page from the submenu,
          // or clicks away to dismiss it back to the main menu.
          e.stopPropagation();
          state.settingsReturn = state.view;
          state.settingsMenuOpen = true;
          render();
        }
        else { toast(b.textContent.trim() + " isn’t part of this prototype"); }
      });
    });

    // manager primary nav — Dashboard and Book Now are the live tabs
    app.querySelectorAll("[data-mnav]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-mnav");
        var mViewFor = { booknow: "m-booknow", mystaffing: "m-staffing", myteam: "m-team", managers: "m-managers", accreditations: "m-accreditations", payment: "m-payment", feedback: "m-feedback", refer: "m-refer", timesheets: "m-timesheets", dashboard: "m-dashboard" };
        state.view = mViewFor[id] || "m-dashboard";
        render();
      });
    });

    // agency member nav — Dashboard → Clients is the only live item
    app.querySelectorAll("[data-amsub]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.view = "am-clients";
        state.amSub = b.getAttribute("data-amsub");
        state.amClientsPage = 1;
        state.navExpanded["am-dashboard"] = true;
        render();
      });
    });

    // agency member Workforce sub-nav — Active / Suspended / Terminated
    // route to the live worker lists
    app.querySelectorAll("[data-amwf]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.view = "am-workforce";
        state.amWfTab = b.getAttribute("data-amwf");
        state.navExpanded["am-workforce"] = true;
        render();
      });
    });

    // agency member Jobs sub-nav — Past / Active / Future route to the
    // live booking lists
    app.querySelectorAll("[data-amjob]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.view = "am-jobs";
        state.amJobsTab = b.getAttribute("data-amjob");
        state.navExpanded["am-jobs"] = true;
        render();
      });
    });

    // agency member Jobs → Exports — the timesheets export page
    app.querySelectorAll("[data-amexp]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.view = "am-exports";
        state.navExpanded["am-jobs"] = true;
        render();
      });
    });

    // agency member Settings sub-nav — each item routes to its empty-state page
    app.querySelectorAll("[data-amset]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.view = "am-settings-page";
        state.amSettingsItem = b.getAttribute("data-amset");
        state.navExpanded["am-settings"] = true;
        render();
      });
    });

    // primary nav — expandable section headers (Clients / Workforce / Jobs /
    // Agencies). Toggle the section open/closed in place (no re-render) so the
    // max-height animation plays; persist the open state for future renders.
    app.querySelectorAll("[data-toggle]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.preventDefault();
        var id = b.getAttribute("data-toggle");
        var grp = b.closest(".nav-group");
        if (!grp) return;
        var open = grp.classList.toggle("expanded");
        if (state.navExpanded.hasOwnProperty(id)) state.navExpanded[id] = open;
      });
    });

    // inert section children (Companies, Talent, Past, Invite, …) → toast
    app.querySelectorAll("[data-stub]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.preventDefault();
        toast(b.getAttribute("data-stub") + " isn’t part of this prototype");
      });
    });

    // Clients sub-nav — Companies / Divisions / Units / Sub-Units all route
    app.querySelectorAll("[data-clientsub]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.view = "clients";
        state.clientsSub = b.getAttribute("data-clientsub");
        state.companyDetail = null;
        state.clientDetail = null;
        state.navExpanded.clients = true;
        render();
      });
    });

    // Jobs sub-nav — Past / Active / Future / Calendar / Attention all route
    app.querySelectorAll("[data-jobssub]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.view = "jobs";
        state.jobsTab = b.getAttribute("data-jobssub");
        state.jobDetail = null;
        state.navExpanded.jobs = true;
        render();
      });
    });

    // Jobs in-page tab bar (Past / Active / Future / Calendar)
    app.querySelectorAll("[data-jobstab]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.jobsTab = b.getAttribute("data-jobstab");
        state.jobDetail = null;
        render();
      });
    });

    // Workforce sub-nav — Applicants / Talent route to live list pages
    app.querySelectorAll("[data-workforcesub]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.view = b.getAttribute("data-workforcesub");
        state.talentDetail = null;
        state.applicantDetail = null;
        state.navExpanded.workforce = true;
        render();
      });
    });

    // Agencies sub-nav — "Invite" and "Active" route to live list pages
    app.querySelectorAll("[data-agencysub]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-agencysub");
        if (id === "active") { state.view = "agencies"; state.agencySub = "active"; state.agencyTab = "list"; state.navExpanded.agencies = true; render(); }
        else if (id === "invite") { state.view = "agencies"; state.agencySub = "invite"; state.agencyTab = "list"; state.navExpanded.agencies = true; render(); }
        else if (id === "deactivated") { state.view = "agencies"; state.agencySub = "deactivated"; state.agencyTab = "list"; state.deactivatedPage = 1; state.navExpanded.agencies = true; render(); }
        else if (id === "invoices") { state.view = "agencies"; state.agencySub = "invoices"; state.agencyTab = "list"; state.navExpanded.agencies = true; render(); }
        else { toast(b.textContent.trim() + " isn’t part of this prototype"); }
      });
    });

    // settings sub-nav — picking an item commits navigation into that
    // settings page and closes the flyout-preview state.
    app.querySelectorAll("[data-set]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.view = "settings";
        state.settingsItem = b.getAttribute("data-set");
        state.settingsMenuOpen = false;
        render();
      });
    });

    // "viewing as" selection (top-bar account menu) — each role row carries
    // its org, so picking a role switches into THAT org + role.
    app.querySelectorAll("[data-role]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-role");
        var orgId = b.getAttribute("data-org");
        var orgChanged = orgId && orgId !== V1.activeOrgId;
        var roleName = (V1.ROLES.filter(function (r) { return r.id === id; })[0] || {}).label || id;
        var orgObj = (V1.ORGS.filter(function (o) { return o.id === orgId; })[0] || {});
        var orgName = orgObj.short || orgObj.name || "";
        // Already in this exact org + role.
        if (!orgChanged && id === state.role) { closeAccountMenu(); return; }
        // Worker is a side-panel preview. Same org → open the panel now;
        // different org → switch org first, auto-open the panel after reload.
        if (id === "worker") {
          if (orgChanged) {
            V1.saveOrg(orgId);
            try { sessionStorage.setItem("flexwork-open-worker", "1"); } catch (er) {}
            toast("Switching to " + orgName + "…");
            setTimeout(function () { location.reload(); }, 400);
            return;
          }
          closeAccountMenu();
          if (window.V1WorkerPanel) {
            window.V1WorkerPanel.open();
            if (window.V1WorkerPanel.isOpen()) toast("Opened worker mobile preview");
          }
          return;
        }
        // Manager (Mobile) — same side-panel approach as Worker: same org
        // → open the panel now; different org → switch org first, then
        // auto-open the panel after reload.
        if (id === "manager-mobile") {
          if (orgChanged) {
            V1.saveOrg(orgId);
            try { sessionStorage.setItem("flexwork-open-manager-mobile", "1"); } catch (er) {}
            toast("Switching to " + orgName + "…");
            setTimeout(function () { location.reload(); }, 400);
            return;
          }
          closeAccountMenu();
          if (window.V1ManagerMobilePanel) {
            window.V1ManagerMobilePanel.open();
            if (window.V1ManagerMobilePanel.isOpen()) toast("Opened manager mobile preview");
          }
          return;
        }
        // Admin / Manager / Agency Member — full shell switch: persist the
        // org (if changed) and role, then reload into the new context.
        if (id === "manager" || id === "admin" || id === "agency-member") {
          closeAccountMenu();
          if (orgChanged) V1.saveOrg(orgId);
          V1.saveRole(id);
          toast("Switching to " + roleName + (orgChanged ? " · " + orgName : "") + "…");
          setTimeout(function () { location.reload(); }, 400);
          return;
        }
        closeAccountMenu();
        toast("Switching to " + roleName + " is launching soon");
      });
    });

    // Region (country) selection (top-bar locale menu) — picking a region
    // re-localizes EVERY org's data (cities, addresses, currency, timezones)
    // and reloads, exactly like an org switch.
    app.querySelectorAll("[data-country]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-country");
        if (id === V1.activeCountryId) { closeCountryMenu(); return; }
        var c = (V1.COUNTRIES.filter(function (x) { return x.id === id; })[0] || {});
        closeCountryMenu();
        V1.saveCountry(id);
        toast("Switching region to " + (c.label || id) + "…");
        setTimeout(function () { location.reload(); }, 400);
      });
    });

    // generic delegated actions
    app.querySelectorAll("[data-act]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        var a = b.getAttribute("data-act");
        if (a === "noop") { e.preventDefault(); return; }
        switch (a) {
          case "home": e.preventDefault(); state.view = state.role === "manager" ? "m-dashboard" : state.role === "agency-member" ? "am-clients" : "home"; state.settingsMenuOpen = false; render(); break;
          case "backtoapp": state.settingsMenuOpen = false; state.view = state.settingsReturn || "dashboards"; render(); break;
          case "settings-root": state.view = "settings"; render(); break;
          case "agency-list": state.agencyTab = "list"; state.contract = null; render(); break;
          case "agency-detail": state.agencyTab = "detail"; state.contract = null; render(); window.scrollTo(0, 0); break;
          case "amjob-back": state.view = "am-jobs"; render(); break;
          case "collapse": state.collapsed = !state.collapsed; render(); break;
          case "mobile-nav": e.preventDefault(); state.mobileNavOpen = !state.mobileNavOpen; render(); break;
          case "close-mobile-nav": state.mobileNavOpen = false; render(); break;
          case "go-pricing": state.view = "settings"; state.settingsItem = "pricing"; render(); break;
          case "download-template": V1.engine.downloadTemplate(); break;
          case "remove-file": state.upload = null; render(); break;
          case "process":
            if (state.upload && !state.upload.processed) { state.upload.processed = true; render(); toast("Rate automation applied"); }
            break;
          case "company-back": state.companyDetail = null; render(); break;
          case "bn-back": state.view = "m-booknow"; render(); window.scrollTo(0, 0); break;
          case "job-back": state.jobDetail = null; render(); break;
          case "talent-back": state.talentDetail = null; render(); break;
          case "applicant-back": state.applicantDetail = null; render(); break;
          case "talent-jobs": toast("Jobs list isn’t part of this prototype"); break;
          case "rec-back": state.clientDetail = null; render(); break;
          case "company-remove": toast("Remove company isn’t part of this prototype"); break;
          case "company-jobs": toast("Jobs list isn’t part of this prototype"); break;
          case "copy-company-guid":
            try { navigator.clipboard.writeText("532c5c28-2c18-46e1-bb20-9c3f8a1b2c3d"); } catch (er) {}
            toast("GUID copied"); break;
          case "copy-guid":
            try { navigator.clipboard.writeText(b.getAttribute("data-guid-value") || "5b488f4f-391f-405a-87ca-1811a0f63ac8"); } catch (er) {}
            toast("GUID copied"); break;
          case "invite-agency": toast("Invite Agency form isn’t part of this prototype"); break;
          case "update-contract": V1.pages.agencyContract.start(); render(); window.scrollTo(0, 0); break;
          case "deactivate": toast("Deactivate isn’t part of this prototype"); break;
          case "reactivate": toast("Reactivate isn’t part of this prototype"); break;
          case "open-agency-settings": state.view = "agencies"; state.agencyTab = "detail"; state.openAcc.pricing = true; render(); toast("Agency engine settings"); break;
          case "save-engine": toast("Engine settings saved — rates recalculated"); break;
          case "reset-engine":
            state.engine = JSON.parse(JSON.stringify(V1.DEFAULT_ENGINE));
            render(); toast("Engine reset to defaults"); break;
          case "bell": toast("No new notifications"); break;
          case "country-menu": e.stopPropagation(); toggleCountryMenu(); break;
          case "user-guides": e.preventDefault(); toast("User Guides aren’t part of this prototype"); break;
          case "api-docs": e.preventDefault(); toast("API Docs aren’t part of this prototype"); break;
          case "signout": toast("Sign-out isn’t part of this prototype"); break;
          case "profile": toast("Profile isn’t part of this prototype"); break;
          case "org-toggle": {
            e.stopPropagation();
            var headEl = b.closest(".proto-org-head") || b;
            var orgEl = headEl.closest(".proto-org");
            var rolesEl = orgEl && orgEl.querySelector(".proto-org-roles");
            var chevEl = headEl.querySelector(".proto-org-chev");
            if (rolesEl) {
              var collapsed = rolesEl.hasAttribute("hidden");
              if (collapsed) { rolesEl.removeAttribute("hidden"); }
              else { rolesEl.setAttribute("hidden", ""); }
              headEl.setAttribute("aria-expanded", collapsed ? "true" : "false");
              if (chevEl) {
                chevEl.setAttribute("data-icon", collapsed ? "ChevronUp" : "ChevronDown");
                chevEl.removeAttribute("data-filled");
                chevEl.innerHTML = "";
                V1.fillIcons(headEl);
              }
            }
            break;
          }
          case "account": e.stopPropagation(); toggleAccountMenu(); break;
          default: break;
        }
      });
    });

    // delegate page-specific element wiring to the active page module
    if (state.role === "manager") {
      if (state.view === "m-booknow") V1.pages.bookNow.wire(app);
      else if (state.view === "m-checkout") V1.pages.bookNowCheckout.wire(app);
      else if (state.view === "m-staffing") V1.pages.myStaffing.wire(app);
      else if (state.view === "m-team") V1.pages.myTeam.wire(app);
      else if (state.view === "m-managers") V1.pages.managers.wire(app);
      else if (state.view === "m-accreditations") V1.pages.managerAccreditations.wire(app);
      else if (state.view === "m-payment") V1.pages.managerPayment.wire(app);
      else if (state.view === "m-feedback") V1.pages.managerFeedback.wire(app);
      else if (state.view === "m-refer") V1.pages.managerRefer.wire(app);
      else if (state.view === "m-timesheets") V1.pages.timesheets.wire(app);
      else V1.pages.managerDashboard.wire(app);
    } else if (state.role === "agency-member") {
      if (state.view === "am-job-detail") V1.pages.agencyJobDetail.wire(app);
      else if (state.view === "am-workforce") V1.pages.agencyWorkforce.wire(app);
      else if (state.view === "am-jobs") V1.pages.agencyJobs.wire(app);
      else if (state.view === "am-exports") V1.pages.agencyExports.wire(app);
      else V1.pages.agencyClients.wire(app);
    } else if (state.view === "home") {
      V1.pages.home.wire(app);
    } else if (state.view === "dashboards") {
      V1.pages.dashboard.wire(app);
    } else if (state.view === "leads") {
      V1.pages.leads.wire(app);
    } else if (state.view === "clients") {
      if (state.companyDetail) V1.pages.company.wire(app);
      else if (state.clientDetail) {
        if (state.clientDetail.kind === "division") V1.pages.division.wire(app);
        else V1.pages.unit.wire(app);
      }
      else V1.pages.clients.wire(app);
    } else if (state.view === "jobs") {
      if (state.jobDetail) V1.pages.jobDetail.wire(app);
      else V1.pages.jobs.wire(app);
    } else if (state.view === "timesheets") {
      V1.pages.timesheets.wire(app);
    } else if (state.view === "applicants") {
      if (state.applicantDetail) V1.pages.applicantDetail.wire(app);
      else V1.pages.applicants.wire(app);
    } else if (state.view === "talent") {
      if (state.talentDetail) V1.pages.talentDetail.wire(app);
      else V1.pages.talent.wire(app);
    } else if (state.view === "denied") {
      if (state.talentDetail) V1.pages.talentDetail.wire(app);
      else V1.pages.denied.wire(app);
    } else if (state.view === "terminated") {
      if (state.talentDetail) V1.pages.talentDetail.wire(app);
      else V1.pages.terminated.wire(app);
    } else if (state.view === "agencies") {
      if (state.agencyTab === "contract") V1.pages.agencyContract.wire(app);
      else if (state.agencyTab === "detail") V1.pages.agencies.wire(app);
      else if (state.agencySub === "invite") V1.pages.agenciesInvite.wire(app);
      else if (state.agencySub === "deactivated") V1.pages.agenciesDeactivated.wire(app);
      else if (state.agencySub === "invoices") V1.pages.agenciesInvoices.wire(app);
      else V1.pages.agenciesList.wire(app);
    } else if (state.view === "settings" && state.settingsItem === "pricing") {
      V1.pages.pricing.wire(app);
    } else if (state.view === "settings" && state.settingsItem === "featureflags") {
      V1.pages.featureFlags.wire(app);
    }
  }

  // ---------- Account / role menu open-close ----------
  function toggleAccountMenu() {
    var menu = document.getElementById("acct-menu");
    if (menu) menu.hidden = !menu.hidden;
  }
  function closeAccountMenu() {
    var menu = document.getElementById("acct-menu");
    if (menu) menu.hidden = true;
  }
  // ---------- Region (country) menu open-close ----------
  function toggleCountryMenu() {
    var menu = document.getElementById("country-menu");
    if (menu) menu.hidden = !menu.hidden;
  }
  function closeCountryMenu() {
    var menu = document.getElementById("country-menu");
    if (menu) menu.hidden = true;
  }
  // Close the menu on any outside click — bound ONCE so it survives
  // every re-render (the menu element is rebuilt but the id is stable).
  document.addEventListener("click", function (e) {
    var menu = document.getElementById("acct-menu");
    if (!menu || menu.hidden) return;
    if (!e.target.closest || !e.target.closest(".proto-account")) closeAccountMenu();
  });
  // Close the region menu on any outside click — bound ONCE, id is stable.
  document.addEventListener("click", function (e) {
    var menu = document.getElementById("country-menu");
    if (!menu || menu.hidden) return;
    if (!e.target.closest || !e.target.closest(".proto-locale")) closeCountryMenu();
  });

  // Dismiss the Settings flyout-preview on any click outside the sub-nav
  // sidebar — returning to the main menu on the same page. Bound ONCE so
  // it survives re-renders. Only active while previewing (Settings opened
  // but no page chosen yet); once a settings page is committed
  // (state.view === "settings") the sub-nav stays put and "Back to app"
  // is the way out.
  document.addEventListener("click", function (e) {
    if (!state.settingsMenuOpen || state.view === "settings") return;
    if (e.target.closest && e.target.closest(".proto-sidebar")) return;
    state.settingsMenuOpen = false;
    render();
  });

  // ============================================================
  //  Collapsed-rail hover tooltips (DS "nav-tip") — bound ONCE.
  //  A single callout lives on <body> (outside #app) so it survives
  //  re-renders and escapes the rail's overflow clip. Delegated mouse
  //  events mean it keeps working even though the sidebar is rebuilt on
  //  every render. Only shown while the sidebar rail is collapsed.
  // ============================================================
  (function () {
    var tip = document.createElement("div");
    tip.className = "nav-tip";
    tip.innerHTML = '<span class="nav-tip__arrow"></span>' +
      '<span class="nav-tip__icon"></span>' +
      '<span class="nav-tip__label"></span>';
    document.body.appendChild(tip);
    var tipIcon = tip.querySelector(".nav-tip__icon");
    var tipLabel = tip.querySelector(".nav-tip__label");

    function show(tab) {
      var body = tab.closest(".proto-body");
      if (!body || !body.classList.contains("is-collapsed")) return;
      var sidebar = tab.closest(".proto-sidebar");
      var iconEl = tab.querySelector(".nav-tab__icon");
      var labelEl = tab.querySelector(".nav-tab__label");
      if (!sidebar || !iconEl || !labelEl) return;
      tipIcon.innerHTML = iconEl.innerHTML;            // clone the FA glyph
      tipLabel.textContent = labelEl.textContent.trim();
      var ir = iconEl.getBoundingClientRect();
      var sr = sidebar.getBoundingClientRect();
      tip.style.left = (sr.right + 6) + "px";
      tip.style.top = (ir.top + ir.height / 2) + "px";
      tip.classList.add("show");
    }
    function hide() { tip.classList.remove("show"); }

    document.addEventListener("mouseover", function (e) {
      var tab = e.target.closest && e.target.closest(".nav-tab");
      if (tab) show(tab);
    });
    document.addEventListener("mouseout", function (e) {
      if (!e.target.closest) return;
      var tab = e.target.closest(".nav-tab");
      if (!tab) return;
      var to = e.relatedTarget;
      if (!to || !to.closest || to.closest(".nav-tab") !== tab) hide();
    });
  })();

  // ============================================================
  //  Boot
  // ============================================================
  // Re-reconcile with the viewport when it crosses a breakpoint. Uses
  // rAF to coalesce resize bursts and only re-renders on an actual
  // breakpoint change (so typing/scroll-driven resizes are cheap).
  var resizeRaf = null;
  window.addEventListener("resize", function () {
    if (resizeRaf) return;
    resizeRaf = requestAnimationFrame(function () {
      resizeRaf = null;
      if (syncBreakpoint()) render();
    });
  });

  syncBreakpoint();
  render();

  // A worker-preview switch that crossed an org change reloads the page;
  // once everything (incl. worker-panel.js) is ready, open the panel.
  window.addEventListener("load", function () {
    try {
      if (sessionStorage.getItem("flexwork-open-worker") === "1") {
        sessionStorage.removeItem("flexwork-open-worker");
        if (window.V1WorkerPanel) window.V1WorkerPanel.open();
      }
      if (sessionStorage.getItem("flexwork-open-manager-mobile") === "1") {
        sessionStorage.removeItem("flexwork-open-manager-mobile");
        if (window.V1ManagerMobilePanel) window.V1ManagerMobilePanel.open();
      }
    } catch (e) {}
  });
})(window.V1);
