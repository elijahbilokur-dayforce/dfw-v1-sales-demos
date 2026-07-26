// =====================================================================
//  FLEX WORK V1 · linear demo worker phone island  (Everest)
//  ---------------------------------------------------------------------
//  The worker-side beats of the linear demo, redesigned 1:1 against the
//  flex worker app screens (steps 8–10):
//    offer  — the full shift-offer page: schedule card, role notes,
//             venue map, pay bar. Accept advances the demo.
//    booked — the Shifts tab, Active: map card counting down to start,
//             slide-to-act "I'm on my way" (advances to shift day).
//    clock  — shift day: Clock in → live Working ring → Clock out →
//             the "Great work!" summary (clock times, earnings, rating);
//             Done advances to the wrap-up beat.
//  Rendered inside the emulated iPhone (ios-frame.jsx, hardware frame on)
//  and composed from Everest (window.CeridianhcmComponents): Button,
//  IconButton, Link, Icon + evr* type classes and --evr-* tokens.
//  Content is driven by the active org's spine + V1.linearDemo (the
//  booking captured at Confirm), so the phone shows the same worker,
//  role, venue, address, dates, times and pay the manager entered.
//  V1LinearMobile.mount() is called by the demoWorker* page stubs.
// =====================================================================
(function () {
  "use strict";
  function ds() { return window.CeridianhcmComponents || {}; }
  function toast(m) { if (window.V1 && window.V1.toast) window.V1.toast(m); }
  function next() { window.V1.linear.next(); }
  var OFF = " isn’t part of this walkthrough";

  // "9:00 AM" + n minutes → "9:02 AM" (n may be negative)
  function addMin(t, n) {
    var m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(String(t).trim());
    if (!m) return t;
    var mins = ((parseInt(m[1], 10) % 12) + (/pm/i.test(m[3]) ? 12 : 0)) * 60 + parseInt(m[2], 10) + n;
    mins = ((mins % 1440) + 1440) % 1440;
    var h = Math.floor(mins / 60), mm = mins % 60;
    return ((h % 12) || 12) + ":" + (mm < 10 ? "0" : "") + mm + " " + (h < 12 ? "AM" : "PM");
  }
  function fmtHMS(sec) {
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return [h, m, s].map(function (n) { return (n < 10 ? "0" : "") + n; }).join(":");
  }
  function demoData() {
    var V1 = window.V1, org = V1.org(), sp = org.spine, p = V1.linearDemo.plan();
    // The row the preferred worker is booked for — the plan's preferred role.
    var row = p.rows[0] || {};
    for (var i = 0; i < p.rows.length; i++) if (p.rows[i].pos === p.prefRole) { row = p.rows[i]; break; }
    var start = row.start || sp.start, end = row.finish || sp.end;
    var hours = V1.linearDemo.hours(start, end);
    var brk = hours >= 6 ? 30 : 15;              // unpaid break, mins
    var paid = Math.max(hours - brk / 60, 1);
    var pay = row.pay || sp.pay;
    return {
      first: String(p.preferred).split(/\s+/)[0],
      position: p.prefRole || sp.position, venue: sp.unit, address: p.address,
      manager: String((org.bookNow.managers && org.bookNow.managers[0]) || sp.manager).split(/\s+/)[0],
      dateShort: V1.linearDemo.fmtShort(p.date),
      start: start, end: end, brk: brk,
      rate: V1.linearDemo.money(pay), est: V1.linearDemo.money(pay * paid),
      startAt: addMin(start, -10), inAt: addMin(start, 1), outAt: addMin(end, 2),
      shiftSecs: Math.max(Math.round(hours * 3600), 3600),
    };
  }

  // ---- Venue map — the same Google Maps embed the booking screens use,
  // with the pin / countdown pill / directions overlays on top.
  function LdMap({ tall, pill, cta, address }) {
    return (
      <div className={"ldwk-map" + (tall ? " ldwk-map--tall" : "")}>
        <iframe className="ldwk-map-frame" title="Shift location map" loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          src={"https://maps.google.com/maps?q=" + encodeURIComponent(address || "") + "&z=16&output=embed"} />
        {pill ? <span className="ldwk-map-pill">{pill}</span> : null}
        <span className="ldwk-map-pin">
          <svg width="44" height="52" viewBox="0 0 44 52">
            <path d="M22 2C11 2 2 11 2 22c0 12.5 14.6 24.4 18.6 27.4a2.3 2.3 0 0 0 2.8 0C27.4 46.4 42 34.5 42 22 42 11 33 2 22 2z" fill="#1e1f22" />
            <circle cx="22" cy="21" r="7.5" fill="#ffffff" />
          </svg>
        </span>
        {cta ? <button type="button" className="ldwk-map-cta" onClick={function () { toast("Directions" + OFF); }}>Get directions</button> : null}
      </div>
    );
  }

  // ---- Slide-to-act pill (mobile pattern; no Everest equivalent) -----
  function SlideButton({ id, label, onClick }) {
    var Icon = ds().Icon;
    return (
      <button type="button" className="ldwk-slide" id={id} onClick={onClick}>
        <span className="ldwk-slide-knob"><Icon name="play" size="md" fill="var(--evr-content-primary-highemp)" /></span>
        <span className="ldwk-slide-label">{label}</span>
      </button>
    );
  }

  // ---- Shifts scaffold: title, filter tabs, bottom nav ---------------
  function TabStrip() {
    var Icon = ds().Icon;
    var tabs = [["Invites", "envelope"], ["Future", "calendarCheck"], ["Active", "bolt"], ["Past", "timeUndo"]];
    return (
      <div className="ldwk-tabs" role="tablist" aria-label="Shift filters">
        {tabs.map(function (t) {
          var on = t[0] === "Active";
          return (
            <button key={t[0]} type="button" role="tab" aria-selected={on}
              className={"ldwk-tab" + (on ? " is-on" : "")}
              onClick={on ? undefined : function () { toast(t[0] + OFF); }}>
              <Icon name={t[1]} size="md" fill={on ? "var(--evr-content-primary-highemp)" : "var(--evr-content-primary-default)"} />
              <span className="ldwk-tab-label">{t[0]}</span>
            </button>
          );
        })}
      </div>
    );
  }
  function BottomNav() {
    var Icon = ds().Icon;
    var items = [["Home", "home"], ["Shifts", "briefcase"], ["Profile", "profile"]];
    return (
      <nav className="ldwk-tabbar" aria-label="App navigation">
        {items.map(function (t) {
          var on = t[0] === "Shifts";
          return (
            <button key={t[0]} type="button" className={"ldwk-tabbar-item" + (on ? " is-on" : "")}
              onClick={on ? undefined : function () { toast(t[0] + OFF); }}>
              <Icon name={t[1]} size="md" fill={on ? "var(--evr-interactive-primary-default)" : "var(--evr-content-primary-default)"} />
              <span className="ldwk-tab-label">{t[0]}</span>
            </button>
          );
        })}
      </nav>
    );
  }
  function ActionsRow() {
    var DS = ds(), Button = DS.Button, IconButton = DS.IconButton;
    return (
      <div className="ldwk-actions">
        <div className="ldwk-actions-main">
          <Button id="ldwk-chat" label="Team Chat" variant="secondaryNeutral" size="large" fullWidth
            startIcon="chatBubbles" onClick={function () { toast("Team Chat" + OFF); }} />
        </div>
        <IconButton id="ldwk-shift-more" iconName="moreHoriz" ariaLabel="More shift options" square
          variant="secondaryNeutral" size="large" onClick={function () { toast("Shift options" + OFF); }} />
      </div>
    );
  }
  function ShiftsShell({ children }) {
    return (
      <div className="ldwk">
        <div className="ldwk-shifts-head">
          <h1 className="evrHeading1">Shifts</h1>
          <TabStrip />
        </div>
        <div className="ldwk-shifts-body">{children}</div>
        <BottomNav />
      </div>
    );
  }

  // ---- Step 8 · the shift offer --------------------------------------
  function OfferSection({ id, title, text, more }) {
    var Link = ds().Link;
    var [open, setOpen] = React.useState(false);
    return (
      <section className="ldwk-sect">
        <h2 className="evrHeading2">{title}</h2>
        <p className={"evrBodyText1 ldwk-sect-text" + (open ? "" : " is-clamped")}>{text} {more}</p>
        <Link id={"ldwk-" + id + "-more"} variant="neutral" onClick={function () { setOpen(!open); }}>
          {open ? "Show less" : "Show more"}
        </Link>
      </section>
    );
  }
  function OfferScreen() {
    var DS = ds(), Button = DS.Button, IconButton = DS.IconButton;
    var d = demoData();
    var about = "You’ll join the team at " + d.venue + " as a " + d.position + ". Arrive a few minutes early, check in with your shift lead, and keep your area running smoothly through the busiest hours of the day.";
    var aboutMore = "You’ll get a short walkthrough of the space when you arrive, and the on-site team is around for questions the whole shift. Reliability, attention to detail and a professional attitude matter most.";
    var wear = "Wear plain dark trousers with a clean, presentable top. Closed-toe non-slip shoes are required, and keep jewelry minimal so nothing gets in the way while you work.";
    var wearMore = "If the venue issues a uniform or safety equipment, your shift lead will hand it over when you clock in — no need to bring your own.";
    return (
      <div className="ldwk">
        <div className="ldwk-offer-scroll">
          <div className="ldwk-topnav">
            <IconButton id="ldwk-back" iconName="chevronLeft" ariaLabel="Back" variant="tertiaryNeutral"
              onClick={function () { toast("Back" + OFF); }} />
            <IconButton id="ldwk-offer-more" iconName="moreHoriz" ariaLabel="More options" variant="tertiaryNeutral"
              onClick={function () { toast("Offer options" + OFF); }} />
          </div>
          <header className="ldwk-offer-head">
            <h1 className="evrHeading1">{d.position}</h1>
            <p className="evrBodyText1 ldwk-dim">{d.venue}</p>
            <p className="evrBodyText1 ldwk-dim">{d.address}</p>
          </header>
          <div className="ldwk-times">
            <div className="ldwk-times-col">
              <span className="evrHeading4">Shift start</span>
              <span className="evrBodyText1">{d.dateShort}</span>
              <span className="evrBodyText1">{d.start}</span>
            </div>
            <span className="ldwk-times-div"></span>
            <div className="ldwk-times-col ldwk-times-col--end">
              <span className="evrHeading4">Shift end</span>
              <span className="evrBodyText1">{d.dateShort}</span>
              <span className="evrBodyText1">{d.end}</span>
            </div>
          </div>
          <OfferSection id="about" title="About the role" text={about} more={aboutMore} />
          <hr className="ldwk-div" />
          <OfferSection id="wear" title="What to wear" text={wear} more={wearMore} />
          <hr className="ldwk-div" />
          <section className="ldwk-sect">
            <h2 className="evrHeading2">Where you’ll work</h2>
            <p className="evrBodyText1">{d.address}</p>
            <LdMap tall cta address={d.address} />
          </section>
        </div>
        <div className="ldwk-paybar">
          <div className="ldwk-pay">
            <span className="ldwk-pay-amt">{d.est}</span>
            <span className="ldwk-pay-rate">{d.rate}/hr</span>
            <span className="evrCaptionText">Before taxes and deductions</span>
          </div>
          <div className="ldwk-paybar-btn">
            <Button id="ldwk-accept" label="Accept" variant="primary" size="large" fullWidth onClick={next} />
          </div>
        </div>
      </div>
    );
  }

  // ---- Step 9 · booked — Shifts, Active, counting down ---------------
  function BookedScreen() {
    var d = demoData();
    return (
      <ShiftsShell>
        <h2 className="evrHeading2">{d.dateShort}</h2>
        <div className="ldwk-card">
          <LdMap pill="Starts in 20 minutes" address={d.address} />
          <div className="ldwk-card-body">
            <h3 className="evrHeading2">{d.position}</h3>
            <p className="evrBodyText1 ldwk-dim">{d.venue}</p>
            <SlideButton id="ldwk-onmyway" label="I’m on my way" onClick={next} />
            <p className="evrBodyText1 ldwk-note">You’ll be able to start at {d.startAt}</p>
          </div>
        </div>
        <ActionsRow />
      </ShiftsShell>
    );
  }

  // ---- Step 10 · shift day: clock in → working ring → summary --------
  function WorkRing({ d }) {
    var [sec, setSec] = React.useState(function () { return Math.round(d.shiftSecs * 0.8) + 17; });
    React.useEffect(function () {
      var t = setInterval(function () { setSec(function (s) { return s + 1; }); }, 1000);
      return function () { clearInterval(t); };
    }, []);
    var R = 92, C = 2 * Math.PI * R;
    var frac = Math.min(sec / d.shiftSecs, 0.98);
    return (
      <div className="ldwk-ring">
        <svg viewBox="0 0 240 240" width="236" height="236" role="img" aria-label="Shift progress">
          <circle cx="120" cy="120" r={R} fill="none" stroke="var(--evr-surfaces-tertiary-default)" strokeWidth="26" />
          <circle cx="120" cy="120" r={R} fill="none" stroke="var(--evr-interactive-status-success-default)"
            strokeWidth="26" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - frac)}
            transform="rotate(-90 120 120)" />
        </svg>
        <div className="ldwk-ring-center">
          <span className="evrHeading2">Working</span>
          <span className="ldwk-ring-time"><span className="ldwk-ring-dot"></span><span className="evrBodyText1">{fmtHMS(sec)}</span></span>
        </div>
      </div>
    );
  }
  function ClockScreen() {
    var d = demoData();
    var [phase, setPhase] = React.useState(0);
    if (phase === 2) return <DoneScreen d={d} />;
    var working = phase === 1;
    return (
      <ShiftsShell>
        <h2 className="evrHeading2">{d.dateShort}</h2>
        <div className="ldwk-card">
          {working ? <WorkRing d={d} /> : <LdMap pill="Starts in 10 minutes" address={d.address} />}
          <div className="ldwk-card-body">
            <h3 className="evrHeading2">{d.position}</h3>
            <p className="evrBodyText1 ldwk-dim">{d.venue}</p>
            {working
              ? <SlideButton id="ldwk-clockout" label="Clock out" onClick={function () { setPhase(2); }} />
              : <SlideButton id="ldwk-clockin" label="Clock in" onClick={function () { setPhase(1); }} />}
            <p className="evrBodyText1 ldwk-note">
              {working ? "You’ll be able to clock out at " + d.end : "You’ll be able to start at " + d.startAt}
            </p>
          </div>
        </div>
        <ActionsRow />
      </ShiftsShell>
    );
  }
  function Star({ on }) {
    return (
      <svg width="44" height="44" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 2.5l2.95 5.98 6.6.96-4.78 4.66 1.13 6.58L12 17.58l-5.9 3.1 1.13-6.58L2.45 9.44l6.6-.96z"
          fill={on ? "var(--evr-surfaces-status-warning-highemp)" : "none"}
          stroke={on ? "var(--evr-surfaces-status-warning-highemp)" : "var(--evr-content-primary-lowemp)"}
          strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
    );
  }
  function DoneScreen({ d }) {
    var Button = ds().Button;
    var [stars, setStars] = React.useState(0);
    return (
      <div className="ldwk">
        <div className="ldwk-done-scroll">
          <h1 className="evrHeading1 ldwk-done-title">Great work!</h1>
          <div className="ldwk-earn">
            <span className="evrUtilityText2 evrDemiBold">Estimated Earnings</span>
            <span className="ldwk-earn-amt"><span className="ldwk-earn-num">{d.est}</span><span className="evrBodyText1 ldwk-dim">before taxes</span></span>
          </div>
          <div className="ldwk-sechead">
            <h2 className="evrHeading2">Clock</h2>
            <Button id="ldwk-edit" label="Edit" variant="secondaryNeutral" size="small"
              onClick={function () { toast("Editing clock times" + OFF); }} />
          </div>
          <div className="ldwk-rows">
            <div className="ldwk-row"><span className="evrBodyText1 ldwk-dim">Clocked in</span><span className="evrBodyText1 evrDemiBold">{d.inAt}</span></div>
            <div className="ldwk-row"><span className="evrBodyText1 ldwk-dim">Clocked out</span><span className="evrBodyText1 evrDemiBold">{d.outAt}</span></div>
            <div className="ldwk-row"><span className="evrBodyText1 ldwk-dim">Break</span><span className="evrBodyText1 evrDemiBold">{d.brk} mins</span></div>
          </div>
          <h2 className="evrHeading2">Feedback</h2>
          <div className="ldwk-fb">
            <p className="evrBodyText1 ldwk-dim">How was your shift?</p>
            <div className="ldwk-stars">
              {[1, 2, 3, 4, 5].map(function (n) {
                return (
                  <button key={n} type="button" className="ldwk-star" aria-label={n + (n === 1 ? " star" : " stars")}
                    aria-pressed={stars >= n} onClick={function () { setStars(n); }}>
                    <Star on={stars >= n} />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        <div className="ldwk-foot">
          <Button id="ldwk-done" label="Done" variant="primary" size="large" fullWidth onClick={next} />
        </div>
      </div>
    );
  }

  // At the V1 mobile breakpoint the viewer IS on a phone — drop the
  // emulated hardware and run the worker app edge to edge (IOSDevice fill).
  function useMobileFill() {
    var q = "(max-width: 768px)";
    var [m, setM] = React.useState(function () { return window.matchMedia(q).matches; });
    React.useEffect(function () {
      var mq = window.matchMedia(q);
      var on = function (e) { setM(e.matches); };
      if (mq.addEventListener) mq.addEventListener("change", on); else mq.addListener(on);
      return function () { if (mq.removeEventListener) mq.removeEventListener("change", on); else mq.removeListener(on); };
    }, []);
    return m;
  }
  function PhoneApp({ screen }) {
    var EverestProvider = ds().EverestProvider;
    var fill = useMobileFill();
    var body = screen === "offer" ? <OfferScreen /> : screen === "booked" ? <BookedScreen /> : <ClockScreen />;
    return (
      <EverestProvider id="ldemo-phone-evr">
        {fill
          ? <IOSDevice fill width="100%" height="100dvh">{body}</IOSDevice>
          : <IOSDevice width={402} height={874}>{body}</IOSDevice>}
      </EverestProvider>
    );
  }

  function mount(el, screen) {
    if (!el || !ds().EverestProvider || !window.IOSDevice) return false;
    el.setAttribute("data-mounted", "1");
    ReactDOM.createRoot(el).render(<PhoneApp screen={screen || el.getAttribute("data-screen") || "offer"} />);
    return true;
  }
  window.V1LinearMobile = { mount: mount };

  // Self-boot: if the demo landed directly on a phone beat before this
  // file finished transpiling, mount into the waiting stage.
  (function boot(tries) {
    var el = document.getElementById("ldemo-phone");
    if (el && !el.getAttribute("data-mounted") && mount(el, el.getAttribute("data-screen"))) return;
    if ((tries || 0) > 80) return;
    setTimeout(function () { boot((tries || 0) + 1); }, 60);
  })(0);
})();
