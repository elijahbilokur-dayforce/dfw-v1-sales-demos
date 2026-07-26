// =====================================================================
//  FLEX WORK V1 · pages/applicant-detail  (IA version: V1)
//  ---------------------------------------------------------------------
//  Workforce → Applicants → applicant record detail. Reached by clicking
//  a row (or the open-in-new action) in the Applicants roster
//  (pages/applicants.js). Mirrors the talent-record vocabulary
//  (pages/talent-detail.js + styles-company.css): a NO-PHOTO hero with
//  the applicant's name, Calendly scheduling link and the Profile
//  progress stepper, followed by the collapsible record sections —
//  all collapsed by default:
//    Applicant Details · Progression · Interview Details · Sessions ·
//    Leave · Legal Employment Eligibility · Experiences · Assessments ·
//    Referrals · Comments.
//
//  Reuses the .proto-acc accordion (styles-agencies.css) and the company
//  field-grid / table / composer vocabulary (styles-company.css), and
//  adds the stepper hero + progression pipeline grid in
//  styles-applicant-detail.css. Registers window.V1.pages.applicantDetail.
//  Loaded AFTER core.js + pages/applicants.js.
// =====================================================================
(function (V1) {
  "use strict";
  var ico = V1.ico, esc = V1.escapeHtml;

  // -------- deterministic per-applicant variation (stable re-renders) --
  function hash(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h * 16777619) >>> 0; }
    return h;
  }

  // city → State / Zip (matches the Applicants roster sample)
  var GEO = {
    "The Bronx": "NY / 10453", "New York": "NY / 10001", "Brooklyn": "NY / 11206",
    "Queens": "NY / 11385", "Cincinnati": "OH / 45202", "Fairburn": "GA / 30213",
    "Lakeland": "FL / 33801", "Chicago": "IL / 60623", "Newark": "NJ / 07102",
    "Atlanta": "GA / 30310", "Houston": "TX / 77002", "Tampa": "FL / 33602",
    "Detroit": "MI / 48201", "Boston": "MA / 02118",
  };

  // -------- Progression pipeline model ----------------------------------
  // Five stages; steps flatten left-to-right, top-to-bottom into the
  // hero stepper. `done` count derives from the applicant's status code.
  var STAGES = [
    { label: "Application", steps: ["Application", "Profile", "Selected Positions", "Experiences", "Assessments"] },
    { label: "Interview",   steps: ["Schedule", "Preparation", "Interview"] },
    { label: "Offer",       steps: ["Offered", "Accepted", "Forms"] },
    { label: "Verification",steps: ["References", "Reference Complete", "Start BG Check", "BG Check Complete"] },
    { label: "Onboarding",  steps: ["Performance Management", "Availability", "Payouts", "Hired"] },
  ];
  var TOTAL_STEPS = STAGES.reduce(function (n, s) { return n + s.steps.length; }, 0); // 19

  function doneCount(status) {
    var code = parseInt(String(status).slice(0, 2), 10) || 1;
    if (code >= 4) return TOTAL_STEPS;  // 04: Hired — full pipeline
    if (code === 3) return 2;           // 03: Confirmed Mobile — Application + Profile
    if (code === 2) return 6;           // 02: Interview Scheduled — through Schedule
    return 1;                           // 01: Applied
  }

  // ---------- shared builders (match company.js vocabulary) -------------
  function fieldGrid(pairs, cols) {
    return '<div class="cmp-fields' + (cols === 2 ? " cmp-fields--2" : "") + '">' +
      pairs.map(function (p) {
        if (!p[0]) return '<div class="cmp-field"></div>';
        return '<div class="cmp-field"><div class="cmp-f-k">' + esc(p[0]) + '</div>' +
          '<div class="cmp-f-v">' + p[1] + '</div></div>';
      }).join("") + '</div>';
  }

  function searchBox(label) {
    return '<div class="cli-search">' +
        '<input class="cli-search-input" type="text" placeholder="Search" aria-label="' + esc(label) + '" />' +
        '<button class="cli-search-btn" data-search-btn aria-label="Search">' + ico("Search") + '</button>' +
      '</div>';
  }

  // page-size-only footer ("Show 10 entries", right aligned)
  function showFoot() {
    return '<div class="cmp-foot">' +
        '<div class="fw-table__show"><span>Show</span>' +
          '<span class="fw-select" data-pagesize tabindex="0" role="button">10' + ico("ChevronDown") + '</span>' +
          '<span>entries</span></div>' +
      '</div>';
  }

  function dataTable(cols, rows, opts) {
    opts = opts || {};
    var heads = cols.map(function (c) {
      return '<th><span class="fw-th"><span class="fw-th-label">' + esc(c.label) + '</span>' +
        (c.sortable ? ico("Sort", "fw-sort") : "") + '</span></th>';
    }).join("");
    var body;
    if (opts.empty) {
      body = '<tr><td class="cmp-td-empty" colspan="' + cols.length + '">' + esc(opts.empty) + '</td></tr>';
    } else {
      body = rows.map(function (r) {
        return '<tr>' + r.map(function (cell) { return '<td>' + cell + '</td>'; }).join("") + '</tr>';
      }).join("");
    }
    return '<div class="cmp-tablewrap"><table class="fw-table cli-table cmp-table">' +
        '<thead><tr>' + heads + '</tr></thead><tbody>' + body + '</tbody></table></div>';
  }

  // ---------- hero — Profile progress stepper ---------------------------
  function stepper(done) {
    var stepNames = [];
    STAGES.forEach(function (s) { s.steps.forEach(function (n) { stepNames.push(n); }); });
    var frac = done <= 1 ? 0 : (done - 1) / (TOTAL_STEPS - 1);
    var dots = stepNames.map(function (name, i) {
      var isDone = i < done;
      var isLast = i === done - 1;
      return '<div class="apd-step' + (isDone ? " is-done" : "") + '" title="' + esc(name) + '">' +
        (isLast ? '<div class="apd-step-label">' + esc(name) + '</div>' : "") +
        '<span class="apd-dot">' + (isDone ? ico("CircleCheck", "apd-dot-check") : "") + '</span>' +
      '</div>';
    }).join("");
    return '<div class="apd-stepper">' +
        '<div class="apd-stepper-track"></div>' +
        '<div class="apd-stepper-fill" style="width:' + (frac * 100).toFixed(2) + '%"></div>' +
        dots +
      '</div>';
  }

  // ---------- section bodies --------------------------------------------
  function detailsBody(d) {
    return fieldGrid([
      ["Status", esc(d.status)], ["Legal Name", "N/A"], ["Country", "USA"],
      ["Email", esc(d.email)], ["Street", "N/A"], ["SSN", "N/A"],
      ["Mobile", esc(d.mobile)], ["City", esc(d.city)], ["Intercom Campaign Message", "Not Sent"],
      ["Birthday", "N/A"], ["State/Zip", esc(d.stateZip)], ["", ""],
      ["Gender", "N/A"],
    ], 3);
  }

  function progressionBody(d) {
    var idx = 0;
    var rows = STAGES.map(function (stage) {
      var cells = stage.steps.map(function (name) {
        var isDone = idx < d.done;
        var sub = "";
        if (isDone) {
          sub = esc(d.stamp) + (name === "Profile" ? '<br>(4s)' : "");
        }
        idx++;
        return '<div class="apd-pg-step' + (isDone ? " is-done" : "") + '">' +
          '<div class="apd-pg-step-name">' + esc(name) + '</div>' +
          (sub ? '<div class="apd-pg-step-sub">' + sub + '</div>' : "") +
        '</div>';
      }).join("");
      return '<div class="apd-pg-row">' +
        '<div class="apd-pg-stage">' + esc(stage.label) + '</div>' +
        '<div class="apd-pg-steps">' + cells + '</div>' +
      '</div>';
    }).join("");
    return '<div class="apd-pg">' + rows + '</div>';
  }

  function interviewBody() {
    return fieldGrid([
      ["Time / Date", "N/A"], ["Interviewer", "N/A"], ["1st Point ID Verification", "N/A"],
      ["2nd Point ID Verification", "N/A"], ["Source", "N/A"], ["Notes", "N/A"],
    ], 3);
  }

  function sessionsBody() {
    var cols = [
      { label: "Title" }, { label: "Attended Session" }, { label: "Clock-In" },
      { label: "Clock-Out" }, { label: "Fulfilled/Capacity" },
    ];
    return '<div class="apd-tabs">' +
        '<button class="apd-tab" data-sessiontab="past">Past</button>' +
        '<button class="apd-tab is-active" data-sessiontab="active">Active</button>' +
        '<button class="apd-tab" data-sessiontab="future">Future</button>' +
      '</div>' +
      dataTable(cols, [], { empty: "No Data" }) + showFoot();
  }

  function leaveBody() {
    return '<div class="tal-leave">' +
        '<div class="tal-leave-block">' +
          '<div class="cmp-sub-title">Sick Leave Accrued</div>' +
          '<div class="cmp-f-k tal-leave-k">Sick Leave Total Hours Accrued</div>' +
          '<div class="tal-leave-v">0</div>' +
        '</div>' +
        '<div class="tal-leave-block">' +
          '<div class="cmp-sub-title">PTO Accrued</div>' +
          '<div class="cmp-f-k tal-leave-k">PTO Hours Accrued</div>' +
          '<div class="tal-leave-v">0</div>' +
        '</div>' +
      '</div>';
  }

  function legalBody() {
    return fieldGrid([
      ["I-9 form Signed status", "Not Signed"], ["e-verify confirmed", "N/A"],
    ], 2);
  }

  function experiencesBody() {
    var cols = [
      { label: "Company" }, { label: "Position" }, { label: "Duration" }, { label: "Status" },
      { label: "Reference" }, { label: "Relation" }, { label: "Phone" }, { label: "Email" },
    ];
    return searchBox("Experiences") + dataTable(cols, [], { empty: "No Data" }) + showFoot();
  }

  function assessmentsBody() {
    var cols = [{ label: "Assessment Name" }, { label: "Score" }, { label: "Status" }];
    return searchBox("Assessments") + dataTable(cols, [], { empty: "No Data" }) + showFoot();
  }

  function referralsBody() {
    return fieldGrid([["Referred By", "N/A"]], 2) +
      '<div class="tal-empty-note">No Referrals to display</div>';
  }

  function commentsBody() {
    return '<div class="cmp-comments-list"><div class="cmp-comments-empty">No messages to display</div></div>' +
      '<div class="cmp-comment-label">Comment</div>' +
      '<textarea class="cmp-comment-area" placeholder="Type Something"></textarea>' +
      '<div class="cmp-comment-actions">' +
        '<button class="proto-btn proto-btn--primary cmp-comment-submit" disabled>Submit</button>' +
      '</div>';
  }

  // ---------- section list ----------------------------------------------
  function sections(d) {
    return [
      { id: "details",     title: "Applicant Details",            icon: "IdCard",        action: "edit",   body: detailsBody(d) },
      { id: "progression", title: "Progression",                  icon: "AlignLeft",     action: "status", body: progressionBody(d) },
      { id: "interview",   title: "Interview Details",            icon: "Comments",                        body: interviewBody() },
      { id: "sessions",    title: "Sessions",                     icon: "CalendarDays",                    body: sessionsBody() },
      { id: "leave",       title: "Leave",                        icon: "Clock",                           body: leaveBody() },
      { id: "legal",       title: "Legal Employment Eligibility", icon: "UserCheck",                       body: legalBody() },
      { id: "experiences", title: "Experiences",                  icon: "PenNib",                          body: experiencesBody() },
      { id: "assessments", title: "Assessments",                  icon: "ClipboardList",                   body: assessmentsBody() },
      { id: "referrals",   title: "Referrals",                    icon: "PenNib",                          body: referralsBody() },
      { id: "comments",    title: "Comments",                     icon: "Comments",                        body: commentsBody() },
    ];
  }

  function actionHtml(action) {
    if (action === "edit") {
      return '<button class="cmp-edit" data-edit="1">' + ico("EditPencil", "cmp-edit-ico") + '<span>Edit</span></button>';
    }
    if (action === "status") {
      return '<button class="tal-act tal-act--ghost" data-stub="Change Status">' +
        ico("Ellipsis", "tal-act-ico apd-ico-green") + '<span>Change Status</span></button>';
    }
    return "";
  }

  function render() {
    var state = V1.state;
    var a = state.applicantDetail || { first: "Anna", last: "Walker", city: "Chicago", applied: "06/08/2026", status: "03: Confirmed Mobile" };
    var acc = state.applicantAcc || (state.applicantAcc = {});
    var name = (a.first + " " + a.last).trim();
    var h = hash(name);

    var d = {
      name: name,
      status: a.status || "03: Confirmed Mobile",
      email: (a.first + a.last.split(" ")[0]).toLowerCase().replace(/[^a-z]/g, "") + "0" + (h % 10) + "@gmail.com",
      mobile: "+1 312-4" + (10 + (h % 90)) + "-" + (1000 + (h % 9000)),
      city: a.city || "Chicago",
      stateZip: GEO[a.city] || "IL / 60623",
      done: doneCount(a.status),
      stamp: (a.applied || "06/08/2026") + " 12:0" + (h % 10) + " PM",
    };

    var accHtml = sections(d).map(function (s) {
      return '<div class="proto-acc-item' + (acc[s.id] ? " is-open" : "") + '" data-acc="' + s.id + '">' +
        '<div class="proto-acc-head cmp-acc-head" data-acctoggle="' + s.id + '" role="button" tabindex="0">' +
          ico(s.icon, "lead") +
          '<span class="proto-acc-title">' + esc(s.title) + '</span>' +
          (s.action ? '<span class="cmp-acc-action tal-acc-action">' + actionHtml(s.action) + '</span>' : "") +
          '<span class="proto-acc-chev proto-ico" data-icon="ChevronDown"></span>' +
        '</div>' +
        '<div class="proto-acc-body">' + s.body + '</div>' +
      '</div>';
    }).join("");

    return V1.crumb([
      { label: "Applicants", act: "applicant-back" },
      { label: name },
    ]) +
    // hero / record header
    '<div class="proto-card apd-hero">' +
      '<div class="apd-hero-avatar"><span class="apd-hero-avatar-label">NO PHOTO</span></div>' +
      '<div class="apd-hero-main">' +
        '<h2 class="apd-hero-name">' + esc(name) + '</h2>' +
        '<div class="apd-hero-link">' +
          '<span class="apd-hero-link-k">Calendly link:</span>' +
          '<a class="apd-hero-link-a" href="#" data-cal-link>Scheduling Link</a>' +
          '<button class="apd-copy" data-cal-copy aria-label="Copy scheduling link">' + ico("Copy") + '</button>' +
        '</div>' +
        stepper(d.done) +
      '</div>' +
    '</div>' +
    '<div class="proto-acc cmp-acc tal-acc apd-acc">' + accHtml + '</div>';
  }

  function wire(app) {
    var state = V1.state;

    // section toggles (open state persisted across re-renders)
    app.querySelectorAll("[data-acctoggle]").forEach(function (head) {
      function flip() {
        var id = head.getAttribute("data-acctoggle");
        state.applicantAcc[id] = !state.applicantAcc[id];
        V1.render();
      }
      head.addEventListener("click", function (e) {
        if (e.target.closest("[data-edit],[data-stub],[data-sessiontab],[data-pagesize]")) return;
        flip();
      });
      head.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(); }
      });
    });

    // Edit — inert chrome
    app.querySelectorAll("[data-edit]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        V1.toast("Editing Applicant Details isn’t part of this prototype");
      });
    });

    // Change Status + other stubs
    app.querySelectorAll(".apd-acc [data-stub]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        V1.toast(b.getAttribute("data-stub") + " isn’t part of this prototype");
      });
    });

    // Calendly link + copy
    var cal = app.querySelector("[data-cal-link]");
    if (cal) cal.addEventListener("click", function (e) {
      e.preventDefault();
      V1.toast("Scheduling link isn’t part of this prototype");
    });
    var copy = app.querySelector("[data-cal-copy]");
    if (copy) copy.addEventListener("click", function () {
      var url = "https://calendly.com/dfw-recruiting/applicant-interview";
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url);
      V1.toast("Scheduling link copied");
    });

    // Sessions sub-tabs — switch active in place (all variants are empty)
    app.querySelectorAll("[data-sessiontab]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        var bar = b.closest(".apd-tabs");
        if (bar) bar.querySelectorAll(".apd-tab").forEach(function (x) { x.classList.remove("is-active"); });
        b.classList.add("is-active");
      });
    });

    // page-size — inert chrome
    app.querySelectorAll(".apd-acc [data-pagesize]").forEach(function (b) {
      b.addEventListener("click", function (e) { e.stopPropagation(); V1.toast("Page size isn’t part of this prototype"); });
    });

    // in-section search — filter that section's table rows in place
    app.querySelectorAll(".apd-acc .cli-search-input").forEach(function (input) {
      var run = function () {
        var body = input.closest(".proto-acc-body");
        if (!body) return;
        var q = input.value.trim().toLowerCase();
        body.querySelectorAll(".cmp-table tbody tr").forEach(function (tr) {
          if (tr.querySelector(".cmp-td-empty")) return;
          tr.style.display = (!q || tr.textContent.toLowerCase().indexOf(q) !== -1) ? "" : "none";
        });
      };
      input.addEventListener("input", run);
      var btn = input.parentNode.querySelector("[data-search-btn]");
      if (btn) btn.addEventListener("click", function () { input.focus(); run(); });
    });

    // Comments composer (mirrors company.js / talent-detail.js)
    var ta = app.querySelector(".cmp-comment-area");
    var submit = app.querySelector(".cmp-comment-submit");
    if (ta && submit) {
      var sync = function () { submit.disabled = !ta.value.trim(); };
      ta.addEventListener("input", sync); sync();
      submit.addEventListener("click", function () {
        var v = ta.value.trim(); if (!v) return;
        var list = app.querySelector(".cmp-comments-list");
        var emptyMsg = app.querySelector(".cmp-comments-empty");
        if (emptyMsg) emptyMsg.remove();
        var now = new Date();
        var hh = now.getHours(), mm = ("0" + now.getMinutes()).slice(-2);
        var ap = hh >= 12 ? "PM" : "AM"; hh = (hh % 12) || 12;
        var stamp = (now.getMonth() + 1) + "/" + now.getDate() + "/" + now.getFullYear() + " " + hh + ":" + mm + " " + ap;
        var row = document.createElement("div");
        row.className = "cmp-comment";
        row.innerHTML = '<span class="cmp-comment-avatar">EB</span>' +
          '<div class="cmp-comment-body"><div class="cmp-comment-top">' +
            '<span class="cmp-comment-author">Elijah Bilokur</span>' +
            '<span class="cmp-comment-time">' + esc(stamp) + '</span></div>' +
            '<p class="cmp-comment-text"></p></div>';
        row.querySelector(".cmp-comment-text").textContent = v;
        if (list) list.appendChild(row);
        ta.value = ""; sync();
        V1.toast("Comment posted");
      });
    }
  }

  V1.pages.applicantDetail = { id: "applicantDetail", render: render, wire: wire };
})(window.V1);
