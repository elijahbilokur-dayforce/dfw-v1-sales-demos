// =====================================================================
//  FLEX WORK V1 · linear demo root  (IA version: V1)
//  ---------------------------------------------------------------------
//  The root for "Linear Demo.html" — the on-rails walkthrough build of
//  the V1 app. Same shell, same chrome, same page modules as the
//  baseline index; the difference is the router: instead of free
//  navigation the demo advances through an ordered list of STEPS.
//
//  Rules that define this build:
//    1. Sidebar page links are UNLINKED by default — the sidebar renders
//       exactly as the baseline (icons, groups, active rail) but answers
//       with a toast. A beat may whitelist detours (the manager beats
//       keep My Team / Timesheets / Accreditations live) or hand a tab
//       to the script (the manager's Book Now advances the demo).
//    2. The shell follows the beat's ROLE: Admin, Manager and Agency
//       Member render their own baseline sidebars; worker beats render
//       a full-bleed stage with the Everest phone island and no sidebar.
//       The top-bar identity follows the beat's persona (the org's
//       account manager, the agency contact, the spine worker).
//    3. Region (country) switching is LIVE, same as index — picking a
//       region re-localizes every org's data, then reloads onto the
//       same demo step.
//    4. Org switching is LIVE, same as index — the account menu lists
//       orgs with no role rows; picking one regenerates the dataset.
//    5. The current step survives those reloads (sessionStorage).
//    6. Movement between steps belongs to the Everest presenter island
//       (linear-notes.jsx) plus each beat's own advance affordance
//       (roster row, Create a New Booking, Confirm, Assign, Accept).
//
//  Loaded LAST, in place of app.js. Beats and their fields live in
//  linear-steps.js; demo-only pages + the booking plan in
//  pages/linear-extras.js; the worker phone island in linear-mobile.jsx.
// =====================================================================
(function (V1) {
  "use strict";
  var toast = V1.toast;
  var OFF = " isn’t part of the linear demo";
  V1.LINEAR = true;

  // ============================================================
  //  The scripted path — the beat list from linear-steps.js.
  // ============================================================
  var STEPS = (V1.LINEAR_SCRIPT && V1.LINEAR_SCRIPT.steps) ||
    [{ id: "dashboard", page: "dashboard", view: "dashboards", full: true }];
  function stepIndex(id) {
    for (var i = 0; i < STEPS.length; i++) if (STEPS[i].id === id) return i;
    return 0;
  }
  // Region / org switches reload the page (the dataset is regenerated at
  // boot), so the step is parked in sessionStorage FOR THAT RELOAD ONLY —
  // a one-shot handoff, cleared on read. A fresh open of the demo always
  // starts on step 1.
  var STEP_KEY = "flexwork-linear-step";
  function savedStep() {
    try {
      var v = parseInt(sessionStorage.getItem(STEP_KEY), 10);
      sessionStorage.removeItem(STEP_KEY);
      return isNaN(v) ? 0 : Math.max(0, Math.min(STEPS.length - 1, v));
    } catch (e) { return 0; }
  }
  function saveStep(i) {
    try { sessionStorage.setItem(STEP_KEY, String(i)); } catch (e) {}
  }

  // ============================================================
  //  App state — same shape as the baseline app so every page module
  //  reads what it expects; pinned to the demo's step.
  // ============================================================
  var state = {
    step: 0,
    view: "dashboards",
    homeOpen: {},
    clientsSub: "companies",
    companyDetail: null,
    companyAcc: {},
    clientDetail: null,
    recordAcc: {},
    talentDetail: null,
    talentAcc: {},
    applicantDetail: null,
    applicantAcc: {},
    jobsTab: "past",
    staffingTab: "active",
    jobDetail: null,
    jobAcc: {},
    agencyTab: "list",
    agencySub: "active",
    agencySort: null,
    deactivatedPage: 1,
    deactivatedPageSize: 10,
    settingsItem: "pricing",
    settingsMenuOpen: false,
    settingsReturn: "dashboards",
    role: "admin",
    collapsed: false,
    mobileNavOpen: false,
    _bp: null,
    navExpanded: { clients: false, workforce: false, jobs: false, agencies: false,
      "am-dashboard": false, "am-workforce": false, "am-jobs": false, "am-settings": false },
    amSub: "clients",
    amWfTab: "active",
    amJobsTab: "past",
    amExpBegin: "",
    amExpEnd: "",
    amSettingsItem: "coverage",
    amClientsPage: 1,
    clientsSort: {},
    upload: null,
    exampleRole: 0,
    openAcc: { pricing: false },
    engine: {
      margin: 18,
      ot: 1.5,
      rounding: 0,
      onCosts: [
        { key: "holiday", label: "Holiday pay accrual",   sub: "12.07% statutory",        pct: 12.07, on: true },
        { key: "ni",      label: "Employer's National Insurance", sub: "Secondary Class 1", pct: 13.80, on: true },
        { key: "pension", label: "Workplace pension",      sub: "Auto-enrolment minimum",  pct: 3.00,  on: true },
        { key: "levy",    label: "Apprenticeship levy",    sub: "0.5% of paybill",         pct: 0.50,  on: true },
      ],
    },
  };
  V1.state = state;
  V1.DEFAULT_ENGINE = JSON.parse(JSON.stringify(state.engine));

  // ============================================================
  //  Personas — the demo's fixed cast (V1.linearDemo.cast): Dana Park
  //  (program admin, steps 1–3), Marcus Lee (hiring manager), Marco
  //  Alvarez (agency admin) and Maya Lin (worker). Names + avatar photos
  //  stay constant across org / region switches; linear-extras rewrites
  //  the org spine to match so the story stays coherent.
  // ============================================================
  var BASE_USER = V1.USER;
  function initialsOf(nm) {
    return String(nm).split(/\s+/).map(function (w) { return w[0]; }).slice(0, 2).join("").toUpperCase();
  }
  var CAST = (V1.linearDemo && V1.linearDemo.cast) || {};
  function persona(c) {
    var domain = String((BASE_USER && BASE_USER.email) || "user@flexwork.com").split("@")[1] || "flexwork.com";
    return { name: String(c.name).split(/\s+/)[0], fullName: c.name,
      email: String(c.name).toLowerCase().split(/\s+/).join(".") + "@" + domain,
      initials: initialsOf(c.name), avatar: c.avatar || "" };
  }
  var ADMIN_USER = CAST.admin ? persona(CAST.admin) : BASE_USER;
  function personaFor(s) {
    if (s.role === "manager" && CAST.manager) return persona(CAST.manager);
    if (s.role === "agency-member" && CAST.agency) return persona(CAST.agency);
    if (s.role === "worker" && CAST.worker) return persona(CAST.worker);
    return null;
  }

  // ============================================================
  //  Beat entry setup — the state each beat expects on arrival (sidebar
  //  highlights, expanded groups, the pre-filled booking form). Runs on
  //  every entry, so Back / re-entry always lands on the beat's start.
  // ============================================================
  var SETUP = {
    "agency-roster": function () { state.agencySub = "active"; state.agencyTab = "list"; state.navExpanded.agencies = true; },
    "rate-cards": function () {
      state.agencySub = "active"; state.agencyTab = "detail";
      state.navExpanded.agencies = true;
      state.openAcc = { pricing: true };
    },
    "booking": function () { if (V1.linearDemo) V1.linearDemo.prefill(); },
    "agency-fill": function () {
      state.amJobsTab = "future"; state.navExpanded["am-jobs"] = true;
      if (V1.pages.demoAgencyJob) V1.pages.demoAgencyJob.enter();
    },
  };
  function enterStep(i) {
    var s = STEPS[i] || STEPS[0];
    state.view = s.view || "";
    if (SETUP[s.id]) SETUP[s.id]();
  }

  // ============================================================
  //  Step navigation — the only way the demo moves.
  // ============================================================
  function step() { return STEPS[state.step] || STEPS[0]; }
  var listeners = [];
  V1.linear = {
    steps: STEPS,
    current: step,
    index: function () { return state.step; },
    subscribe: function (fn) {
      listeners.push(fn);
      return function () { listeners = listeners.filter(function (f) { return f !== fn; }); };
    },
    go: function (i) {
      if (i < 0 || i >= STEPS.length || i === state.step) return;
      state.step = i;
      enterStep(i);
      render();
      window.scrollTo(0, 0);
      listeners.forEach(function (fn) { fn(i); });
    },
    next: function () { V1.linear.go(state.step + 1); },
    back: function () { V1.linear.go(state.step - 1); },
  };

  // ============================================================
  //  Responsive breakpoints (identical to the baseline app).
  // ============================================================
  V1.BP = { tablet: 1024, mobile: 768 };
  V1.bp = function () {
    var w = window.innerWidth;
    if (w <= V1.BP.mobile) return "mobile";
    if (w <= V1.BP.tablet) return "tablet";
    return "desktop";
  };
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
  //  Unlinked sidebars — the baseline sidebar markup with every
  //  page-routing hook swapped for an inert data-stub. Visuals,
  //  ordering, icons and the active rail are untouched; only the
  //  destinations are removed. The manager sidebar keeps the beat's
  //  whitelisted detours live and hands Book Now to the script.
  // ============================================================
  var ROUTING_ATTRS = ["data-nav", "data-clientsub", "data-jobssub", "data-workforcesub",
    "data-agencysub", "data-set", "data-mnav", "data-amsub", "data-amwf", "data-amjob",
    "data-amexp", "data-amset"];
  function unlinkChrome(html) {
    var box = document.createElement("div");
    box.innerHTML = html;
    box.querySelectorAll(ROUTING_ATTRS.map(function (a) { return "[" + a + "]"; }).join(",")).forEach(function (el) {
      var labelEl = el.querySelector(".nav-tab__label");
      var label = (labelEl ? labelEl.textContent : el.textContent).trim();
      ROUTING_ATTRS.forEach(function (a) { el.removeAttribute(a); });
      el.setAttribute("data-stub", label);
    });
    // Global search is not part of the demo — the pill stays for parity
    // and answers with the same toast as an unlinked page.
    var pill = box.querySelector(".nav-search");
    if (pill) pill.setAttribute("data-stub", "Search");
    return box.innerHTML;
  }
  function managerDemoSidebar(s) {
    var box = document.createElement("div");
    box.innerHTML = V1.chrome.managerSidebar();
    var allowed = s.detours || [];
    box.querySelectorAll("[data-mnav]").forEach(function (el) {
      var id = el.getAttribute("data-mnav");
      if (id === "booknow") {
        el.removeAttribute("data-mnav");
        el.setAttribute("data-ldemo-act", s.booknow || "here");
      } else if (allowed.indexOf(id) === -1) {
        el.removeAttribute("data-mnav");
        var labelEl = el.querySelector(".nav-tab__label");
        el.setAttribute("data-stub", (labelEl ? labelEl.textContent : "").trim());
      }
    });
    return box.innerHTML;
  }
  function sidebarFor(s) {
    if (s.role === "manager") return managerDemoSidebar(s);
    if (s.role === "agency-member") return unlinkChrome(V1.chrome.agencyMemberSidebar());
    return unlinkChrome(V1.chrome.mainSidebar());
  }

  // ============================================================
  //  Account menu without roles — the baseline top bar with each org's
  //  role list removed, so an org row IS the switch (the demo pins the
  //  role to the beat). Region switching stays exactly as the baseline
  //  renders it. Agency / worker beats add a portal context label.
  // ============================================================
  function orgOnlyTopbar(s) {
    var box = document.createElement("div");
    box.innerHTML = V1.chrome.topbar();
    box.querySelectorAll(".proto-org").forEach(function (org) {
      var roles = org.querySelector(".proto-org-roles");
      if (roles) roles.remove();
      var head = org.querySelector(".proto-org-head");
      if (!head) return;
      var id = head.getAttribute("data-org");
      var current = id === V1.activeOrgId;
      head.removeAttribute("data-act");
      head.removeAttribute("aria-expanded");
      head.setAttribute("data-lorg", id);
      var chev = head.querySelector(".proto-org-chev");
      if (chev) chev.remove();
      var action = document.createElement("span");
      action.className = "proto-role-action proto-role-action--" + (current ? "current" : "switch");
      action.textContent = current ? "Current" : "Switch";
      head.appendChild(action);
    });
    // The signed-in persona's photo replaces the initials avatar.
    var av = box.querySelector(".proto-userbtn .proto-avatar");
    if (av && V1.USER && V1.USER.avatar) {
      av.classList.add("proto-avatar--photo");
      av.innerHTML = '<img src="' + V1.USER.avatar + '" alt="">';
    }
    return box.innerHTML;
  }

  // ============================================================
  //  Footer without the Changelog link — the demo footer keeps User
  //  Guides / API Docs (inert) and the powered-by mark only.
  // ============================================================
  function demoFooter() {
    var box = document.createElement("div");
    box.innerHTML = V1.chrome.footer();
    var cl = box.querySelector('.proto-footer-links a[href$="Changelog.html"]');
    if (cl) cl.remove();
    return box.innerHTML;
  }

  // ============================================================
  //  A beat whose page isn't built yet — the shell stays real and the
  //  content well states the beat and what it will show.
  // ============================================================
  function stubPage(beat, n) {
    var esc = V1.escapeHtml;
    return V1.crumb([{ label: "Linear Demo · Step " + n }]) +
      '<div class="proto-card proto-card--section"><div class="dsh-board dsh-board--empty">' +
        '<div class="dsh-empty">' +
          '<span class="dsh-empty-ico">' + V1.ico("FolderOpen") + '</span>' +
          '<div class="dsh-empty-copy">' +
            '<p class="dsh-empty-title">' + esc(beat.title) + '</p>' +
            '<p class="dsh-empty-text">' + esc(beat.action) + '</p>' +
          '</div>' +
        '</div>' +
      '</div></div>';
  }

  // ============================================================
  //  Beat-scoped wiring layered over REUSED index pages — the demo's
  //  advance affordances without touching the page modules themselves.
  //  intercept() binds in the CAPTURE phase so a page's own bubble
  //  handler on the same element never fires.
  // ============================================================
  function intercept(app, sel, fn) {
    app.querySelectorAll(sel).forEach(function (el) {
      el.addEventListener("click", function (e) {
        e.stopPropagation();
        e.preventDefault();
        fn(el, e);
      }, true);
    });
  }
  var DEMO_WIRE = {
    // Step 2 · the agency roster: the script's hero agency row is the
    // advance affordance; every other row answers with the demo toast.
    "agency-roster": function (app) {
      var hero = (V1.org().spine || {}).agency;
      app.querySelectorAll("[data-agency-row]").forEach(function (tr) {
        var name = tr.getAttribute("data-agency-row");
        if (name === hero) tr.classList.add("ldemo-hero-row");
        tr.addEventListener("click", function (e) {
          if (e.target.closest && e.target.closest("[data-copy-email]")) return;
          e.stopPropagation(); e.preventDefault();
          if (name === hero) V1.linear.next();
          else toast(name + " isn’t part of this walkthrough");
        }, true);
      });
    },
    // Step 3 · the agency record's rate card: a demo-layer Compliance
    // column on the contract rate table (right after Markup so it's
    // visible without a horizontal scroll), In range on every row —
    // the beat's whole point.
    "rate-cards": function (app) {
      var item = app.querySelector('[data-acc="pricing"]');
      if (!item) return;
      var head = item.querySelector(".proto-table thead tr");
      if (head && !head.querySelector("[data-ldemo-compliance]")) {
        var markupTh = head.children[1];
        if (markupTh) markupTh.insertAdjacentHTML("afterend", '<th data-ldemo-compliance>Compliance</th>');
        item.querySelectorAll(".proto-table tbody tr").forEach(function (tr) {
          var markupTd = tr.children[1];
          if (markupTd) markupTd.insertAdjacentHTML("afterend", '<td><span class="inv-status inv-status--paid">In range</span></td>');
        });
      }
    },
    // Step 4 · manager home: the CTA advances into the booking beat.
    "manager-home": function (app) {
      intercept(app, '[data-mact="new-booking"]', function () { V1.linear.next(); });
    },
    // Step 5 · booking: on the Checkout view, Confirm captures the booking
    // EXACTLY as entered (record + raw form) so every later beat — req live,
    // agency portal, worker phone, wrap-up calendar — carries its details,
    // then advances to the req-live beat instead of landing on My Staffing.
    "booking": function (app) {
      if (state.view === "m-checkout") {
        intercept(app, '[data-bnc="confirm"]', function () {
          var chk = V1.pages.bookNowCheckout;
          var snap = chk && chk.snapshot ? chk.snapshot() : null;
          if (snap && V1.linearDemo && V1.linearDemo.capture) V1.linearDemo.capture(snap);
          if (snap && V1.bookings) {
            // One demo record, replaced on every Confirm — never accumulates;
            // it marks the booked days on the manager calendar (step 11).
            V1.bookings.remove("LDEMO");
            var rec = JSON.parse(JSON.stringify(snap));
            delete rec.form;
            rec.id = "LDEMO";
            V1.bookings.add(rec);
          }
          V1.linear.next();
        });
      }
    },
    // Step 11 · wrap-up: an Approve Hours affordance beside the CTA
    // opens the pending timesheets; the CTA itself closes the loop.
    "wrap-up": function (app) {
      var cta = app.querySelector('.mgr-head [data-mact="new-booking"]');
      if (cta) {
        cta.insertAdjacentHTML("beforebegin",
          '<button class="proto-btn proto-btn--secondary mgr-cta ldemo-approve" data-ldemo-approve type="button">Approve Hours</button>');
        app.querySelector("[data-ldemo-approve]").addEventListener("click", function () {
          state.view = "m-timesheets";
          render();
          window.scrollTo(0, 0);
        });
        intercept(app, '.mgr-head [data-mact="new-booking"]', function () {
          toast("That’s the full loop — use Back to revisit a step");
        });
      }
    },
  };

  // ============================================================
  //  Render — shell + the active step's page, then wire.
  // ============================================================
  function pageFor(s) {
    var key = (s.views && s.views[state.view]) || s.page;
    return key && V1.pages[key];
  }
  function render() {
    var app = V1.app = document.getElementById("app");
    var staleTip = document.querySelector(".nav-tip.show");
    if (staleTip) staleTip.classList.remove("show");
    var s = step();
    V1.USER = personaFor(s) || ADMIN_USER;
    var page = pageFor(s);
    // Stage beats (worker phone, the agency's invitation email): no chrome
    // at all — no top nav, no sidebar; the content well is a full-screen stage.
    if (s.stage) {
      app.innerHTML =
        '<div class="proto-body ldemo-body--stage">' +
          '<main class="proto-main proto-main--stage">' +
            (page ? page.render() : stubPage(s, state.step + 1)) +
          '</main>' +
        '</div>';
      V1.fillIcons(app);
      wire(app, page);
      return;
    }
    var bp = V1.bp();
    var bodyCls = "proto-body";
    if (bp === "mobile") {
      bodyCls += " is-mobile" + (state.mobileNavOpen ? " nav-open" : "");
    } else {
      if (bp === "tablet") bodyCls += " is-tablet";
      if (state.collapsed) bodyCls += " is-collapsed";
    }
    app.innerHTML =
      orgOnlyTopbar(s) +
      '<div class="' + bodyCls + '">' +
        sidebarFor(s) +
        '<div class="proto-scrim" data-act="close-mobile-nav" aria-hidden="true"></div>' +
        '<main class="proto-main"><div class="proto-main-inner' + (s.full && page ? " proto-main-inner--full" : "") + '">' +
          (page ? page.render() : stubPage(s, state.step + 1)) +
        '</div>' + demoFooter() + '</main>' +
      '</div>';
    V1.fillIcons(app);
    wire(app, page);
    if (V1.enhanceTables) V1.enhanceTables(app);
    if (V1.filters) V1.filters.enhance(app);
  }
  V1.render = render;

  // ============================================================
  //  Event wiring (delegated per render)
  // ============================================================
  function wire(app, page) {
    // Mobile: tapping any nav item (inert, detour or scripted) still
    // dismisses the drawer.
    var sb = app.querySelector(".proto-sidebar");
    if (sb) sb.addEventListener("click", function (e) {
      if (V1.bp() !== "mobile") return;
      if (e.target.closest("[data-stub],[data-mnav],[data-ldemo-act]")) state.mobileNavOpen = false;
    }, true);

    // Unlinked pages (the sidebar) + the chrome's own inert items.
    app.querySelectorAll("[data-stub]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.preventDefault();
        toast(b.getAttribute("data-stub") + OFF);
      });
    });

    // Manager detours — the beat's whitelisted tabs render their
    // baseline pages without leaving the beat.
    var M_VIEW = { dashboard: "m-dashboard", myteam: "m-team", timesheets: "m-timesheets", accreditations: "m-accreditations" };
    app.querySelectorAll("[data-mnav]").forEach(function (b) {
      b.addEventListener("click", function () {
        var v = M_VIEW[b.getAttribute("data-mnav")];
        if (!v || v === state.view) return;
        state.view = v;
        render();
        window.scrollTo(0, 0);
      });
    });

    // Scripted affordances — the Book Now tab per the beat's contract,
    // plus any demo page's own advance button.
    app.querySelectorAll("[data-ldemo-act]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.preventDefault();
        var a = b.getAttribute("data-ldemo-act");
        if (a === "next") V1.linear.next();
        else if (a === "here") toast("You’re already on Book Now");
        else if (a === "done") toast("That’s the full loop — use Back to revisit a step");
      });
    });

    // Section headers still expand / collapse in place.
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

    // Org switching (account menu) — persist the org, park the step, then
    // reload so the whole dataset regenerates for that org + industry.
    app.querySelectorAll("[data-lorg]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-lorg");
        if (id === V1.activeOrgId) { closeAccountMenu(); return; }
        var o = V1.ORGS.filter(function (x) { return x.id === id; })[0] || {};
        closeAccountMenu();
        V1.saveOrg(id);
        saveStep(state.step);
        toast("Switching to " + (o.short || o.name || id) + "…");
        setTimeout(function () { location.reload(); }, 400);
      });
    });

    // Region switching (top-bar flag) — re-localizes currency, date
    // formats, cities and addresses for every org, then reloads.
    app.querySelectorAll("[data-country]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-country");
        if (id === V1.activeCountryId) { closeCountryMenu(); return; }
        var c = V1.COUNTRIES.filter(function (x) { return x.id === id; })[0] || {};
        closeCountryMenu();
        V1.saveCountry(id);
        saveStep(state.step);
        toast("Switching region to " + (c.label || id) + "…");
        setTimeout(function () { location.reload(); }, 400);
      });
    });

    // Chrome actions kept alive in the demo. Anything a reused page
    // routes through data-act that the demo doesn't handle answers with
    // the standard walkthrough toast instead of dead-ending.
    app.querySelectorAll("[data-act]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        var a = b.getAttribute("data-act");
        switch (a) {
          case "noop": e.preventDefault(); break;
          case "home": e.preventDefault(); break;       // brand mark: stay on the current step
          case "collapse": state.collapsed = !state.collapsed; render(); break;
          case "mobile-nav": e.preventDefault(); state.mobileNavOpen = !state.mobileNavOpen; render(); break;
          case "close-mobile-nav": state.mobileNavOpen = false; render(); break;
          case "linear-next": e.preventDefault(); V1.linear.next(); break;
          case "linear-back": e.preventDefault(); V1.linear.back(); break;
          case "bell": toast("No new notifications"); break;
          case "country-menu": e.stopPropagation(); toggleCountryMenu(); break;
          case "account": e.stopPropagation(); toggleAccountMenu(); break;
          case "org-toggle": e.stopPropagation(); break;   // roles removed — org rows switch directly
          case "user-guides": e.preventDefault(); toast("User Guides" + OFF); break;
          case "api-docs": e.preventDefault(); toast("API Docs" + OFF); break;
          case "signout": toast("Sign-out" + OFF); break;
          case "profile": toast("Profile" + OFF); break;
          // Reused-page routes the demo keeps meaningful:
          case "agency-list": e.preventDefault(); V1.linear.go(stepIndex("agency-roster")); break;
          case "bn-back": e.preventDefault(); state.view = "m-booknow"; render(); window.scrollTo(0, 0); break;
          case "copy-guid":
            try { navigator.clipboard.writeText(b.getAttribute("data-guid-value") || ""); } catch (er) {}
            toast("GUID copied"); break;
          default: e.preventDefault(); toast("That action" + OFF); break;
        }
      });
    });

    // The active step's own wiring, then the demo's beat-scoped layer.
    if (page && page.wire) page.wire(app);
    var beat = step();
    if (DEMO_WIRE[beat.id]) DEMO_WIRE[beat.id](app);
  }

  // ---------- Account / region menu open-close ----------
  function toggleAccountMenu() {
    var menu = document.getElementById("acct-menu");
    if (menu) menu.hidden = !menu.hidden;
  }
  function closeAccountMenu() {
    var menu = document.getElementById("acct-menu");
    if (menu) menu.hidden = true;
  }
  function toggleCountryMenu() {
    var menu = document.getElementById("country-menu");
    if (menu) menu.hidden = !menu.hidden;
  }
  function closeCountryMenu() {
    var menu = document.getElementById("country-menu");
    if (menu) menu.hidden = true;
  }
  document.addEventListener("click", function (e) {
    var menu = document.getElementById("acct-menu");
    if (!menu || menu.hidden) return;
    if (!e.target.closest || !e.target.closest(".proto-account")) closeAccountMenu();
  });
  document.addEventListener("click", function (e) {
    var menu = document.getElementById("country-menu");
    if (!menu || menu.hidden) return;
    if (!e.target.closest || !e.target.closest(".proto-locale")) closeCountryMenu();
  });

  // ============================================================
  //  Collapsed-rail hover tooltips (DS "nav-tip") — bound ONCE.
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
      tipIcon.innerHTML = iconEl.innerHTML;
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
  var resizeRaf = null;
  window.addEventListener("resize", function () {
    if (resizeRaf) return;
    resizeRaf = requestAnimationFrame(function () {
      resizeRaf = null;
      if (syncBreakpoint()) render();
    });
  });

  state.step = savedStep();
  enterStep(state.step);
  syncBreakpoint();
  render();
})(window.V1);
