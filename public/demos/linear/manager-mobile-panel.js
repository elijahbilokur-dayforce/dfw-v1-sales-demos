// =====================================================================
//  Flex Work V1 · manager-mobile-panel.js — host for the Manager
//  (Mobile) preview
//  ---------------------------------------------------------------------
//  Vanilla-JS bridge between the V1 shell and the React-based manager
//  mobile app (pages/manager-mobile.jsx) — the same side-panel approach
//  as worker-panel.js: picking "Manager (Mobile) · Switch" in the
//  top-bar account menu calls V1ManagerMobilePanel.open(), the black
//  .wm-stage panel slides in from the right with the iPhone frame
//  inside, and the desktop app is pushed left (.proto-app.has-worker-
//  panel) rather than overlaid. Only one phone panel can be open at a
//  time — opening this one closes the Worker preview and vice versa.
//
//  Mount point: #manager-mobile-panel-root (appended to <body>, outside
//  #app so the V1 render loop never touches it). It carries .wm-scope
//  (the stage/dock chrome in styles-worker.css reads Everest tokens
//  scoped to that class) plus .mm-scope for the manager app's own
//  styles in styles-manager-mobile.css.
// =====================================================================
(function () {
  "use strict";

  var mountEl = null;
  var reactRoot = null;
  var isOpen = false;

  function appEl() { return document.getElementById("app"); }

  function ensureMount() {
    if (mountEl) return mountEl;
    mountEl = document.createElement("div");
    mountEl.id = "manager-mobile-panel-root";
    mountEl.className = "wm-scope mm-scope";
    document.body.appendChild(mountEl);
    return mountEl;
  }

  function open() {
    if (isOpen) return;
    if (!window.React || !window.ReactDOM || !window.ManagerMobileApp) {
      // Babel transpiles manager-mobile.jsx asynchronously after load;
      // in practice it's ready long before any click can land here.
      if (window.V1 && V1.toast) V1.toast("Manager mobile preview is still loading — try again in a second");
      return;
    }
    // One phone at a time — the Worker preview shares the same edge.
    if (window.V1WorkerPanel && window.V1WorkerPanel.isOpen()) window.V1WorkerPanel.close();
    var host = ensureMount();
    if (!reactRoot) reactRoot = ReactDOM.createRoot(host);
    reactRoot.render(React.createElement(window.ManagerMobileApp, { onExit: close }));
    var app = appEl();
    if (app) app.classList.add("has-worker-panel");
    isOpen = true;
  }

  function close() {
    if (!isOpen) return;
    if (reactRoot) { reactRoot.unmount(); reactRoot = null; }
    isOpen = false;
    // Keep the desktop pushed left if the other phone panel is open.
    var workerOpen = window.V1WorkerPanel && window.V1WorkerPanel.isOpen();
    var app = appEl();
    if (app && !workerOpen) app.classList.remove("has-worker-panel");
  }

  window.V1ManagerMobilePanel = {
    open: open,
    close: close,
    toggle: function () { isOpen ? close() : open(); },
    isOpen: function () { return isOpen; },
  };
})();
