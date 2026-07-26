// =====================================================================
//  FLEX WORK V1 · linear demo script  (IA version: V1)
//  ---------------------------------------------------------------------
//  The demo's ordered beat list — the single source of truth for BOTH the
//  router in linear-demo.js and the Everest presenter notes island
//  (linear-notes.jsx). Content is the sales demo script: each beat says
//  what the presenter says and what happens on screen.
//
//  Beat fields the router reads:
//    page    — the V1.pages key that renders the beat.
//    view    — the app view id (drives sidebar highlights; reset on entry).
//    views   — in-beat navigation: state.view → V1.pages key (manager
//              detours, Book Now → Checkout). Movement between BEATS
//              stays with the presenter dock + each beat's affordance.
//    role    — which shell renders: admin (default) | manager |
//              agency-member | worker.
//    detours — manager sidebar tabs that stay clickable inside the beat.
//    booknow — what the manager Book Now tab does: "next" | "here" | "done".
//    stage   — chrome-less beat (no top nav, no sidebar); the content
//              well is a full-screen stage: "phone" (worker island) |
//              "email" (the rendered notification email).
//    full    — full-bleed content well (proto-main-inner--full).
//
//  Loaded AFTER core.js, BEFORE linear-demo.js.
// =====================================================================
window.V1 = window.V1 || {};
(function (V1) {
  "use strict";

  V1.LINEAR_SCRIPT = {
    title: "Demo script",
    steps: [
      { id: "dashboard", page: "dashboard", view: "dashboards", full: true,
        act: "Act 1", persona: "Program Owner", time: "1:30",
        title: "The real-time command center",
        say: "“This is where a program owner starts their day. Everything on this dashboard is live — today’s fill rate, hours booked, and spend, updating as bookings move. No overnight batch, no exports.”",
        action: "Walk the live tiles and the fulfilment trend on Dashboard – Insights, then advance." },
      { id: "agency-roster", page: "agenciesList", view: "agencies",
        act: "Act 1", persona: "Program Owner", time: "1:30",
        title: "The agency roster",
        say: "“Every agency in the program lives here — contract status, markets covered, and rate-card compliance at a glance. Let’s open Bright Staffing.”",
        action: "Walk the roster — markets covered, average markup and the compliance column — then click the Bright Staffing row to open the agency record." },
      { id: "rate-cards", page: "agencies", view: "agencies",
        act: "Act 1", persona: "Program Owner", time: "1:30",
        title: "Rate cards = built-in compliance",
        say: "“Compliance isn’t a report they chase later. Every agency’s negotiated bill rates, markups, and OT rules live here — so when a booking gets filled, the rate that flows through is the contracted rate.”",
        action: "The agency record opens on the Pricing Configuration Contract — the contracted markups and tiered bill rates, with In range on every row confirming the contract holds. Then advance." },
      { id: "manager-home", page: "managerDashboard", view: "m-dashboard", full: true,
        role: "manager", booknow: "next",
        views: { "m-dashboard": "managerDashboard", "m-team": "myTeam", "m-timesheets": "timesheets", "m-accreditations": "managerAccreditations" },
        detours: ["dashboard", "myteam", "timesheets", "accreditations"],
        act: "Act 2", persona: "Hiring Manager", time: "2:00",
        title: "The manager’s simpler world",
        say: "“This is the hiring manager’s home. They don’t manage rate cards or compliance — the program owner handled that. They just need people, on the days they need them.”",
        action: "Walk today’s booking with live fill status, then the calendar — green fulfilled, yellow partial, red unfulfilled. My Team, Timesheets and Accreditations in the sidebar are clickable detours. Then click Create a New Booking." },
      { id: "booking", page: "bookNow", view: "m-booknow", full: true,
        role: "manager", booknow: "here",
        views: { "m-booknow": "bookNow", "m-checkout": "bookNowCheckout" },
        act: "Act 2", persona: "Hiring Manager", time: "2:00",
        title: "One page, one booking",
        say: "“Creating a booking is one page. Name the job, confirm where and when, and tell us what you need — multiple roles on the same req. The agency’s contracted rates fill in automatically, and the preferred worker gets first crack.”",
        action: "The form arrives pre-filled — scroll location, dates, contact, then the staff grid. Click Checkout to review, then Select Staff: Step 1 ranks the agencies, Step 2 pre-selects the preferred worker. Save Selection, then Confirm to submit." },
      { id: "req-live", page: "demoReqLive", stage: "email",
        role: "manager",
        act: "Act 2", persona: "Hiring Manager", time: "2:00",
        title: "The invitation lands in the agency’s inbox",
        say: "“Submitted. The requisition routes to the agency automatically — this invitation is in their inbox seconds later, with the client, date, schedule and staffing pulled straight from the booking. Let’s follow it.”",
        action: "Walk the shift details — they mirror the booking exactly — then click View Shift to flip to the agency portal." },
      { id: "agency-fill", page: "demoAgencyJob", view: "am-jobs",
        role: "agency-member",
        act: "Act 3", persona: "Agency", time: "1:00",
        title: "The agency fills it",
        say: "“This is the agency’s side — the same booking, landed as a future job in their portal. The bill comes straight from the contracted rate card, so there’s no back-and-forth on pricing. They just pick who to send.”",
        action: "Walk the future job record — client, schedule and the open position — then click Add Workers. In Assign Worker, Maya Lin leads the bench: select her and click Assign." },
      { id: "worker-accept", page: "demoWorkerOffer", stage: "phone",
        role: "worker",
        act: "Act 4", persona: "Worker", time: "0:45",
        title: "The worker accepts on her phone",
        say: "“She gets the offer — the role, the venue, shift start and end, what to expect, and the pay, with the address right on the map. One tap to accept. That’s the entire worker experience: no forms, no phone tag.”",
        action: "Walk the offer top to bottom — the schedule card, the role notes, where she’ll work — then tap Accept." },
      { id: "loop-closes", page: "demoWorkerBooked", stage: "phone",
        role: "worker",
        act: "Act 4", persona: "Worker", time: "0:45",
        title: "The loop closes — live",
        say: "“She’s booked — the shift is already under Active on her Shifts tab, and the requisition updates across the platform in real time. That’s the full circle: program owner to worker, one platform, one demo.”",
        action: "Land the three messages: real-time by default, compliance built in, one connected chain. The card counts down to her start — tap I’m on my way to jump to shift day." },
      { id: "clock-in-out", page: "demoWorkerClock", stage: "phone",
        role: "worker",
        act: "Act 4", persona: "Worker", time: "0:30",
        title: "Clock in, clock out — same app",
        say: "“On shift day she clocks in and out right in the app. Her time is captured at the source — no paper timesheets, no agency back-and-forth — and it lands with the manager for approval, priced at the contracted rate.”",
        action: "Tap Clock in — the card flips to the live Working ring — then Clock out. The Great work summary shows her clock times and estimated earnings; rate the shift and tap Done to send it onward." },
      { id: "wrap-up", page: "managerDashboard", view: "m-dashboard", full: true,
        role: "manager", booknow: "done",
        views: { "m-dashboard": "managerDashboard", "m-team": "myTeam", "m-timesheets": "timesheets", "m-accreditations": "managerAccreditations" },
        detours: ["dashboard", "myteam", "timesheets", "accreditations"],
        act: "Act 5", persona: "Wrap-up", time: "0:30",
        title: "Back where we started",
        say: "“And we’re back on the manager’s home page — those hours are now waiting under Approve Hours. Program owner to worker and back to the manager: one platform, end to end.”",
        action: "Click Approve Hours to open the pending timesheets, then take questions." },
    ],
  };
})(window.V1);
