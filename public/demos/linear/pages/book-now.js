// =====================================================================
//  FLEX WORK V1 · pages/book-now  (IA version: V1)
//  ---------------------------------------------------------------------
//  Manager role → Book Now. The new-booking form: optional job name,
//  job location (recent locations + live map preview), a dual-month
//  multi-select calendar, primary contact, PDF attachment, travel
//  stipend and the staff requirements grid, ending in Checkout. v0.82.
//
//  Reached from the manager sidebar (Book Now) and from the Dashboard's
//  "Create a New Booking" CTA. Checkout itself is out of scope → toast.
//  Registers window.V1.pages.bookNow = { render, wire }.
// =====================================================================
(function (V1) {
  "use strict";
  var ico = V1.ico, esc = V1.escapeHtml;

  var MONTHS = ["January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"];
  var DOWS = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];

  var POSITIONS = V1.org().bookNow.positions;
  var TIERS = ["Tier 1", "Tier 2", "Tier 3"];
  var MANAGERS = V1.org().bookNow.managers;

  // Recent locations for this client (one in this build) + its map center
  // (185 7th Ave sits at 7th Ave & W 21st St, Chelsea).
  var RECENT = V1.org().bookNow.recent;
  var MAP_LL = V1.org().bookNow.mapLL;

  function newStaff() {
    return { pos: "", tier: "", qty: "1", start: "08:00 AM", latest: "", finish: "12:00 PM", bonus: zeroMoney() };
  }
  function freshForm() {
    var t = new Date();
    var asg = (V1.bnAssignment && V1.bnAssignment.defaults) ? V1.bnAssignment.defaults() : { recur: {}, ui: {} };
    return {
      name: "", nameVisible: false,
      address: "", days: {}, cal: { y: t.getFullYear(), m: t.getMonth() },
      range: { start: "", end: "" },   // Long-Term Assignments: continuous date range
      recur: asg.recur,                // recurrence config (see book-now-assignment.js)
      ui: asg.ui,                      // configurator UI state (open calendar, advanced…)
      manager: MANAGERS[0],
      pdf: null, pdfVisible: true,
      stipend: zeroMoney(),
      staff: [newStaff()],
    };
  }
  var bn = freshForm();
  // Pristine recurrence snapshot, for the "dirty form" check.
  var DEFAULT_RECUR = (V1.bnAssignment && V1.bnAssignment.defaults)
    ? JSON.stringify(V1.bnAssignment.defaults().recur) : null;

  // Anything off the pristine default makes the form "dirty" → Clear Form.
  function isDirty() {
    if (bn.name || bn.nameVisible || bn.address) return true;
    if (Object.keys(bn.days).length) return true;
    if (bn.range && (bn.range.start || bn.range.end)) return true;
    if (DEFAULT_RECUR && JSON.stringify(bn.recur) !== DEFAULT_RECUR) return true;
    if (bn.pdf || !bn.pdfVisible || bn.stipend !== zeroMoney()) return true;
    if (bn.manager !== MANAGERS[0]) return true;
    if (bn.staff.length > 1) return true;
    var d = newStaff(), s = bn.staff[0];
    return Object.keys(d).some(function (k) { return s[k] !== d[k]; });
  }

  function moneyFmt(v) {
    var n = parseFloat(String(v).replace(/[^0-9.\-]/g, ""));
    if (isNaN(n) || n < 0) n = 0;
    return ((V1.csym && V1.csym()) || "$") + n.toFixed(2);
  }
  function zeroMoney() { return ((V1.csym && V1.csym()) || "$") + "0.00"; }

  // ---- Shared fragments -------------------------------------------------
  function card(icon, title, body, extraHead, cls) {
    return '<section class="proto-card proto-card--section bn-card' + (cls ? " " + cls : "") + '" aria-label="' + esc(title) + '">' +
      '<header class="bn-card-head">' + ico(icon, "bn-card-ico") +
        '<h2 class="bn-card-title">' + esc(title) + '</h2>' + (extraHead || "") +
      '</header>' +
      '<div class="bn-card-body">' + body + '</div>' +
    '</section>';
  }
  function checkRow(id, label, checked) {
    return '<label class="bn-check" for="' + id + '">' +
      '<input type="checkbox" id="' + id + '"' + (checked ? " checked" : "") + '>' +
      '<span class="bn-check-box">' + ico("Check") + '</span>' +
      '<span class="bn-check-label">' + esc(label) + '</span>' +
    '</label>';
  }
  // Numbered blue map pin (round head, pointed tail) — matches the V1
  // booking flow's location markers.
  function pinSvg(n) {
    return '<span class="bn-pin" aria-hidden="true">' +
      '<svg viewBox="0 0 24 31" fill="none" xmlns="http://www.w3.org/2000/svg">' +
        '<path d="M12 0.5C5.65 0.5 0.5 5.65 0.5 12c0 4.77 2.92 8.86 7.06 10.6L12 30.5l4.44-7.9C20.58 20.86 23.5 16.77 23.5 12 23.5 5.65 18.35 0.5 12 0.5z" fill="var(--primary-0)"/>' +
        '<text x="12" y="16.6" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="12.5" font-weight="700" fill="#fff">' + n + '</text>' +
      '</svg></span>';
  }

  // ---- Card 1 · What's the job called? -----------------------------------
  function jobNameCard() {
    var clearBtn = '<button class="bn-clear' + (isDirty() ? "" : " is-hidden") + '" data-bn="clear-form" type="button">' +
      ico("CircleX", "bn-clear-ico") + '<span>Clear Form</span></button>';
    var body =
      '<p class="bn-help">Assigning an optional job name can help you easily identify it. For example, name your job by event, concert, client, restaurant, or unique ID.</p>' +
      '<div class="bn-namewrap' + (bn.name ? " has-value" : "") + '">' +
        '<input id="bn-name" class="bn-input bn-input--gray bn-name" type="text" placeholder="Job Name (optional)" value="' + esc(bn.name) + '" autocomplete="off">' +
        '<button class="bn-name-clear" data-bn="name-clear" type="button" aria-label="Clear job name">' + ico("CircleX") + '</button>' +
      '</div>' +
      checkRow("bn-name-vis", "Job name visible to talent", bn.nameVisible);
    return card("Tag", "What’s the job called?", body, clearBtn);
  }

  // ---- Card 2 · Where's the job? -----------------------------------------
  function mapPanel() {
    return '<div class="bn-map">' +
      '<iframe class="bn-map-frame" title="Job location map" loading="lazy" referrerpolicy="no-referrer-when-downgrade" ' +
        'src="https://maps.google.com/maps?ll=' + MAP_LL + '&z=17&output=embed"></iframe>' +
      '<div class="bn-map-pin">' + pinSvg(1) + '</div>' +
      '<div class="bn-map-hint">Drag map to adjust pin location</div>' +
    '</div>';
  }
  function whereCard() {
    var radios = RECENT.map(function (r) {
      var on = bn.address === r;
      return '<label class="bn-radio">' +
        '<input type="radio" name="bn-recent" value="' + esc(r) + '"' + (on ? " checked" : "") + '>' +
        '<span class="bn-radio-dot"></span>' +
        '<span class="bn-radio-label">' + esc(r) + '</span>' +
      '</label>';
    }).join("");
    var hasMap = !!bn.address;
    var body =
      '<div class="bn-where' + (hasMap ? " has-map" : "") + '">' +
        '<div class="bn-where-form">' +
          '<div class="bn-addr-row">' + pinSvg(1) +
            '<input id="bn-address" class="bn-input bn-input--gray bn-addr" type="text" placeholder="Address" value="' + esc(bn.address) + '" autocomplete="off">' +
          '</div>' +
          '<h3 class="bn-subhead">Recent Locations</h3>' +
          '<div class="bn-radio-list">' + radios + '</div>' +
        '</div>' +
        (hasMap ? mapPanel() : "") +
      '</div>';
    return card("Location", "Where’s the job?", body, "", hasMap ? "bn-card--map" : "");
  }

  // ---- Card 3 · When's the job? ------------------------------------------
  function monthCol(y, m) {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var startDow = new Date(y, m, 1).getDay();
    var cells = "";
    for (var i = 0; i < 42; i++) {
      var d = new Date(y, m, 1 - startDow + i);
      var inMonth = d.getMonth() === m;
      var key = d.getFullYear() + "-" + d.getMonth() + "-" + d.getDate();
      var isPast = d < today;
      var isToday = d.getTime() === today.getTime();
      var selectable = inMonth && !isPast;
      var cls = "bn-day" +
        (inMonth ? "" : " is-out") +
        (inMonth && isPast ? " is-past" : "") +
        (isToday && inMonth ? " is-today" : "") +
        (selectable && bn.days[key] ? " is-sel" : "");
      cells += '<button type="button" class="' + cls + '"' +
        (selectable ? ' data-day="' + key + '"' : ' tabindex="-1" aria-hidden="true"') + '>' +
        d.getDate() + '</button>';
    }
    return '<div class="bn-month">' +
      '<div class="bn-month-name">' + MONTHS[m] + " " + y + '</div>' +
      '<div class="bn-month-grid bn-month-grid--head">' +
        DOWS.map(function (w) { return '<span class="bn-dow">' + w + '</span>'; }).join("") +
      '</div>' +
      '<div class="bn-month-grid">' + cells + '</div>' +
    '</div>';
  }
  // Long-Term Assignments flag ON: the rich recurrence configurator
  // (book-now-assignment.js) replaces the multi-select calendar.
  function whenCardRange() {
    return card("CalendarDays", "When’s the job?", V1.bnAssignment.body(bn), V1.bnAssignment.badge(), "bn-card--lt");
  }
  function whenCard() {
    if (V1.flagOn("longTermAssignments")) return whenCardRange();
    var y2 = bn.cal.m === 11 ? bn.cal.y + 1 : bn.cal.y;
    var m2 = (bn.cal.m + 1) % 12;
    var body =
      '<p class="bn-help">You can select one or multiple days for your booking</p>' +
      '<div class="bn-cal">' +
        '<button class="bn-cal-arrow bn-cal-arrow--prev" data-bn="cal-prev" type="button" aria-label="Previous months">' + ico("ChevronLeft") + '</button>' +
        '<button class="bn-cal-arrow bn-cal-arrow--next" data-bn="cal-next" type="button" aria-label="Next months">' + ico("ChevronRight") + '</button>' +
        '<div class="bn-cal-months">' + monthCol(bn.cal.y, bn.cal.m) + monthCol(y2, m2) + '</div>' +
      '</div>';
    return card("CalendarDays", "When’s the job?", body);
  }

  // ---- Card 4 · Who's the primary contact? --------------------------------
  function contactCard() {
    var opts = MANAGERS.map(function (mg) {
      return '<option value="' + esc(mg) + '"' + (mg === bn.manager ? " selected" : "") + '>' + esc(mg) + '</option>';
    }).join("");
    var body =
      '<div class="bn-fieldlabel">Manager</div>' +
      '<div class="bn-selwrap bn-selwrap--wide">' +
        '<select id="bn-manager" class="bn-select" aria-label="Manager">' + opts + '</select>' +
      '</div>';
    return card("UserTie", "Who’s the primary contact?", body);
  }

  // ---- Card 5 · Attach PDF -------------------------------------------------
  function pdfCard() {
    var attach = bn.pdf
      ? '<div class="bn-pdf-chip">' + ico("Paperclip", "bn-pdf-chip-ico") +
          '<span class="bn-pdf-chip-name">' + esc(bn.pdf.name) + '</span>' +
          '<button class="bn-pdf-remove" data-bn="pdf-remove" type="button" aria-label="Remove PDF">' + ico("CircleX") + '</button>' +
        '</div>'
      : '<button class="bn-addlink" data-bn="attach-pdf" type="button">' +
          ico("CirclePlus", "bn-addlink-ico") + '<span>Attach PDF</span></button>';
    var body =
      '<p class="bn-help">Help the Client Support Team understand booking requirements by providing a pdf.</p>' +
      '<input type="file" id="bn-pdf-file" accept="application/pdf,.pdf" hidden>' +
      attach +
      checkRow("bn-pdf-vis", "Make PDF visible to talent", bn.pdfVisible);
    return card("Paperclip", "Attach PDF", body);
  }

  // ---- Card 6 · Travel Stipend? ---------------------------------------------
  function stipendCard() {
    var body = '<input id="bn-stipend" class="bn-input bn-input--gray bn-stipend" type="text" inputmode="decimal" ' +
      'value="' + esc(bn.stipend) + '" aria-label="Travel stipend" autocomplete="off">';
    return card("Pay", "Travel Stipend?", body);
  }

  // ---- Card 7 · What do you need? --------------------------------------------
  function staffLabel(main, sub) {
    return '<div class="bn-stafflabel">' + main + (sub ? ' <span class="bn-stafflabel-sub">' + sub + '</span>' : "") + '</div>';
  }
  function selCell(field, row, value, options, label) {
    var opts = '<option value=""' + (value ? "" : " selected") + '></option>' + options.map(function (o) {
      return '<option value="' + esc(o) + '"' + (o === value ? " selected" : "") + '>' + esc(o) + '</option>';
    }).join("");
    return '<div class="bn-selwrap">' +
      '<select class="bn-select" data-sf="' + field + '" data-row="' + row + '" aria-label="' + label + '">' + opts + '</select>' +
    '</div>';
  }
  function timeCell(field, row, value, label) {
    return '<div class="bn-timewrap">' +
      '<input class="bn-input bn-time" type="text" data-sf="' + field + '" data-row="' + row + '" value="' + esc(value) + '" ' +
        'placeholder="Select time" aria-label="' + label + '" autocomplete="off">' +
      '<i class="far fa-clock bn-time-ico" aria-hidden="true"></i>' +
    '</div>';
  }
  function staffRow(s, i) {
    return selCell("pos", i, s.pos, POSITIONS, "Position") +
      selCell("tier", i, s.tier, TIERS, "Tier") +
      '<input class="bn-input bn-qty" type="text" inputmode="numeric" data-sf="qty" data-row="' + i + '" value="' + esc(s.qty) + '" aria-label="How many">' +
      timeCell("start", i, s.start, "Start time") +
      timeCell("latest", i, s.latest, "Latest start") +
      timeCell("finish", i, s.finish, "Finish time") +
      '<input class="bn-input bn-bonus" type="text" inputmode="decimal" data-sf="bonus" data-row="' + i + '" value="' + esc(s.bonus) + '" aria-label="Bonus">' +
      (i > 0
        ? '<button class="bn-staff-remove" data-bn="staff-remove" data-row="' + i + '" type="button" aria-label="Remove staff row">' + ico("CircleX") + '</button>'
        : '<span class="bn-staff-spacer" aria-hidden="true"></span>');
  }
  function needCard() {
    var tz = "(" + ((V1.org().spine || {}).tz || "EDT") + ")";
    var body =
      '<div class="bn-staff-scroll"><div class="bn-staff-grid">' +
        staffLabel("Position") + staffLabel("Tier") + staffLabel("How Many") +
        staffLabel("Start Time", tz) +
        staffLabel("Latest Start", tz) +
        staffLabel("Finish Time", tz) + staffLabel("Bonus") +
        '<span class="bn-staff-spacer" aria-hidden="true"></span>' +
        bn.staff.map(staffRow).join("") +
      '</div></div>' +
      '<button class="bn-addlink bn-addlink--staff" data-bn="add-staff" type="button">' +
        ico("CirclePlus", "bn-addlink-ico") + '<span>Add more staff</span></button>';
    return card("Employees", "What do you need?", body);
  }

  // ---- Page ---------------------------------------------------------------
  function render() {
    return '<div class="bn-page" data-screen-label="Manager · Book Now">' +
      V1.crumb([{ label: "New Booking" }]) +
      jobNameCard() +
      whereCard() +
      whenCard() +
      contactCard() +
      pdfCard() +
      stipendCard() +
      needCard() +
      '<button class="proto-btn proto-btn--primary bn-checkout" data-bn="checkout" type="button">Checkout</button>' +
    '</div>';
  }

  // ---- Wiring ---------------------------------------------------------------
  function wire(root) {
    // Re-render while preserving the window scroll position (the form is
    // tall; a mid-page change shouldn't bounce the user back to the top).
    function rr() {
      var y = window.scrollY || document.documentElement.scrollTop || 0;
      V1.render();
      window.scrollTo(0, y);
    }
    function syncClear() {
      var b = root.querySelector('[data-bn="clear-form"]');
      if (b) b.classList.toggle("is-hidden", !isDirty());
    }

    // Job name — live × toggle without a re-render.
    var nameEl = root.querySelector("#bn-name");
    if (nameEl) nameEl.addEventListener("input", function () {
      bn.name = nameEl.value;
      nameEl.closest(".bn-namewrap").classList.toggle("has-value", !!nameEl.value);
      syncClear();
    });

    // Checkboxes.
    var nameVis = root.querySelector("#bn-name-vis");
    if (nameVis) nameVis.addEventListener("change", function () { bn.nameVisible = nameVis.checked; syncClear(); });
    var pdfVis = root.querySelector("#bn-pdf-vis");
    if (pdfVis) pdfVis.addEventListener("change", function () { bn.pdfVisible = pdfVis.checked; syncClear(); });

    // Address — commit on Enter / blur; recent-location radios commit at once.
    var addrEl = root.querySelector("#bn-address");
    function commitAddress() {
      var v = addrEl.value.trim();
      if (v === bn.address) return;
      bn.address = v;
      rr();
    }
    if (addrEl) {
      addrEl.addEventListener("keydown", function (e) { if (e.key === "Enter") commitAddress(); });
      addrEl.addEventListener("blur", commitAddress);
    }
    root.querySelectorAll('input[name="bn-recent"]').forEach(function (r) {
      r.addEventListener("change", function () {
        if (r.checked) { bn.address = r.value; rr(); }
      });
    });

    // Calendar — month paging re-renders; day toggles flip in place.
    root.querySelectorAll("[data-day]").forEach(function (b) {
      b.addEventListener("click", function () {
        var key = b.getAttribute("data-day");
        if (bn.days[key]) delete bn.days[key];
        else bn.days[key] = true;
        b.classList.toggle("is-sel", !!bn.days[key]);
        syncClear();
      });
    });

    // Long-term assignment configurator (Long-Term Assignments flag).
    if (V1.flagOn("longTermAssignments") && V1.bnAssignment) V1.bnAssignment.wire(root, bn, rr);

    // Manager select.
    var mgrEl = root.querySelector("#bn-manager");
    if (mgrEl) mgrEl.addEventListener("change", function () { bn.manager = mgrEl.value; syncClear(); });

    // Attach PDF — real file picker, PDF only.
    var fileEl = root.querySelector("#bn-pdf-file");
    if (fileEl) fileEl.addEventListener("change", function () {
      var f = fileEl.files && fileEl.files[0];
      if (!f) return;
      bn.pdf = { name: f.name };
      rr();
    });

    // Travel stipend — format to $X.XX on blur.
    var stEl = root.querySelector("#bn-stipend");
    if (stEl) {
      stEl.addEventListener("input", function () { bn.stipend = stEl.value; syncClear(); });
      stEl.addEventListener("blur", function () {
        bn.stipend = moneyFmt(stEl.value);
        stEl.value = bn.stipend;
        syncClear();
      });
    }

    // Staff grid fields.
    root.querySelectorAll("[data-sf]").forEach(function (el) {
      var f = el.getAttribute("data-sf");
      var i = parseInt(el.getAttribute("data-row"), 10);
      var evt = el.tagName === "SELECT" ? "change" : "input";
      el.addEventListener(evt, function () {
        if (bn.staff[i]) bn.staff[i][f] = el.value;
        syncClear();
      });
      if (f === "bonus") el.addEventListener("blur", function () {
        if (!bn.staff[i]) return;
        bn.staff[i].bonus = moneyFmt(el.value);
        el.value = bn.staff[i].bonus;
      });
    });

    // Delegated page actions.
    root.querySelectorAll("[data-bn]").forEach(function (b) {
      b.addEventListener("click", function () {
        var a = b.getAttribute("data-bn");
        switch (a) {
          case "name-clear":
            bn.name = "";
            if (nameEl) {
              nameEl.value = "";
              nameEl.closest(".bn-namewrap").classList.remove("has-value");
              nameEl.focus();
            }
            syncClear();
            break;
          case "cal-prev":
            bn.cal.m -= 1;
            if (bn.cal.m < 0) { bn.cal.m = 11; bn.cal.y -= 1; }
            rr();
            break;
          case "cal-next":
            bn.cal.m += 1;
            if (bn.cal.m > 11) { bn.cal.m = 0; bn.cal.y += 1; }
            rr();
            break;
          case "attach-pdf":
            if (fileEl) fileEl.click();
            break;
          case "pdf-remove":
            bn.pdf = null;
            rr();
            break;
          case "add-staff":
            bn.staff.push(newStaff());
            rr();
            break;
          case "staff-remove":
            bn.staff.splice(parseInt(b.getAttribute("data-row"), 10), 1);
            rr();
            break;
          case "clear-form":
            bn = freshForm();
            rr();
            V1.toast("Form cleared");
            break;
          case "checkout": {
            // The Checkout step needs a location, at least one day and at
            // least one position before it can summarise the booking.
            var missing = [];
            if (!bn.address) missing.push("a location");
            if (V1.flagOn("longTermAssignments")) {
              if (!bn.range.start) missing.push("a start date");
              else if (!V1.bnAssignment || !V1.bnAssignment.expand(bn).length) missing.push("a valid end date or recurrence");
            } else if (!Object.keys(bn.days).length) {
              missing.push("at least one day");
            }
            if (!bn.staff.some(function (s) { return s.pos; })) missing.push("a position");
            if (missing.length) {
              V1.toast("Add " + missing.join(", ") + " to check out");
              break;
            }
            V1.state.view = "m-checkout";
            V1.render();
            window.scrollTo(0, 0);
            break;
          }
          default: break;
        }
      });
    });
  }

  // Close the date-picker popover on any click outside a date field
  // (Long-Term Assignments configurator). Bound ONCE so it survives the
  // per-render re-wire, like the account menu in app.js.
  document.addEventListener("click", function (e) {
    if (!bn.ui || !bn.ui.openCal) return;
    if (V1.state.role !== "manager" || V1.state.view !== "m-booknow") return;
    if (e.target.closest && e.target.closest(".bn-datefield")) return;
    bn.ui.openCal = null;
    V1.render();
  });

  V1.pages.bookNow = { render: render, wire: wire };
  // The Checkout step reads the live form and resets it after confirming.
  V1.pages.bookNow.getForm = function () { return bn; };
  V1.pages.bookNow.resetForm = function () { bn = freshForm(); };
})(window.V1);
