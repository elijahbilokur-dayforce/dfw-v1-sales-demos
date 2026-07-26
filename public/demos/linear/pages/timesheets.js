// =====================================================================
//  FLEX WORK V1 · pages/timesheets  (IA version: V1)
//  ---------------------------------------------------------------------
//  The Timesheets area: two collapsible DS Section cards — "Open
//  Timesheets" (un-resolved shifts awaiting hour/break approval) and
//  "Past Timesheets" (resolved, billed shifts). Open Timesheets rows
//  expand (Jobs-style +/−) into Pending / Resolved sub-sections whose
//  individual records carry a ••• actions menu (Approve / Deny / Edit /
//  Go To Job). Rebuilt 1:1 from the supplied screenshots on Flex Work
//  V1 components (Gilroy + Helvetica, Dayforce Blue, cool-gray
//  neutrals). Styling in styles-timesheets.css.
//
//  Registers window.V1.pages.timesheets = { render, wire }.
// =====================================================================
(function (V1) {
  "use strict";
  var ico = V1.ico, esc = V1.escapeHtml, toast = V1.toast;

  // ============================================================
  //  Data — Open Timesheets (awaiting resolution)
  //  Each booking (unit + job date) expands into Pending and
  //  Resolved sub-sections of individual talent records; sections
  //  with no records don't render. The first booking ships
  //  expanded, matching the source view.
  // ============================================================
  var OPEN = V1.org().timesheets.open;

  // ============================================================
  //  Data — Past Timesheets (resolved + billed)
  // ============================================================
  var PAST = V1.org().timesheets.past;

  // ••• actions per record state.
  var MENU_ITEMS = {
    pending:  ["Approve", "Deny", "Edit", "Go To Job"],
    resolved: ["Edit", "Go To Job"],
  };

  // ============================================================
  //  Fragments
  // ============================================================
  // DS Table header cell — .fw-th label (+ optional .fw-sort glyph),
  // matching Jobs / Clients / Leads / Agencies.
  function th(label, cls, sortable) {
    return '<th class="' + (cls || "") + (sortable ? " is-sortable" : "") + '">' +
      '<span class="fw-th"><span class="fw-th-label">' + esc(label) + '</span>' +
      (sortable ? ico("Sort", "fw-sort") : "") + '</span></th>';
  }

  // Checkbox cell. `cascade` marks a parent/group checkbox that selects
  // every record beneath it.
  function checkCell(cascade, label) {
    return '<td class="ts-c-check"><label class="ts-check"><input type="checkbox"' +
      (cascade ? ' data-ts-cascade="' + cascade + '"' : "") +
      ' aria-label="' + esc(label || "Select timesheet") + '" /><span class="ts-check__box"></span></label></td>';
  }

  // Live +/− expander (Open Timesheets) — same vocabulary as Jobs.
  function expander(id, open) {
    return '<button class="ts-expand" data-ts-expand="' + id + '" aria-expanded="' + (open ? "true" : "false") + '"' +
      ' aria-label="Toggle timesheet breakdown">' + ico(open ? "Minus" : "Plus") + '</button>';
  }

  // Inert + marker (Past Timesheets) — breakdown isn't part of this view.
  function expandStub() {
    return '<button class="ts-expand" data-stub="Timesheet breakdown" aria-label="Expand timesheet">' + ico("Plus") + '</button>';
  }

  // Single-page footer — records left, page-size select right. No
  // pagination chrome when everything fits on one page (DS pattern).
  function footer(section, shown, total) {
    return '<div class="fw-table__footer ts-foot">' +
        '<span class="fw-table__records">Showing 1 to ' + shown + ' of ' + total + ' entries</span>' +
        '<div class="fw-table__show">' +
          '<span>Show</span>' +
          '<span class="fw-select ts-select" data-ts-pagesize="' + section + '" tabindex="0" role="button">10' + ico("ChevronDown") + '</span>' +
          '<span>entries</span>' +
        '</div>' +
      '</div>';
  }

  // Collapsible section card with a calendar header + chevron.
  function section(id, title, collapsed, bodyHtml) {
    return '<section class="ts-section' + (collapsed ? " is-collapsed" : "") + '" data-ts-card="' + id + '">' +
        '<button class="ts-section__header" data-ts-toggle="' + id + '" aria-expanded="' + (collapsed ? "false" : "true") + '">' +
          '<span class="ts-section__icon">' + ico("Calendar") + '</span>' +
          '<h1 class="ts-section__title">' + esc(title) + '</h1>' +
          '<span class="ts-section__chev proto-ico" data-icon="' + (collapsed ? "ChevronDown" : "ChevronUp") + '" aria-hidden="true"></span>' +
        '</button>' +
        '<div class="ts-section__body">' + bodyHtml + '</div>' +
      '</section>';
  }

  // ============================================================
  //  Open Timesheets table
  // ============================================================
  // Row anatomy (10 cells): check · marker · Unit · Talent · Job Date ·
  // Requested Hours · Requested Break · Bill · Requested By · ••• menu.
  // data-ts-anc lists the row's expandable ancestors (space-separated);
  // a row is visible only while every ancestor is open.

  function blank(cls) { return '<td class="' + cls + '"></td>'; }

  // Parent booking row — Unit + Job Date only.
  function parentRow(r, gid, open) {
    return '<tr class="ts-row ts-row--parent" data-ts-row>' +
      checkCell(gid, "Select all records for " + r.unit) +
      '<td class="ts-c-marker">' + expander(gid, open) + '</td>' +
      '<td class="ts-c-unit"><span class="ts-cell-unit">' + esc(r.unit) + '</span></td>' +
      blank("ts-c-talent") +
      '<td class="ts-c-date">' + esc(r.date) + '</td>' +
      blank("ts-c-hours") + blank("ts-c-num") + blank("ts-c-bill") + blank("ts-c-by") +
      blank("ts-c-menu") +
    '</tr>';
  }

  // Sub-section row — "Pending" / "Resolved" label with its own expander.
  function groupRow(label, gid, sid, visible) {
    return '<tr class="ts-row ts-row--group" data-ts-anc="' + gid + '"' + (visible ? "" : " hidden") + '>' +
      checkCell(sid, "Select all " + label.toLowerCase() + " records") +
      '<td class="ts-c-marker">' + expander(sid, true) + '</td>' +
      '<td class="ts-c-unit"><span class="ts-cell-group">' + esc(label) + '</span></td>' +
      blank("ts-c-talent") + blank("ts-c-date") +
      blank("ts-c-hours") + blank("ts-c-num") + blank("ts-c-bill") + blank("ts-c-by") +
      blank("ts-c-menu") +
    '</tr>';
  }

  // Individual talent record row — full data + ••• actions menu.
  function recordRow(rec, gid, sid, kind, visible) {
    return '<tr class="ts-row ts-row--record" data-ts-row data-ts-anc="' + gid + " " + sid + '"' + (visible ? "" : " hidden") + '>' +
      checkCell(null) +
      blank("ts-c-marker") +
      blank("ts-c-unit") +
      '<td class="ts-c-talent">' + esc(rec.talent) + '</td>' +
      '<td class="ts-c-date">' + esc(rec.date) + '</td>' +
      '<td class="ts-c-hours">' + esc(rec.hours) + '</td>' +
      '<td class="ts-c-num">' + esc(rec.brk) + '</td>' +
      '<td class="ts-c-bill">' + esc(rec.bill) + '</td>' +
      '<td class="ts-c-by">' + esc(rec.by) + '</td>' +
      '<td class="ts-c-menu"><button class="ts-menu-btn" data-ts-menu="' + kind + '" aria-label="Record actions" aria-haspopup="true">' + ico("Ellipsis") + '</button></td>' +
    '</tr>';
  }

  function renderOpen() {
    var head = '<tr>' +
      '<th class="ts-c-check"><label class="ts-check"><input type="checkbox" data-ts-selectall aria-label="Select all open timesheets" /><span class="ts-check__box"></span></label></th>' +
      '<th class="ts-c-marker"></th>' +
      th("Unit", "ts-c-unit") +
      th("Talent", "ts-c-talent") +
      th("Job Date", "ts-c-date") +
      th("Requested Hours", "ts-c-hours") +
      th("Requested Break", "ts-c-num") +
      th("Bill", "ts-c-bill") +
      th("Requested By", "ts-c-by") +
      '<th class="ts-c-menu"></th>' +
    '</tr>';

    var body = OPEN.map(function (r, i) {
      var gid = "ts-g" + i, open = !!r.open;
      var rows = parentRow(r, gid, open);
      [["pending", "Pending"], ["resolved", "Resolved"]].forEach(function (g) {
        var recs = r[g[0]];
        if (!recs || !recs.length) return;
        var sid = gid + "-" + g[0];
        rows += groupRow(g[1], gid, sid, open);
        recs.forEach(function (rec) { rows += recordRow(rec, gid, sid, g[0], open); });
      });
      return rows;
    }).join("");

    return '<div class="ts-table-wrap"><table class="ts-table"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>' +
      footer("open", OPEN.length, OPEN.length);
  }

  // ============================================================
  //  Past Timesheets table
  // ============================================================
  function renderPast() {
    var head = '<tr>' +
      '<th class="ts-c-marker"></th>' +
      th("Unit", "ts-c-unit", true) +
      th("Talent", "ts-c-talent") +
      th("Job Date", "ts-c-date", true) +
      th("Approved Hours", "ts-c-num") +
      th("Approved Break", "ts-c-num") +
      th("Bill", "ts-c-bill", true) +
      th("Status", "ts-c-status") +
      th("Resolved Date", "ts-c-rdate", true) +
      th("Resolved By", "ts-c-rby") +
    '</tr>';

    var body = PAST.map(function (r) {
      return '<tr class="ts-row" data-ts-row>' +
        '<td class="ts-c-marker">' + expandStub() + '</td>' +
        '<td class="ts-c-unit"><span class="ts-cell-unit">' + esc(r.unit) + '</span></td>' +
        '<td class="ts-c-talent"></td>' +
        '<td class="ts-c-date">' + esc(r.date) + '</td>' +
        '<td class="ts-c-num"></td>' +
        '<td class="ts-c-num"></td>' +
        '<td class="ts-c-bill">' + esc(r.bill) + '</td>' +
        '<td class="ts-c-status"><span class="ts-status ts-status--resolved">' + esc(r.status) + '</span></td>' +
        '<td class="ts-c-rdate">' + esc(r.resolvedDate) + '</td>' +
        '<td class="ts-c-rby">' + esc(r.resolvedBy) + '</td>' +
      '</tr>';
    }).join("");

    return '<div class="ts-table-wrap"><table class="ts-table ts-table--zebra"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>' +
      footer("past", PAST.length, 1284);
  }

  // ============================================================
  //  Render + wire
  // ============================================================
  function render() {
    var st = V1.state.timesheets || (V1.state.timesheets = { open: true, past: false });
    return V1.crumb([{ label: "Timesheets" }]) +
      '<div class="ts-page">' +
        section("open", "Open Timesheets", !st.open, renderOpen()) +
        section("past", "Past Timesheets", !st.past, renderPast()) +
      '</div>';
  }

  function wire(app) {
    var st = V1.state.timesheets || (V1.state.timesheets = { open: true, past: false });

    // ------------------------------------------------------------
    //  ••• actions menu — one floating popover at a time, anchored
    //  inside the section card (position: relative) so it scrolls
    //  with the page; flips above the button near the card edge.
    // ------------------------------------------------------------
    var menuEl = null, menuOpener = null;
    function closeMenu() {
      if (!menuEl) return;
      menuEl.remove();
      menuEl = null;
      if (menuOpener) {
        var tr = menuOpener.closest("tr");
        if (tr) tr.classList.remove("is-menu-open");
        menuOpener = null;
      }
    }
    function openMenu(btn) {
      closeMenu();
      var kind = btn.getAttribute("data-ts-menu");
      var sec = btn.closest(".ts-section");
      if (!sec) return;
      menuEl = document.createElement("div");
      menuEl.className = "ts-menu";
      menuEl.setAttribute("role", "menu");
      menuEl.innerHTML = (MENU_ITEMS[kind] || MENU_ITEMS.pending).map(function (l) {
        return '<button class="ts-menu__item" role="menuitem" data-ts-act="' + esc(l) + '">' + esc(l) + '</button>';
      }).join("");
      menuEl.addEventListener("click", function (e) {
        e.stopPropagation();
        var item = e.target.closest("[data-ts-act]");
        if (!item) return;
        toast(item.getAttribute("data-ts-act") + " isn’t part of this prototype");
        closeMenu();
      });
      sec.appendChild(menuEl);
      var br = btn.getBoundingClientRect(), sr = sec.getBoundingClientRect();
      var w = menuEl.offsetWidth, h = menuEl.offsetHeight;
      var left = br.left - sr.left + br.width / 2 + 26 - w;
      var top = br.bottom - sr.top + 12;
      if (top + h > sec.offsetHeight - 6) {
        top = br.top - sr.top - h - 12;
        menuEl.classList.add("is-up");
      }
      menuEl.style.left = Math.max(8, left) + "px";
      menuEl.style.top = top + "px";
      menuOpener = btn;
      var tr = btn.closest("tr");
      if (tr) tr.classList.add("is-menu-open");
    }
    // One document-level click-away listener for the whole session.
    if (!V1._tsMenuDocBound) {
      V1._tsMenuDocBound = true;
      document.addEventListener("click", function () {
        if (V1._tsMenuClose) V1._tsMenuClose();
      });
    }
    V1._tsMenuClose = closeMenu;

    app.querySelectorAll("[data-ts-menu]").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        if (menuOpener === btn) { closeMenu(); return; }
        openMenu(btn);
      });
    });

    // ------------------------------------------------------------
    //  Expand / collapse — bookings into Pending / Resolved groups,
    //  groups into their records. A row shows only while every
    //  expandable ancestor listed in data-ts-anc is open.
    // ------------------------------------------------------------
    var openMap = {};
    app.querySelectorAll("[data-ts-expand]").forEach(function (btn) {
      openMap[btn.getAttribute("data-ts-expand")] = btn.getAttribute("aria-expanded") === "true";
    });
    function refreshRows() {
      app.querySelectorAll("[data-ts-anc]").forEach(function (tr) {
        var visible = tr.getAttribute("data-ts-anc").split(" ").every(function (id) { return openMap[id]; });
        tr.hidden = !visible;
      });
    }
    app.querySelectorAll("[data-ts-expand]").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        closeMenu();
        var id = btn.getAttribute("data-ts-expand");
        var open = !openMap[id];
        openMap[id] = open;
        btn.setAttribute("aria-expanded", open ? "true" : "false");
        var glyph = btn.querySelector(".proto-fa");
        if (glyph) glyph.textContent = open ? V1.FA.Minus : V1.FA.Plus;
        refreshRows();
      });
    });

    // Collapse / expand a section in place (animation-friendly, persists state).
    app.querySelectorAll("[data-ts-toggle]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        closeMenu();
        var id = btn.getAttribute("data-ts-toggle");
        var card = btn.closest(".ts-section");
        if (!card) return;
        var collapsed = card.classList.toggle("is-collapsed");
        st[id] = !collapsed;
        btn.setAttribute("aria-expanded", collapsed ? "false" : "true");
        var chev = btn.querySelector(".ts-section__chev");
        if (chev) {
          chev.setAttribute("data-icon", collapsed ? "ChevronDown" : "ChevronUp");
          chev.removeAttribute("data-filled");
          chev.innerHTML = "";
          V1.fillIcons(card);
        }
      });
    });

    // Select-all header checkbox → toggle every row checkbox in that table.
    app.querySelectorAll("[data-ts-selectall]").forEach(function (master) {
      master.addEventListener("click", function (e) {
        e.stopPropagation();
        var table = master.closest("table");
        if (!table) return;
        table.querySelectorAll("tbody .ts-check input").forEach(function (cb) { cb.checked = master.checked; });
      });
    });

    // Booking / group checkbox → cascade to every record beneath it.
    app.querySelectorAll("[data-ts-cascade]").forEach(function (cb) {
      cb.addEventListener("click", function (e) {
        e.stopPropagation();
        var id = cb.getAttribute("data-ts-cascade");
        app.querySelectorAll('[data-ts-anc~="' + id + '"] .ts-check input').forEach(function (c) {
          c.checked = cb.checked;
        });
      });
    });

    // Horizontal table scroll detaches the popover from its button — close it.
    app.querySelectorAll(".ts-table-wrap").forEach(function (wrap) {
      wrap.addEventListener("scroll", closeMenu);
    });

    // Page-size selects — inert chrome.
    app.querySelectorAll("[data-ts-pagesize]").forEach(function (s) {
      s.addEventListener("click", function () {
        toast("Changing the page size isn’t part of this prototype");
      });
    });

    // Row click → detail (inert); let the +/checkbox/menu controls answer.
    app.querySelectorAll("[data-ts-row]").forEach(function (tr) {
      tr.addEventListener("click", function (e) {
        if (e.target.closest("[data-stub],[data-ts-expand],[data-ts-menu]") || e.target.closest(".ts-check")) return;
        toast("Timesheet detail isn’t part of this prototype");
      });
    });
  }

  V1.pages.timesheets = { id: "timesheets", render: render, wire: wire };
})(window.V1);
