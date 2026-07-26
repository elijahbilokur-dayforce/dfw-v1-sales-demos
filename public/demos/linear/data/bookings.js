// =====================================================================
//  FLEX WORK V1 · data/bookings  (persistent booking records)
//  ---------------------------------------------------------------------
//  The cross-role booking store. Bookings the manager confirms in the
//  Book Now flow are saved here (localStorage, keyed per org) so they
//  survive reloads and can be read by every surface — today the manager's
//  My Staffing lists + dashboard calendar; later the Admin jobs tables,
//  the Agency view and the Worker app will read the same records.
//
//  Record shape (written by pages/book-now-checkout.js):
//    { id, org, createdAt, name, unit, address, timezone, manager,
//      bookedBy, dates: ["YYYY-MM-DD", …], staff: [{ pos, tier, qty,
//      start, finish }], headcount, shifts, agencies: [name…],
//      workers: [name…], subtotal, filled }
//
//  API — window.V1.bookings:
//    all()          → active org's records, newest first
//    add(rec)       → stamp id/org/createdAt, persist, return rec
//    remove(id)     → delete a record
//    windowOf(rec)  → "past" | "active" | "future" (vs the real today)
//    byWindow(win)  → all() filtered to one lifecycle window
//
//  Loaded after data/store.js (needs V1.activeOrgId), before the pages.
// =====================================================================
(function (V1) {
  "use strict";

  var KEY = "flexwork-v1-bookings";

  function readAll() {
    try {
      var obj = JSON.parse(localStorage.getItem(KEY) || "{}");
      return (obj && typeof obj === "object") ? obj : {};
    } catch (e) { return {}; }
  }
  function writeAll(db) {
    try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {}
  }
  function orgId() { return V1.activeOrgId || "default"; }

  // "YYYY-MM-DD" → local-midnight timestamp.
  function dayTs(iso) {
    var p = String(iso).split("-");
    return new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10)).getTime();
  }
  function todayTs() {
    var t = new Date();
    return new Date(t.getFullYear(), t.getMonth(), t.getDate()).getTime();
  }

  V1.bookings = {
    all: function () {
      var list = readAll()[orgId()] || [];
      return list.slice().sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
    },

    add: function (rec) {
      var db = readAll(), id = orgId();
      rec.id = rec.id || "BK-" + Date.now().toString(36).toUpperCase();
      rec.org = id;
      rec.createdAt = Date.now();
      (db[id] = db[id] || []).push(rec);
      writeAll(db);
      return rec;
    },

    remove: function (bookingId) {
      var db = readAll(), id = orgId();
      db[id] = (db[id] || []).filter(function (r) { return r.id !== bookingId; });
      writeAll(db);
    },

    // Lifecycle window vs the real calendar: entirely before today →
    // past; spanning / including today → active; else → future.
    windowOf: function (rec) {
      var ds = (rec.dates || []).map(dayTs).sort(function (a, b) { return a - b; });
      if (!ds.length) return "future";
      var today = todayTs();
      if (ds[ds.length - 1] < today) return "past";
      if (ds[0] > today) return "future";
      return "active";
    },

    byWindow: function (win) {
      return V1.bookings.all().filter(function (r) { return V1.bookings.windowOf(r) === win; });
    },
  };
})(window.V1);
