// =====================================================================
//  FLEX WORK V1 · linear demo presenter island  (Everest)
//  ---------------------------------------------------------------------
//  The one React island in the linear demo: the step controls and the
//  presenter notes, built from the org's default Everest design system
//  (window.CeridianhcmComponents) and wrapped in EverestProvider.
//
//  UX mirrors the sales reference deck:
//    · A minimal dim control cluster pinned to the page's bottom-right
//      corner, ALWAYS present — chevron Back / Next plus a Notes pill —
//      that reveals to full strength on hover or keyboard focus.
//    · Notes open as an Everest SidePanel anchored right (full-screen on
//      mobile, per the DS), with the beat's act, timing, Say and
//      On screen content, step progress and Back / Next in the footer.
//    · Arrow keys move between steps; S toggles the notes; Esc closes.
//
//  It reads and drives the demo through V1.linear (index / steps / go /
//  subscribe) so the vanilla V1 shell stays the router. Mounted into
//  #linear-presenter, OUTSIDE #app, so V1 re-renders never touch it.
// =====================================================================
(function () {
  "use strict";
  // Resolved at render time (the bundle may still be loading at parse time).
  function ds() { return window.CeridianhcmComponents || {}; }

  var OPEN_KEY = "flexwork-linear-notes";
  function savedOpen() {
    try { return sessionStorage.getItem(OPEN_KEY) !== "0"; } catch (e) { return true; }
  }
  function saveOpen(v) {
    try { sessionStorage.setItem(OPEN_KEY, v ? "1" : "0"); } catch (e) {}
  }

  function useMobile() {
    var mq = "(max-width: 768px)";
    var [m, setM] = React.useState(function () { return window.matchMedia(mq).matches; });
    React.useEffect(function () {
      var mm = window.matchMedia(mq);
      var on = function () { setM(mm.matches); };
      mm.addEventListener("change", on);
      return function () { mm.removeEventListener("change", on); };
    }, []);
    return m;
  }

  function Presenter() {
    var DS = ds();
    var EverestProvider = DS.EverestProvider, SidePanel = DS.SidePanel,
        SidePanelHeader = DS.SidePanelHeader, SidePanelBody = DS.SidePanelBody,
        SidePanelFooter = DS.SidePanelFooter, Button = DS.Button,
        IconButton = DS.IconButton, Tag = DS.Tag, Progress = DS.Progress;
    var L = window.V1.linear;
    var script = window.V1.LINEAR_SCRIPT;
    var steps = L.steps;
    var [i, setI] = React.useState(L.index());
    var [open, setOpen] = React.useState(savedOpen());
    var mobile = useMobile();

    React.useEffect(function () { return L.subscribe(setI); }, []);
    React.useEffect(function () { saveOpen(open); }, [open]);

    var go = React.useCallback(function (n) { L.go(n); }, []);
    var close = React.useCallback(function () { setOpen(false); }, []);

    // Keyboard: ← → move, S toggles the notes. Ignored while typing.
    React.useEffect(function () {
      function onKey(e) {
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        var t = e.target;
        if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
        if (e.key === "ArrowRight") { e.preventDefault(); go(L.index() + 1); }
        else if (e.key === "ArrowLeft") { e.preventDefault(); go(L.index() - 1); }
        else if (e.key === "s" || e.key === "S") { setOpen(function (v) { return !v; }); }
      }
      window.addEventListener("keydown", onKey);
      return function () { window.removeEventListener("keydown", onKey); };
    }, [go]);

    // Docked mode: while the notes are open on desktop, push the app
    // content aside by the panel's real width (measured, set as a CSS var)
    // so the panel sits ALONGSIDE the page, never over it.
    React.useEffect(function () {
      var body = document.body;
      function apply() {
        var el = document.getElementById("ldemo-notes-panel");
        if (open && !mobile && el) {
          document.documentElement.style.setProperty("--ldemo-panel-w", el.getBoundingClientRect().width + "px");
          body.classList.add("ldemo-notes-open");
        } else {
          body.classList.remove("ldemo-notes-open");
        }
      }
      var raf = requestAnimationFrame(function () { requestAnimationFrame(apply); });
      window.addEventListener("resize", apply);
      return function () {
        cancelAnimationFrame(raf);
        window.removeEventListener("resize", apply);
        body.classList.remove("ldemo-notes-open");
      };
    }, [open, mobile]);

    var beat = steps[i] || steps[0];
    var last = steps.length - 1;
    var size = mobile ? "large" : "medium";

    return (
      <EverestProvider id="ldemo-everest">
        <div className="ldemo-dock">
          <div className="ldemo-dock-pill">
            <IconButton id="ldemo-restart" iconName="refresh" ariaLabel="Restart demo" variant="tertiary" inverse size={size} disabled={i === 0} onClick={function () { go(0); }} />
          </div>
          <div className="ldemo-dock-pill">
            <IconButton id="ldemo-prev" iconName="chevronLeft" ariaLabel="Previous step" variant="tertiary" inverse size={size} disabled={i === 0} onClick={function () { go(i - 1); }} />
            <IconButton id="ldemo-next" iconName="chevronRight" ariaLabel="Next step" variant="tertiary" inverse size={size} disabled={i === last} onClick={function () { go(i + 1); }} />
          </div>
          <div className="ldemo-dock-pill ldemo-dock-pill--notes">
            <Button id="ldemo-notes-toggle" label="Notes" startIcon="notes" variant="tertiary" inverse size={size} ariaExpanded={open} ariaControls="ldemo-notes-panel" onClick={function () { setOpen(function (v) { return !v; }); }} />
          </div>
        </div>
        <SidePanel id="ldemo-notes-panel" open={open} onClose={close} anchor="right" size="sm" variant="square" lightBoxVariant="clear" disableFocusTrap={true} ariaLabel="Presenter notes">
          <SidePanelHeader id="ldemo-notes-header" closeButtonAriaLabel="Close presenter notes" onCloseButtonClick={close}><span className="evrHeading4">{script.title}</span></SidePanelHeader>
          <SidePanelBody id="ldemo-notes-body">
            <div className="ldemo-notes">
              <div className="ldemo-notes-tags">
                <Tag id="ldemo-act" label={beat.act} status="info" variant="lowEmp" />
                <Tag id="ldemo-persona" label={beat.persona} status="info" variant="lowEmp" />
                <Tag id="ldemo-time" label={beat.time} status="default" variant="lowEmp" />
              </div>
              <h3 className="evrHeading4">{beat.title}</h3>
              <div>
                <p className="evrUtilityText1 ldemo-notes-label">Say</p>
                <p className="evrBodyText2 ldemo-notes-action">{beat.say}</p>
              </div>
              <div>
                <p className="evrUtilityText1 ldemo-notes-label">On screen</p>
                <p className="evrBodyText2 ldemo-notes-action">{beat.action}</p>
              </div>
            </div>
          </SidePanelBody>
          <SidePanelFooter id="ldemo-notes-footer">
            <div className="ldemo-notes-foot">
              <p className="evrUtilityText2 ldemo-notes-step">{"Step " + (i + 1) + " of " + steps.length}</p>
              <Progress
                id="ldemo-progress"
                value={Math.round(((i + 1) / steps.length) * 100)}
                formatValue={function (max, value, pct) { return pct + "%"; }}
                ariaLabel={"Demo progress: step " + (i + 1) + " of " + steps.length}
              />
              {beat.page ? null : <p className="evrCaptionText ldemo-notes-meta">This page is still being built</p>}
              <div className="ldemo-notes-btns">
                <Button id="ldemo-back" label="Back" variant="secondaryNeutral" startIcon="chevronLeft" size="large" disabled={i === 0} onClick={function () { go(i - 1); }} />
                <Button id="ldemo-forward" label="Next" variant="primary" endIcon="chevronRight" size="large" disabled={i === last} onClick={function () { go(i + 1); }} />
              </div>
            </div>
          </SidePanelFooter>
        </SidePanel>
      </EverestProvider>
    );
  }

  var root = null;
  function mount() {
    var el = document.getElementById("linear-presenter");
    if (!el) { el = document.createElement("div"); el.id = "linear-presenter"; document.body.appendChild(el); }
    if (!root) root = ReactDOM.createRoot(el);
    root.render(<Presenter />);
  }
  window.V1LinearPresenter = { mount: mount };

  // Self-boot: Babel transpiles this file after the vanilla shell has
  // booted, so wait for V1.linear and the Everest bundle to be present.
  (function boot(tries) {
    if (window.V1 && window.V1.linear && window.V1.LINEAR_SCRIPT && ds().SidePanel) return mount();
    if ((tries || 0) > 60) return;
    setTimeout(function () { boot((tries || 0) + 1); }, 50);
  })(0);
})();
