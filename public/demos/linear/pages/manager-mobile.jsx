// =====================================================================
//  FLEX WORK V1 · pages/manager-mobile.jsx  (v1.20)
//  ---------------------------------------------------------------------
//  Manager (Mobile) — the manager app's Dashboard, emulated inside the
//  same iPhone side panel the Worker preview uses. Ported 1:1 from the
//  mobile design: wordmark header (menu · dayforce Flex Work · chat),
//  Dashboard/Calendar tabs, greeting, the "Create a new booking" pill,
//  and the Recent Activity feed. All data reads from the ACTIVE org so
//  the feed lines up with the desktop app: the booking spine's address,
//  unit and city, and workers from the same talent roster.
//
//  Chrome that isn't part of this prototype (menu, chat, Calendar tab,
//  the booking CTA) answers with a small in-frame toast — the same
//  convention as the desktop shell's inert chrome.
//
//  Exports window.ManagerMobileApp; hosted by manager-mobile-panel.js.
// =====================================================================

function MmMenuIcon() {
  return (
    <svg width="23" height="16" viewBox="0 0 26 18" fill="none" aria-hidden="true">
      <path d="M1.5 1.5h23M1.5 9h23M1.5 16.5h23" stroke="#8a8a8a" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

function MmChatIcon() {
  return (
    <svg width="24" height="21" viewBox="0 0 27 24" fill="none" aria-hidden="true">
      <path d="M2 3.4C2 2.63 2.63 2 3.4 2h9.2c.77 0 1.4.63 1.4 1.4v6.2c0 .77-.63 1.4-1.4 1.4H7.6L4.4 13.6v-2.6h-1c-.77 0-1.4-.63-1.4-1.4V3.4Z" stroke="#8a8a8a" strokeWidth="1.9" strokeLinejoin="round" />
      <path d="M17 8h4.6c.77 0 1.4.63 1.4 1.4v6.2c0 .77-.63 1.4-1.4 1.4h-1v2.6l-3.2-2.6h-3.4c-.77 0-1.4-.63-1.4-1.4V14" stroke="#8a8a8a" strokeWidth="1.9" strokeLinejoin="round" />
    </svg>
  );
}

function ManagerMobileApp({ onExit }) {
  const V1 = window.V1 || {};
  const org = V1.org ? V1.org() : {};
  const spine = org.spine || {};
  const user = V1.USER || { name: "Manager", fullName: "Manager" };

  const [tab, setTab] = React.useState("dashboard");
  const [toast, setToast] = React.useState(null);
  React.useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);
  const stub = (label) => setToast(label + " isn’t part of this prototype");

  // Recent Activity — the design's four feed rows, fed by the org's own
  // data: the booking spine's address / unit / city and the same talent
  // roster the desktop Workforce pages read from.
  const roster = org.talent || [];
  const clockedOutA = spine.filledWorker
    || (roster[1] ? roster[1].first + " " + roster[1].last : "A worker");
  const clockedOutB = roster[2] ? roster[2].first + " " + roster[2].last
    : (spine.worker || "A worker");
  const cityShort = String(spine.city || "").split(",")[0];
  const activity = [
    {
      icon: "auto",
      text: "Your job at " + (spine.address || "the venue") +
        " has ended, we did not hear from you so this job has been auto-closed",
      time: "2 minutes ago",
    },
    { icon: "worker", text: clockedOutA + " just clocked out", time: "2 hours ago" },
    { icon: "worker", text: clockedOutB + " just clocked out", time: "2 hours ago" },
    {
      icon: "cancel",
      text: "You cancelled the job at " + (spine.unit || "the venue") +
        (cityShort ? " at " + cityShort : ""),
      time: "8 hours ago",
    },
  ];

  const ScaledFrame = window.WmScaledFrame || (({ children }) => <div className="wm-frame-wrap">{children}</div>);
  const Device = window.IOSDevice;

  return (
    <div className="wm-stage" role="complementary" aria-label="Manager mobile preview">
      <div className="wm-dock-head">
        <div className="wm-dock-title">
          Manager mobile<small>{user.fullName}</small>
        </div>
        <button type="button" className="wm-dock-close" aria-label="Close manager mobile preview" onClick={onExit}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      </div>
      <ScaledFrame>
        <Device width={372} height={770}>
          <div className="mm-app" data-screen-label="Manager (Mobile) · Dashboard">
            <header className="mm-header">
              <button type="button" className="mm-header-btn" aria-label="Menu" onClick={() => stub("The menu")}>
                <MmMenuIcon />
              </button>
              <img className="mm-wordmark" src="vendor/dfw_logo_horizontal.svg" alt="Dayforce Flex Work" />
              <button type="button" className="mm-header-btn" aria-label="Messages" onClick={() => stub("Messaging")}>
                <MmChatIcon />
              </button>
            </header>

            <nav className="mm-tabs" aria-label="Dashboard tabs">
              <button
                type="button"
                className={"mm-tab" + (tab === "dashboard" ? " is-active" : "")}
                aria-selected={tab === "dashboard"}
                onClick={() => setTab("dashboard")}
              >Dashboard</button>
              <button
                type="button"
                className={"mm-tab" + (tab === "calendar" ? " is-active" : "")}
                aria-selected={tab === "calendar"}
                onClick={() => stub("The calendar")}
              >Calendar</button>
            </nav>

            <div className="mm-body">
              <h1 className="mm-hi">Hi {user.name},</h1>
              <p className="mm-welcome">Welcome back to Dayforce Flex Work.</p>

              <button type="button" className="mm-cta" onClick={() => stub("Creating a booking")}>
                Create a new booking
              </button>

              <h2 className="mm-sec-title">Recent Activity</h2>
              <div className="mm-act-list">
                {activity.map((a, i) => (
                  <div className="mm-act" key={i}>
                    {a.icon === "worker" ? (
                      <span className="mm-act-ico mm-act-ico--worker" aria-hidden="true">
                        <i className="fas fa-user"></i>
                      </span>
                    ) : (
                      <img
                        className="mm-act-ico"
                        src={a.icon === "auto" ? "vendor/mm_activity_auto.png" : "vendor/mm_activity_cancel.png"}
                        alt=""
                        aria-hidden="true"
                      />
                    )}
                    <div className="mm-act-body">
                      <div className="mm-act-text">{a.text}</div>
                      <div className="mm-act-time">{a.time}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {toast && <div className="mm-toast" role="status">{toast}</div>}
          </div>
        </Device>
      </ScaledFrame>
    </div>
  );
}

Object.assign(window, { ManagerMobileApp });
