// =====================================================================
//  FLEX WORK V1 · core  (IA version: V1)
//  ---------------------------------------------------------------------
//  The shared V1 namespace. Loaded FIRST (before chrome / pages / app).
//  Defines window.V1 with the icon inliner, toast, formatting helpers,
//  common UI fragments (crumb / field / stat), the V1 navigation models
//  and the page registry that app.js routes against.
//
//  Mirrors the v2 app's split (icons.jsx + shared utilities load before
//  the page modules and app.jsx), but in vanilla JS — no React, no Babel.
//  Everything is namespaced under window.V1 so the modules can share it
//  without globals leaking. Scoped under .proto-app in CSS.
// =====================================================================
window.V1 = window.V1 || {};
(function (V1) {
  "use strict";

  // ============================================================
  //  Icon set — FontAwesome Free 5.15.4 (Solid), the V1 product icon
  //  language. Each semantic name maps to a FA glyph codepoint; we
  //  render the literal character inside an <i class="proto-fa"> set
  //  to the FA Solid webfont. Literal glyph text (not the FA `--fa`
  //  custom-property trick) renders reliably everywhere, including
  //  html-to-image captures. Codepoints from FA Free 5.15.4.
  // ============================================================
  V1.FA = {
    Check: "", Bell: "", X: "",
    ChevronDown: "", ChevronUp: "", ChevronLeft: "", ChevronRight: "",
    AnglesLeft: "", AnglesRight: "",
    PersonRunning: "", ListCheck: "", UserTie: "", Certificate: "",
    UserSlash: "", UserTimes: "",
    Comment: "", CircleQuestion: "", GaugeHigh: "", FileInvoiceDollar: "",
    ArrowLeft: "", ArrowRight: "", Search: "",
    // leads list
    Sort: "", SortUp: "", SortDown: "", ExternalLink: "",
    CirclePlus: "",
    // primary nav  (Dashboards uses the filled poll glyph)
    BarChart: "", PersonLines: "", Briefcase: "", Employees: "",
    ClipboardCircleCheck: "", StreetView: "", Calendar: "", Settings: "",
    // settings sub-nav
    ShieldPerson: "", Person: "", Cancel: "", Pay: "",
    Globe: "", Grid: "", Row: "", ClipboardPerson: "",
    OrgChartVert: "", MoneyBag: "", Adjustment: "", Bolt: "",
    CreditCard: "", Users: "", Building: "", Phone: "",
    Bag: "", Notes: "", Broadcast: "",
    // agency detail + pricing
    Edit: "", Copy: "", Save: "", Export: "", Information: "",
    Inbox: "", Menu: "", EnvelopeOpenText: "",
    FileDownload: "", Excel: "", FileUpload: "",
    Location: "", Tag: "", License: "", Wallet: "",
    Calculate: "", Scale: "",
    // dashboard (insights)  — ChartBar (fa-chart-bar) is used for the
    // Insights panel header only; the sidebar Dashboards item uses poll.
    ChartBar: "",
    Ellipsis: "", CloudArrowDown: "", CalendarDays: "",
    FolderOpen: "",
    // jobs (past / active / future / calendar / attention)
    TriangleWarning: "", CirclePause: "", Plus: "", Minus: "", UserSolid: "",
    // past job record detail
    Retweet: "", CheckCircle: "", CaretRight: "", Wrench: "",
    // home (admin landing) section glyphs
    Toolbox: "", ChartPie: "", CalendarTimes: "",
    // account menu
    CircleUser: "", SignOut: "",
    // company detail (client record) section glyphs
    Clipboard: "", Utensils: "", PenNib: "",
    Award: "", Comments: "", ListAlt: "",
    FileSignature: "", EditPencil: "",
    // division / unit / sub-unit record detail
    Star: "", HandHoldingDollar: "", Coins: "", UserGroup: "",
    // talent record detail
    IdCard: "", Clock: "", Scroll: "",
    // applicant record detail
    AlignLeft: "", UserCheck: "", ClipboardList: "",
    UserFriends: "", History: "",
    CircleCheck: "",
    // manager dashboard (activity feed + payment nav)
    ClipboardCheck: "", MoneyCheck: "",
    // book now (manager booking flow)
    Paperclip: "", CircleX: "", PiggyBank: "",
    // select staff modal (checkout)
    Bars: "", ExclamationCircle: "",
  };
  // Replace every [data-icon] span with its FA glyph. Synchronous — no
  // fetch — so icons appear on first paint and survive captures.
  V1.fillIcons = function (root) {
    var nodes = (root || document).querySelectorAll(".proto-ico[data-icon]:not([data-filled])");
    nodes.forEach(function (el) {
      var name = el.getAttribute("data-icon");
      el.setAttribute("data-filled", "1");
      el.innerHTML = '<i class="proto-fa">' + (V1.FA[name] || "") + "</i>";
    });
  };
  V1.ico = function (name, cls) {
    return '<span class="proto-ico ' + (cls || "") + '" data-icon="' + name + '" aria-hidden="true"></span>';
  };

  // ============================================================
  //  Toast
  // ============================================================
  V1.toast = function (msg) {
    var wrap = document.getElementById("toasts");
    if (!wrap) return;
    var t = document.createElement("div");
    t.className = "proto-toast";
    t.textContent = msg;
    wrap.appendChild(t);
    setTimeout(function () { t.style.opacity = "0"; t.style.transition = "opacity 200ms"; }, 2400);
    setTimeout(function () { t.remove(); }, 2700);
  };

  // ============================================================
  //  Formatting / escaping
  // ============================================================
  V1.escapeHtml = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  V1.fmtSize = function (b) {
    if (b < 1024) return b + " B";
    if (b < 1048576) return (b / 1024).toFixed(1) + " KB";
    return (b / 1048576).toFixed(1) + " MB";
  };
  // GBP — the V1 rate cards are UK logistics (HGV, Warrington…).
  V1.gbp = function (n) { return "£" + n.toFixed(2); };

  // ============================================================
  //  Shared UI fragments
  // ============================================================
  // Agency monogram (double tick in a ring) — inline SVG.
  V1.WW_LOGO = '<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">'
    + '<circle cx="32" cy="32" r="29" stroke="#161F5A" stroke-width="4"/>'
    + '<path d="M16 26 L26 44 L34 30 M30 30 L38 44 L48 26" stroke="#161F5A" stroke-width="4.5" '
    + 'stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>';

  var HOME_SVG = '<span class="proto-ico" aria-hidden="true" style="color:var(--grayscale-1)">'
    + '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">'
    + '<path d="M4 10.5 L12 4 L20 10.5 V20 H14 V14 H10 V20 H4 Z" fill="currentColor"/></svg></span>';

  V1.crumb = function (parts) {
    var html = '<div class="proto-crumbs">' + HOME_SVG;
    parts.forEach(function (p, i) {
      html += '<span class="proto-crumb-sep proto-ico" data-icon="ChevronRight"></span>';
      var cls = "proto-crumb" + (i === parts.length - 1 ? " is-current" : "");
      html += '<button class="' + cls + '"' + (p.act ? ' data-act="' + p.act + '"' : "") + '>' + p.label + '</button>';
    });
    return html + '</div>';
  };

  V1.field = function (k, v) {
    return '<div class="proto-field"><div class="k">' + k + '</div><div class="vv">' + v + '</div></div>';
  };
  V1.stat = function (v, l) {
    return '<div class="proto-stat"><span class="v">' + v + '</span><span class="l">' + l + '</span></div>';
  };

  // ============================================================
  //  Navigation models (V1 IA)
  // ============================================================
  // Primary nav — the Flex Work V1 "Sidebar · Admin" IA, 1:1 with the
  // design-system Sidebar.html. Items with a `subs` array are expandable
  // sections; each sub-item carries a `nav` flag when it routes to a live
  // page (the rest are inert chrome that answer with a toast).
  V1.MAIN_NAV = [
    { id: "dashboards", label: "Dashboards", icon: "BarChart" },
    { id: "leads",      label: "Leads",      icon: "PersonLines" },
    { id: "clients",    label: "Clients",    icon: "Briefcase", subs: [
      { id: "companies", label: "Companies" }, { id: "divisions", label: "Divisions" },
      { id: "units", label: "Units" }, { id: "subunits", label: "Sub-Units" },
    ]},
    { id: "workforce",  label: "Workforce",  icon: "Employees", subs: [
      { id: "applicants", label: "Applicants", nav: true }, { id: "talent", label: "Talent", nav: true },
      { id: "denied", label: "Denied", nav: true }, { id: "terminated", label: "Terminated", nav: true },
    ]},
    { id: "jobs",       label: "Jobs",       icon: "ClipboardCircleCheck", subs: [
      { id: "past", label: "Past" }, { id: "active", label: "Active" }, { id: "future", label: "Future" },
      { id: "calendar", label: "Calendar" }, { id: "attention", label: "Attention Required" },
    ]},
    { id: "agencies",   label: "Agencies",   icon: "StreetView", subs: [
      { id: "invite", label: "Invite", nav: true },   // → live invite list
      { id: "active", label: "Active", nav: true },   // → live agencies list
      { id: "deactivated", label: "Deactivated", nav: true }, // → deactivated contracts list
      { id: "invoices", label: "Invoices", nav: true },   // → live invoices list
    ]},
    { id: "timesheets", label: "Timesheets", icon: "Calendar" },
    { id: "settings",   label: "Settings",   icon: "Settings" },
  ];

  // Effective primary nav for the current flag state. The "Updated Naming"
  // feature flag (Settings → Feature Flags) reshapes the V1 IA WITHOUT
  // mutating the canonical MAIN_NAV: it drops Leads, renames Clients →
  // Organization and Talent → Agency Workers, trims Workforce to Agency
  // Workers only, and lifts Invoices out of Agencies into its own top-level
  // tab after Timesheets. Off → the canonical model, unchanged.
  V1.mainNav = function () {
    var un = V1.flagOn("updatedNaming");
    // Both "Updated Naming" and "Contractors" lift Invoices out of the
    // Agencies group into its own top-level tab after Timesheets; the
    // renames + list removals below are "Updated Naming" only.
    var liftInvoices = un || V1.flagOn("contractors");
    if (!liftInvoices) return V1.MAIN_NAV;
    var out = [];
    V1.MAIN_NAV.forEach(function (n) {
      if (un && n.id === "leads") return;                                        // remove Leads
      if (un && n.id === "clients") { out.push(Object.assign({}, n, { label: "Organization" })); return; }
      if (un && n.id === "workforce") {                                          // Agency Workers only
        out.push(Object.assign({}, n, { subs: [{ id: "talent", label: "Agency Workers", nav: true }] }));
        return;
      }
      if (liftInvoices && n.id === "agencies") {                                 // Invoices leaves Agencies
        out.push(Object.assign({}, n, { subs: n.subs.filter(function (s) { return s.id !== "invoices"; }) }));
        return;
      }
      out.push(n);
      if (liftInvoices && n.id === "timesheets") out.push({ id: "invoices", label: "Invoices", icon: "FileInvoiceDollar" });
    });
    return out;
  };

  // The Settings sub-nav is the one surface in the app that renders the
  // Everest icon set (masked SVGs from vendor/everest-icons/). Each item
  // carries an `evr` field naming its Everest glyph; chrome.settingsSidebar
  // renders it as a recolorable mask so it follows the nav's default/active
  // color. Structure mirrors the approved Settings IA spec.
  V1.SETTINGS_NAV = [
    { group: "Policies", items: [
      { id: "accreditations", label: "Accreditations",      evr: "License" },
      { id: "attire",         label: "Attire",              evr: "Profile" },
      { id: "cancellation",   label: "Cancellation Policy", evr: "NotActive" },
      { id: "holidaypricing", label: "Holiday Pricing",     evr: "Pay" },
    ]},
    { group: "Configuration", items: [
      { id: "markets",     label: "Markets",           evr: "Globe" },
      { id: "sectors",     label: "Sectors",           evr: "Grid" },
      { id: "districts",   label: "Districts",         evr: "List" },
      { id: "positions",   label: "Positions",         evr: "ClipboardPerson" },
      { id: "organization",label: "Organization",      evr: "Shapes" },
      { id: "payroll",     label: "Payroll",           evr: "Currency" },
      { id: "partners",    label: "Partners",          evr: "Approval" },
      { id: "algorithm",   label: "Algorithm",         evr: "Calculate" },
      { id: "automation",  label: "Automation Config", evr: "Sparkle" },
    ]},
    { group: "Users", items: [
      { id: "users",      label: "Users",      evr: "PersonLines" },
      { id: "demousers",  label: "Demo Users", evr: "Beaker" },
    ]},
    { group: "Other", items: [
      { id: "featureflags",    label: "Feature Flags",                   evr: "Flag", isNew: true },
      { id: "enterpriseorgs",  label: "Enterprise Organizations",        evr: "Bolt" },
      { id: "clientfeedback",  label: "Client Feedback Options",         evr: "ChatBubble" },
      { id: "dfappoptions",    label: "Dayforce Flex Work App Options",  evr: "DeviceiPhone" },
      { id: "idealappoptions", label: "Ideal Flex Work App Options",     evr: "DeviceiPhone" },
      { id: "promocodes",      label: "Promo Codes",     evr: "Tag" },
      { id: "guides",          label: "Guides",          evr: "Learning" },
      { id: "referrals",       label: "Referrals",       evr: "Megaphone" },
      { id: "termsandprivacy", label: "Terms And Privacy", evr: "Notes" },
    ]},
  ];

  // Manager primary nav — the role's own sidebar IA (same DS nav
  // vocabulary and behavior as the Admin sidebar, manager-specific tabs).
  // Dashboard and Book Now route in this build; the rest are inert chrome.
  V1.MANAGER_NAV = [
    { id: "dashboard",      label: "Dashboard",      icon: "BarChart", nav: true },
    { id: "booknow",        label: "Book Now",       icon: "PersonRunning", nav: true },
    { id: "mystaffing",     label: "My Staffing",    icon: "Clipboard", nav: true },
    { id: "myteam",         label: "My Team",        icon: "Employees", nav: true },
    { id: "timesheets",     label: "Timesheets",     icon: "ListCheck", nav: true },
    { id: "managers",       label: "Managers",       icon: "UserTie", nav: true },
    { id: "accreditations", label: "Accreditations", icon: "Award", nav: true },
    { id: "payment",        label: "Payment",        icon: "CreditCard", nav: true },
    { id: "feedback",       label: "Feedback",       icon: "Comment", nav: true },
    { id: "refer",          label: "Refer a Friend", icon: "Broadcast", nav: true },
    { id: "help",           label: "Help Center",    icon: "CircleQuestion", href: "https://help.jitjatjo.com/en/" },
  ];

  // Agency Member primary nav — the role's own sidebar IA (same DS nav
  // vocabulary and behavior as the Admin sidebar). Expandable sections
  // mirror the agency portal IA; Dashboard → Clients, Workforce →
  // Active / Suspended / Terminated and Jobs → Past / Active / Future
  // route in this build (`nav` / `wf` / `job` flags), every other item
  // is inert chrome (toast).
  V1.AGENCY_MEMBER_NAV = [
    { id: "am-dashboard", label: "Dashboard", icon: "BarChart", subs: [
      { id: "clients", label: "Clients", nav: true },
    ]},
    { id: "am-workforce", label: "Workforce", icon: "Employees", subs: [
      { id: "active", label: "Active", wf: true }, { id: "suspended", label: "Suspended", wf: true },
      { id: "terminated", label: "Terminated", wf: true },
    ]},
    { id: "am-jobs", label: "Jobs", icon: "ClipboardCircleCheck", subs: [
      { id: "past", label: "Past", job: true }, { id: "active", label: "Active", job: true },
      { id: "future", label: "Future", job: true }, { id: "exports", label: "Exports", exp: true },
    ]},
    { id: "am-invoices", label: "Invoices", icon: "FileInvoiceDollar" },
    { id: "am-settings", label: "Settings", icon: "Settings", subs: [
      { id: "coverage", label: "Coverage & Contracts", set: true }, { id: "positions", label: "Positions", set: true },
      { id: "devtools", label: "Dev Tools", set: true }, { id: "users", label: "Users", set: true },
      { id: "sectors", label: "Sectors", set: true }, { id: "accreditations", label: "Accreditations", set: true },
    ]},
  ];

  // Agencies sub-nav (shown when the Agencies item is expanded). Only
  // "active" is wired in this build; the rest are inert.
  V1.AGENCY_SUBNAV = [
    { id: "invite",      label: "Invite" },
    { id: "active",      label: "Active" },
    { id: "deactivated", label: "Deactivated" },
    { id: "invoices",    label: "Invoices" },
  ];

  // ============================================================
  //  Roles — the "viewing as" set. Begin with Admin only; add more
  //  here and the top-bar account menu grows automatically.
  // ============================================================
  V1.ROLES = [
    { id: "admin", label: "Admin" },
    { id: "manager", label: "Manager" },
    // Manager (Mobile) — side-panel iPhone preview (like Worker below),
    // not a full shell switch. v1.20.
    { id: "manager-mobile", label: "Manager (Mobile)" },
    { id: "worker", label: "Worker" },
    { id: "agency-member", label: "Agency Member" },
  ];
  // The signed-in user (display only for now).
  V1.USER = { name: "Elijah", fullName: "Elijah Bilokur", email: "elijah.bilokur@dayforce.com", initials: "EB" };

  // Persisted "viewing as" role — switching Admin ⇄ Manager in the
  // account menu saves the choice and reloads the page, so the whole
  // shell (sidebar, routes, landing page) boots into the new role.
  V1.ROLE_KEY = "flexwork-v1-role";
  V1.savedRole = function () {
    try { return localStorage.getItem(V1.ROLE_KEY); } catch (e) { return null; }
  };
  V1.saveRole = function (id) {
    try { localStorage.setItem(V1.ROLE_KEY, id); } catch (e) {}
  };

  // ============================================================
  //  Feature flags (Settings → Other → Feature Flags)
  //  ---------------------------------------------------------------------
  //  Opt-in capabilities that change functionality ONLY when turned on.
  //  When a flag is enabled it threads different data + UI through the
  //  whole experience (the booking flow, talent records, unit records).
  //  Off by default; the choice persists in localStorage (like the role)
  //  and is read SYNCHRONOUSLY by the pages that gate behaviour on it, so
  //  a flag takes effect on the very next render — no reload required.
  // ============================================================
  V1.FEATURE_FLAGS = [
    {
      id: "contractors",
      label: "Contractors",
      icon: "UserTie",
      area: "Invoices · Talent",
      summary: "Manage workers engaged directly as independent contractors.",
      effect: "Promotes Invoices to its own top-level section, adds a Contractors tab of worked shifts that can be consolidated into a single invoice (one work record per contractor), and flags contractor workers in Talent with their consolidated invoices on their record.",
    },
    {
      id: "updatedNaming",
      label: "Updated Naming",
      icon: "Tag",
      area: "Navigation · Sidebar",
      summary: "Apply the updated navigation labels and structure to the primary sidebar.",
      effect: "Renames Clients to Organization and Talent to Agency Workers, removes the Leads tab and the Applicants, Denied and Terminated workforce lists, and lifts Invoices out of Agencies into its own tab after Timesheets.",
    },
    {
      id: "longTermAssignments",
      label: "Long-Term Assignments",
      icon: "CalendarDays",
      area: "Manager · Book Now",
      summary: "Staff a continuous date range instead of picking individual days.",
      effect: "Replaces the multi-select calendar in the booking flow with Start Date and End Date dropdowns, so a coordinator can book a long-term assignment in one step.",
    },
    {
      id: "workerCompliance",
      label: "Compliance Checklist for Worker",
      icon: "ClipboardCheck",
      area: "Workforce · Talent",
      summary: "Show the onboarding and compliance checklists assigned to each worker.",
      effect: "Adds a Checklists section to the worker record listing each assigned checklist by legal entity, position, unit and status, and drilling into the checklist’s tasks and responses.",
    },
    {
      id: "budgetingCompliance",
      label: "Budgeting & Compliance",
      icon: "Coins",
      area: "Clients · Units",
      summary: "Attribute bookings to a budget owner at the unit level.",
      effect: "Adds a Cost Center field to unit and sub-unit records so spend can be tracked against a cost center.",
    },
  ];
  V1.FLAGS_KEY = "flexwork-v1-flags";
  V1.flags = (function () {
    try { return JSON.parse(localStorage.getItem(V1.FLAGS_KEY)) || {}; }
    catch (e) { return {}; }
  })();
  V1.flagOn = function (id) { return !!(V1.flags && V1.flags[id]); };
  V1.setFlag = function (id, on) {
    V1.flags[id] = !!on;
    try { localStorage.setItem(V1.FLAGS_KEY, JSON.stringify(V1.flags)); } catch (e) {}
  };
  V1.flagMeta = function (id) {
    for (var i = 0; i < V1.FEATURE_FLAGS.length; i++) {
      if (V1.FEATURE_FLAGS[i].id === id) return V1.FEATURE_FLAGS[i];
    }
    return null;
  };

  // Organizations the user can act within (account menu · Available Orgs)
  // are built in data/store.js from the industry profiles (V1.INDUSTRIES),
  // which loads right after this file. V1.ORGS is assigned there.

  // ============================================================
  //  Page registry — each page module registers itself here as
  //  { render: () => htmlString, wire: (root) => void }. app.js
  //  routes against it. Mirrors v2's window.* page components.
  // ============================================================
  V1.pages = {};
})(window.V1);
