// =====================================================================
//  FLEX WORK V1 · pages/agencies-invite  (IA version: V1)
//  ---------------------------------------------------------------------
//  Agencies → Invite: the "Invite Agencies List". Reuses the Agencies →
//  Active Section card (.agl-card / .agl-head / .agl-table) and the Leads
//  pager footer (.leads-foot / .leads-pagination / .leads-show), and adds
//  the invite-specific bits: a header "Invite Agency" action, Status /
//  Date Sent sort pills, a Status column and a per-row "…" action menu.
//
//  Bespoke legacy components (NOT Everest): see styles-agencies-invite.css.
//  Registers window.V1.pages.agenciesInvite = { render, wire }.
// =====================================================================
(function (V1) {
  "use strict";
  var ico = V1.ico, esc = V1.escapeHtml;

  // Pending agency invitations (page 1 of the production list).
  var INVITES = V1.org().agencies.invite;
  var TOTAL = 24, PAGES = 3;

  // Module-local view state (sort / page size), persists across renders.
  var is = { sort: null, pageSize: 10 };

  // MM/DD/YYYY → sortable number.
  function dateVal(s) {
    var p = String(s).split("/");
    if (p.length !== 3) return 0;
    return parseInt(p[2], 10) * 10000 + parseInt(p[0], 10) * 100 + parseInt(p[1], 10);
  }

  function sortedRows() {
    var rows = INVITES.slice();
    var s = is.sort;
    if (!s) return rows;
    rows.sort(function (a, b) {
      var d = s.key === "sent"
        ? dateVal(a.sent) - dateVal(b.sent)
        : String(a.status).toLowerCase().localeCompare(String(b.status).toLowerCase());
      return s.dir === "asc" ? d : -d;
    });
    return rows;
  }

  function render() {
    var s = is.sort;

    var pill = function (key, label) {
      var on = s && s.key === key;
      var arrow = on ? (s.dir === "asc" ? " ↑" : " ↓") : "";
      return '<button class="agl-pill' + (on ? " is-on" : "") + '" data-invsort="' + key + '">' + label + arrow + '</button>';
    };

    var rows = sortedRows().map(function (r) {
      return '<tr class="inv-row">' +
        '<td class="agl-c-name" title="' + esc(r.name) + '">' + esc(r.name) + '</td>' +
        '<td class="agl-c-contact">' + esc(r.contact) + '</td>' +
        '<td class="agl-c-email"><span class="agl-email">' + esc(r.email) + '</span>' +
          '<button class="agl-copy" data-copy-email="' + esc(r.email) + '" aria-label="Copy email">' + ico("Copy") + '</button></td>' +
        '<td class="agl-c-sent">' + esc(r.sent) + '</td>' +
        '<td class="inv-c-status">' + esc(r.status) + '</td>' +
        '<td class="inv-c-act"><button class="inv-menu" data-invrow="' + esc(r.name) + '" aria-label="Invite actions">' + ico("Ellipsis") + '</button></td>' +
      '</tr>';
    }).join("");

    // pager numbers: 1 2 3
    var nums = [];
    for (var n = 1; n <= PAGES; n++) {
      nums.push('<button class="leads-pg' + (n === 1 ? " is-active" : "") + '" data-page="' + n + '">' + n + '</button>');
    }
    nums = nums.join("");

    var sizes = [10, 25, 50, 100].map(function (n) {
      return '<option value="' + n + '"' + (n === is.pageSize ? " selected" : "") + '>' + n + '</option>';
    }).join("");

    var shown = Math.min(INVITES.length, is.pageSize);

    return V1.crumb([
      { label: "Agencies", act: "noop" },
      { label: "Agency Invites" },
    ]) +
    '<div class="agl-card">' +
      '<div class="agl-head">' +
        '<span class="agl-head-ico">' + ico("EnvelopeOpenText") + '</span>' +
        '<h1 class="agl-title">Invite Agencies List</h1>' +
        '<button class="proto-btn proto-btn--primary cmp-add inv-invite-btn" data-act="invite-agency">' + ico("CirclePlus") + 'Invite Agency</button>' +
      '</div>' +
      '<div class="agl-filters">' +
        pill("status", "Status") +
        pill("sent", "Date Sent") +
      '</div>' +
      '<div class="agl-table-wrap">' +
        '<table class="agl-table inv-table">' +
          '<thead><tr>' +
            '<th class="agl-c-name">Agency Name</th>' +
            '<th class="agl-c-contact">Contact</th>' +
            '<th class="agl-c-email">Email</th>' +
            '<th class="agl-c-sent">Invite Sent</th>' +
            '<th class="inv-c-status">Status</th>' +
            '<th class="inv-c-act"></th>' +
          '</tr></thead>' +
          '<tbody>' + rows + '</tbody>' +
        '</table>' +
      '</div>' +
      '<div class="leads-foot">' +
        '<span class="leads-records">Showing 1 to ' + shown + ' of ' + TOTAL + ' entries</span>' +
        '<div class="leads-pagination">' +
          '<button class="leads-pg-icon is-disabled" data-page="prev" aria-label="Previous page">' + ico("ChevronLeft") + '</button>' +
          nums +
          '<button class="leads-pg-icon" data-page="next" aria-label="Next page">' + ico("ChevronRight") + '</button>' +
        '</div>' +
        '<div class="leads-show">' +
          '<span>Show</span>' +
          '<span class="leads-select"><select class="inv-select-el" aria-label="Entries per page">' + sizes + '</select>' + ico("ChevronDown", "leads-select-chev") + '</span>' +
          '<span>entries</span>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function wire(app) {
    // sort pills — click toggles desc → asc → off
    app.querySelectorAll("[data-invsort]").forEach(function (b) {
      b.addEventListener("click", function () {
        var key = b.getAttribute("data-invsort");
        if (!is.sort || is.sort.key !== key) is.sort = { key: key, dir: "desc" };
        else if (is.sort.dir === "desc") is.sort = { key: key, dir: "asc" };
        else is.sort = null;
        V1.render();
      });
    });

    // copy email
    app.querySelectorAll("[data-copy-email]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        try { navigator.clipboard.writeText(b.getAttribute("data-copy-email")); } catch (er) {}
        V1.toast("Email copied");
      });
    });

    // row click → Invited agency detail (same record template, Invited status)
    app.querySelectorAll(".inv-row").forEach(function (tr) {
      tr.addEventListener("click", function () {
        var name = tr.querySelector(".agl-c-name").textContent.trim();
        var email = tr.querySelector("[data-copy-email]");
        var domain = email ? email.getAttribute("data-copy-email").split("@")[1] : "brightstaffing.com";
        V1.state.agencyDetail = { variant: "invited", name: name, domain: domain };
        V1.state.agencyTab = "detail";
        V1.render();
      });
    });

    // per-row action menu — inert
    app.querySelectorAll("[data-invrow]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        V1.toast("Invite actions aren’t part of this prototype");
      });
    });

    // page size
    var sel = app.querySelector(".inv-select-el");
    if (sel) sel.addEventListener("change", function () { is.pageSize = parseInt(sel.value, 10); V1.render(); });

    // pager numbers / arrows — only page 1 is in this prototype
    app.querySelectorAll("[data-page]").forEach(function (b) {
      b.addEventListener("click", function () {
        var p = b.getAttribute("data-page");
        if (p === "1") return;
        if (b.classList.contains("is-disabled")) return;
        V1.toast("Additional invite pages aren’t part of this prototype");
      });
    });
  }

  V1.pages.agenciesInvite = { id: "agencies-invite", render: render, wire: wire };
})(window.V1);
