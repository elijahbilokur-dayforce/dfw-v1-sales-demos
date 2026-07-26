// =====================================================================
//  Flex Work V1 · worker-panel.js — host for the Worker mobile preview
//  ---------------------------------------------------------------------
//  Vanilla-JS bridge between the V1 shell and the React-based worker
//  mobile app (pages/worker-mobile.jsx, ported 1:1 from the Flex Work
//  v2 prototype). The V1 app itself stays React-free; React + Babel are
//  loaded only to power this one emulated-device surface.
//
//  Behaviour: picking "Worker · Switch" in the top-bar account menu
//  calls V1WorkerPanel.open() — a black side panel (.wm-stage) slides
//  in from the right with the latest-iPhone frame + worker UI inside,
//  and the desktop app is pushed left (.proto-app.has-worker-panel)
//  rather than overlaid. Closing the panel restores the full width.
//
//  Mount point: #worker-panel-root (appended to <body>, outside #app so
//  the V1 render loop never touches it). It carries .wm-scope, which is
//  the scope for the Everest tokens in vendor/evr-worker-tokens.css —
//  the worker app is the Everest-styled mobile product surface, and
//  those tokens are visible ONLY inside this subtree.
// =====================================================================
(function () {
  "use strict";

  // ---------- Worker pool for the in-panel "Switch worker" picker ----
  // Mirrors the Workforce → Talent roster (pages/talent.js) so the
  // impersonation picker reads coherently with the desktop app. Jobs
  // use V1 position vocabulary. Priya Raman leads the list — she is
  // the roster's most active worker, so she's the default preview.
  if (!window.WORKERS) {
    window.WORKERS = [
      { id: "t-praman",    name: "Priya Raman",     pool: "Talent", jobs: ["Bartender", "Banquet Server"] },
      { id: "t-chunter",   name: "Curtis Hunter",   pool: "Talent", jobs: ["Warehouse Associate", "Forklift Operator"] },
      { id: "t-jmoore",    name: "Jessica Moore",   pool: "Talent", jobs: ["Server", "Food Runner"] },
      { id: "t-nwhitfield",name: "Naomi Whitfield", pool: "Talent", jobs: ["Produce Stocker"] },
      { id: "t-sdelgado",  name: "Sofia Delgado",   pool: "Talent", jobs: ["Cashier", "Server"] },
      { id: "t-iveras",    name: "Isamar Veras",    pool: "Talent", jobs: ["Prep Cook"] },
      { id: "t-emercado",  name: "Elias Mercado",   pool: "Talent", jobs: ["Dishwasher", "Food Runner"] },
      { id: "t-lcoconides",name: "Leah Coconides",  pool: "Talent", jobs: ["Host"] },
      { id: "t-jking",     name: "John King",       pool: "Talent", jobs: ["Warehouse Associate"] },
      { id: "t-cvirgil",   name: "Cynthia Virgil",  pool: "Talent", jobs: ["Server"] },
      { id: "t-vmarchena", name: "Valerie Marchena",pool: "Talent", jobs: ["Banquet Server"] },
      { id: "t-aayala",    name: "Alan Ayala",      pool: "Talent", jobs: ["Busser"] },
    ];
  }

  // Avatar palette for picker rows / dock chip (worker-mobile.jsx falls
  // back to a single peach swatch without it). Deterministic per id.
  if (!window.paletteFor) {
    var PALETTES = [
      { bg: "#d6e4ff", fg: "#1d3f8f" }, // blue
      { bg: "#f5b8a4", fg: "#5a1414" }, // peach
      { bg: "#c9ecd2", fg: "#1d5a32" }, // green
      { bg: "#f3d9a4", fg: "#6b4a06" }, // amber
      { bg: "#e3d4f5", fg: "#4a2a78" }, // violet
      { bg: "#cdeef2", fg: "#0f5560" }, // teal
    ];
    window.paletteFor = function (id) {
      var h = 0, s = String(id || "");
      for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
      return PALETTES[h % PALETTES.length];
    };
  }

  // ---------- Panel lifecycle ----------------------------------------
  var mountEl = null;
  var reactRoot = null;
  var isOpen = false;

  function appEl() { return document.getElementById("app"); }

  function ensureMount() {
    if (mountEl) return mountEl;
    mountEl = document.createElement("div");
    mountEl.id = "worker-panel-root";
    mountEl.className = "wm-scope";
    document.body.appendChild(mountEl);
    return mountEl;
  }

  function open() {
    if (isOpen) return;
    if (!window.React || !window.ReactDOM || !window.WorkerMobileApp) {
      // Babel transpiles worker-mobile.jsx asynchronously after load;
      // in practice it's ready long before any click can land here.
      if (window.V1 && V1.toast) V1.toast("Worker preview is still loading — try again in a second");
      return;
    }
    var host = ensureMount();
    if (!reactRoot) reactRoot = ReactDOM.createRoot(host);
    // One phone at a time — the Manager (Mobile) preview shares the edge.
    if (window.V1ManagerMobilePanel && window.V1ManagerMobilePanel.isOpen()) window.V1ManagerMobilePanel.close();
    reactRoot.render(React.createElement(window.WorkerMobileApp, { onExit: close }));
    var app = appEl();
    if (app) app.classList.add("has-worker-panel");
    isOpen = true;
  }

  function close() {
    if (!isOpen) return;
    if (reactRoot) { reactRoot.unmount(); reactRoot = null; }
    isOpen = false;
    // Keep the desktop pushed left if the other phone panel is open.
    var mmOpen = window.V1ManagerMobilePanel && window.V1ManagerMobilePanel.isOpen();
    var app = appEl();
    if (app && !mmOpen) app.classList.remove("has-worker-panel");
  }

  window.V1WorkerPanel = {
    open: open,
    close: close,
    toggle: function () { isOpen ? close() : open(); },
    isOpen: function () { return isOpen; },
  };
})();
