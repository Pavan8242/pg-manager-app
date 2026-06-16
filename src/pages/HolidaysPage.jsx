import React, { useState, useMemo, useRef } from "react";
import { DB } from "../db.js";
import { haptic } from "../utils/haptics.js";
import { HOLIDAY_TYPES } from "../constants.js";
import { SearchSvg } from "../components/Icons.jsx";
import { Empty } from "../components/UI.jsx";

/* ── Offline-bundled national holidays (no internet needed) ── */
const NATIONAL_HOLIDAYS = [
  { name: "New Year's Day",           startDate: "2024-01-01", endDate: "2024-01-01", type: "National" },
  { name: "Republic Day",             startDate: "2024-01-26", endDate: "2024-01-26", type: "National" },
  { name: "Holi",                     startDate: "2024-03-25", endDate: "2024-03-25", type: "National" },
  { name: "Good Friday",              startDate: "2024-03-29", endDate: "2024-03-29", type: "National" },
  { name: "Dr. Ambedkar Jayanti",     startDate: "2024-04-14", endDate: "2024-04-14", type: "National" },
  { name: "Ram Navami",               startDate: "2024-04-17", endDate: "2024-04-17", type: "National" },
  { name: "Mahavir Jayanti",          startDate: "2024-04-21", endDate: "2024-04-21", type: "National" },
  { name: "Buddha Purnima",           startDate: "2024-05-23", endDate: "2024-05-23", type: "National" },
  { name: "Eid ul-Adha (Bakrid)",     startDate: "2024-06-17", endDate: "2024-06-17", type: "National" },
  { name: "Independence Day",         startDate: "2024-08-15", endDate: "2024-08-15", type: "National" },
  { name: "Gandhi Jayanti",           startDate: "2024-10-02", endDate: "2024-10-02", type: "National" },
  { name: "Dussehra",                 startDate: "2024-10-12", endDate: "2024-10-12", type: "National" },
  { name: "Diwali",                   startDate: "2024-11-01", endDate: "2024-11-01", type: "National" },
  { name: "Guru Nanak Jayanti",       startDate: "2024-11-15", endDate: "2024-11-15", type: "National" },
  { name: "Christmas",                startDate: "2024-12-25", endDate: "2024-12-25", type: "National" },
  { name: "New Year's Day",           startDate: "2025-01-01", endDate: "2025-01-01", type: "National" },
  { name: "Makar Sankranti / Pongal", startDate: "2025-01-14", endDate: "2025-01-14", type: "National" },
  { name: "Republic Day",             startDate: "2025-01-26", endDate: "2025-01-26", type: "National" },
  { name: "Maha Shivratri",           startDate: "2025-02-26", endDate: "2025-02-26", type: "National" },
  { name: "Holi",                     startDate: "2025-03-14", endDate: "2025-03-14", type: "National" },
  { name: "Eid ul-Fitr",              startDate: "2025-03-31", endDate: "2025-03-31", type: "National" },
  { name: "Ram Navami",               startDate: "2025-04-06", endDate: "2025-04-06", type: "National" },
  { name: "Mahavir Jayanti",          startDate: "2025-04-10", endDate: "2025-04-10", type: "National" },
  { name: "Dr. Ambedkar Jayanti",     startDate: "2025-04-14", endDate: "2025-04-14", type: "National" },
  { name: "Good Friday",              startDate: "2025-04-18", endDate: "2025-04-18", type: "National" },
  { name: "Buddha Purnima",           startDate: "2025-05-12", endDate: "2025-05-12", type: "National" },
  { name: "Eid ul-Adha (Bakrid)",     startDate: "2025-06-07", endDate: "2025-06-07", type: "National" },
  { name: "Independence Day",         startDate: "2025-08-15", endDate: "2025-08-15", type: "National" },
  { name: "Janmashtami",              startDate: "2025-08-16", endDate: "2025-08-16", type: "National" },
  { name: "Gandhi Jayanti",           startDate: "2025-10-02", endDate: "2025-10-02", type: "National" },
  { name: "Dussehra (Vijayadashami)", startDate: "2025-10-02", endDate: "2025-10-02", type: "National" },
  { name: "Diwali",                   startDate: "2025-10-20", endDate: "2025-10-20", type: "National" },
  { name: "Guru Nanak Jayanti",       startDate: "2025-11-05", endDate: "2025-11-05", type: "National" },
  { name: "Christmas",                startDate: "2025-12-25", endDate: "2025-12-25", type: "National" },
  { name: "New Year's Day",           startDate: "2026-01-01", endDate: "2026-01-01", type: "National" },
  { name: "Republic Day",             startDate: "2026-01-26", endDate: "2026-01-26", type: "National" },
  { name: "Maha Shivratri",           startDate: "2026-02-26", endDate: "2026-02-26", type: "National" },
  { name: "Holi",                     startDate: "2026-03-04", endDate: "2026-03-04", type: "National" },
  { name: "Good Friday",              startDate: "2026-04-03", endDate: "2026-04-03", type: "National" },
  { name: "Dr. Ambedkar Jayanti",     startDate: "2026-04-14", endDate: "2026-04-14", type: "National" },
  { name: "Independence Day",         startDate: "2026-08-15", endDate: "2026-08-15", type: "National" },
  { name: "Gandhi Jayanti",           startDate: "2026-10-02", endDate: "2026-10-02", type: "National" },
  { name: "Diwali",                   startDate: "2026-10-09", endDate: "2026-10-09", type: "National" },
  { name: "Christmas",                startDate: "2026-12-25", endDate: "2026-12-25", type: "National" },
];

/* ── Colour per holiday type — used for calendar cell fills ── */
const TYPE_FILL = {
  National: { bg: "#1565c0",  text: "#fff",    dot: "#1565c0"  },
  Regional: { bg: "#e65100",  text: "#fff",    dot: "#e65100"  },
  State:    { bg: "#e65100",  text: "#fff",    dot: "#e65100"  },
  School:   { bg: "#2e7d32",  text: "#fff",    dot: "#2e7d32"  },
  Other:    { bg: "#546e7a",  text: "#fff",    dot: "#546e7a"  },
};
const TYPE_COLORS = {
  National: "badge-blue", Regional: "badge-orange",
  State: "badge-orange",  School: "badge-green", Other: "badge-gray",
};

/* ── Helpers ── */
function normalise(h) {
  return { ...h, startDate: h.startDate || h.date || "", endDate: h.endDate || h.date || "" };
}
function daysBetween(start, end) {
  if (!start || !end) return 1;
  return Math.max(1, Math.round((new Date(end) - new Date(start)) / 86400000) + 1);
}
function fmtDate(d) {
  if (!d) return "—";
  const [y, m, day] = d.split("-");
  const M = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return `${parseInt(day, 10)} ${M[parseInt(m, 10) - 1]} ${y}`;
}
function getDayName(ds) {
  if (!ds) return "";
  return ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][new Date(ds).getDay()];
}

function importNationalHolidays(refresh, toast) {
  const existing   = DB.getHolidays();
  const existingKeys = new Set(
    existing.filter((h) => h.type === "National").map((h) => (h.startDate || h.date) + h.name),
  );
  let added = 0;
  NATIONAL_HOLIDAYS.forEach((h) => {
    if (!existingKeys.has(h.startDate + h.name)) { DB.addHoliday({ ...h, note: "" }); added++; }
  });
  toast(added > 0 ? `${added} national holidays imported (2024–2026)` : "Already up to date");
  refresh();
}

/* ─────────────────────────────────────────────
   Holiday Form  (start + end date, stacked)
───────────────────────────────────────────── */
function HolidayForm({ item, onSave, onCancel, onDelete }) {
  const norm = item ? normalise(item) : null;
  const [form, setForm] = useState({
    name:      norm?.name      || "",
    startDate: norm?.startDate || "",
    endDate:   norm?.endDate   || "",
    type:      norm?.type      || "School",
    note:      norm?.note      || "",
  });
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  function onStartChange(v) {
    set("startDate", v);
    if (!form.endDate || form.endDate < v) set("endDate", v);
  }
  function save() {
    if (!form.name.trim() || !form.startDate) return;
    const endDate = form.endDate || form.startDate;
    if (endDate < form.startDate) return;
    onSave({ ...form, name: form.name.trim(), endDate });
  }
  const days = daysBetween(form.startDate, form.endDate || form.startDate);

  return (
    <div className="card" style={{ marginBottom: 12 }}>
      <div className="form-group">
        <label>Holiday Name *</label>
        <input className="form-control" value={form.name}
          onChange={(e) => set("name", e.target.value)} placeholder="e.g. Summer Break" />
      </div>
      <div className="form-group">
        <label>Start Date *</label>
        <input className="form-control" type="date" value={form.startDate}
          onChange={(e) => onStartChange(e.target.value)} />
      </div>
      <div className="form-group">
        <label>End Date *</label>
        <input className="form-control" type="date" value={form.endDate}
          min={form.startDate} onChange={(e) => set("endDate", e.target.value)} />
      </div>
      {form.startDate && (
        <div className="text-xs text-muted mb-8" style={{ marginTop: -6 }}>
          {days === 1 ? "Single day holiday"
            : `${days} days (${fmtDate(form.startDate)} – ${fmtDate(form.endDate)})`}
        </div>
      )}
      <div className="form-group">
        <label>Type</label>
        <select className="form-control" value={form.type} onChange={(e) => set("type", e.target.value)}>
          {HOLIDAY_TYPES.map((t) => <option key={t}>{t}</option>)}
        </select>
      </div>
      <div className="form-group">
        <label>Note (optional)</label>
        <textarea className="form-control" value={form.note} rows={2}
          onChange={(e) => set("note", e.target.value)} placeholder="Extra details..." />
      </div>
      <div className="flex gap-8" style={{ marginTop: 4 }}>
        <button className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={save}>
          {item ? "Update" : "Add Holiday"}
        </button>
        <button className="btn btn-ghost btn-sm" style={{ flex: 1 }} onClick={onCancel}>Cancel</button>
      </div>
      {item && onDelete && (
        <button
          className="btn btn-danger btn-sm"
          style={{ marginTop: 8, width: "100%" }}
          onClick={onDelete}
        >
          Delete Holiday
        </button>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────
   Holiday Calendar — fills day cells with
   holiday type colour. No separate tab needed.
───────────────────────────────────────────── */
function HolidayCalendar({ holidays, month, onMonthChange }) {
  const [year, mon] = month.split("-").map(Number);
  const daysInMonth = new Date(year, mon, 0).getDate();
  const firstDay    = new Date(year, mon - 1, 1).getDay();

  // day → { names[], type (first one wins for colour) }
  const holidayDays = useMemo(() => {
    const map = {};
    holidays.forEach((h) => {
      const norm = normalise(h);
      const start = norm.startDate, end = norm.endDate || norm.startDate;
      if (!start) return;
      let cur = new Date(start);
      const endD = new Date(end);
      while (cur <= endD) {
        const fy = cur.getFullYear(), fm = cur.getMonth() + 1, fd = cur.getDate();
        if (fy === year && fm === mon) {
          if (!map[fd]) map[fd] = { names: [], type: h.type };
          map[fd].names.push(h.name);
        }
        cur.setDate(cur.getDate() + 1);
      }
    });
    return map;
  }, [holidays, month]);

  const DAY_NAMES = ["Su","Mo","Tu","We","Th","Fr","Sa"];
  const MONTH_NAMES = ["January","February","March","April","May","June",
    "July","August","September","October","November","December"];
  const today = new Date();
  const todayDay = today.getFullYear() === year && today.getMonth() + 1 === mon ? today.getDate() : -1;

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  function nav(delta) {
    let y = year, m = mon + delta;
    if (m < 1)  { m = 12; y--; }
    if (m > 12) { m = 1;  y++; }
    onMonthChange(`${y}-${String(m).padStart(2, "0")}`);
  }

  const holCount = Object.keys(holidayDays).length;

  return (
    <div className="card" style={{ marginBottom: 14 }}>
      {/* Month nav */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
        <button onClick={() => nav(-1)}
          style={{ background: "none", border: "none", fontSize: 22, color: "var(--text-2)",
            padding: "4px 12px", borderRadius: 8, cursor: "pointer" }}>‹</button>
        <span style={{ fontWeight: 800, fontSize: 15 }}>{MONTH_NAMES[mon - 1]} {year}</span>
        <button onClick={() => nav(1)}
          style={{ background: "none", border: "none", fontSize: 22, color: "var(--text-2)",
            padding: "4px 12px", borderRadius: 8, cursor: "pointer" }}>›</button>
      </div>

      {/* Day name headers */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 3, marginBottom: 3 }}>
        {DAY_NAMES.map((d) => (
          <div key={d} style={{ textAlign: "center", fontSize: 10, fontWeight: 700,
            color: "var(--text-3)", padding: "2px 0" }}>{d}</div>
        ))}
      </div>

      {/* Day cells */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 3 }}>
        {cells.map((day, i) => {
          if (!day) return <div key={`e${i}`} />;
          const hol     = holidayDays[day];
          const fill    = hol ? (TYPE_FILL[hol.type] || TYPE_FILL.Other) : null;
          const isToday = day === todayDay;

          return (
            <div
              key={day}
              title={hol ? hol.names.join(", ") : undefined}
              style={{
                aspectRatio: "1",
                display: "flex", flexDirection: "column",
                alignItems: "center", justifyContent: "center",
                borderRadius: 8, lineHeight: 1, userSelect: "none",
                background: fill
                  ? fill.bg
                  : isToday
                  ? "var(--primary-light)"
                  : "var(--bg)",
                border: isToday && !fill ? "2px solid var(--primary)" : "none",
                boxShadow: fill ? "0 1px 4px rgba(0,0,0,0.12)" : "none",
              }}
            >
              <span style={{
                fontSize: 12, fontWeight: fill || isToday ? 800 : 600,
                color: fill ? fill.text : isToday ? "var(--primary)" : "var(--text-2)",
              }}>
                {day}
              </span>
              {/* White dot for multi-holiday days */}
              {hol && hol.names.length > 1 && (
                <span style={{ width: 4, height: 4, borderRadius: "50%",
                  background: "rgba(255,255,255,0.7)", marginTop: 2, display: "block" }} />
              )}
            </div>
          );
        })}
      </div>

      {/* Footer stats + legend */}
      <div style={{ marginTop: 10, display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 6 }}>
        <span className="text-xs text-muted">
          {holCount > 0 ? `${holCount} holiday day${holCount !== 1 ? "s" : ""} this month` : "No holidays this month"}
        </span>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {Object.entries(TYPE_FILL).map(([type, cfg]) => (
            <div key={type} style={{ display: "flex", alignItems: "center", gap: 3 }}>
              <span style={{ width: 9, height: 9, borderRadius: 3, background: cfg.bg, display: "inline-block" }} />
              <span style={{ fontSize: 10, color: "var(--text-2)" }}>{type}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── Upcoming Holidays (next 5) ── */
function UpcomingHolidays({ holidays }) {
  const today = DB.today();
  const upcoming = useMemo(() =>
    holidays.map(normalise)
      .filter((h) => (h.endDate || h.startDate) >= today)
      .sort((a, b) => (a.startDate > b.startDate ? 1 : -1))
      .slice(0, 5),
  [holidays]);

  if (!upcoming.length) return null;

  return (
    <div style={{ marginBottom: 14 }}>
      <div className="section-header" style={{ marginBottom: 8 }}>
        <div className="section-title" style={{ fontSize: 14 }}>Upcoming Holidays</div>
      </div>
      {upcoming.map((h) => {
        const days      = daysBetween(h.startDate, h.endDate);
        const daysUntil = Math.ceil((new Date(h.startDate) - new Date(today)) / 86400000);
        const fill      = TYPE_FILL[h.type] || TYPE_FILL.Other;
        return (
          <div key={h.id} style={{
            display: "flex", alignItems: "center", gap: 12,
            padding: "10px 12px", borderRadius: 12, marginBottom: 6,
            background: "var(--surface)", border: "1px solid var(--border)",
            boxShadow: "var(--shadow-sm)",
          }}>
            {/* Coloured date pill */}
            <div style={{
              flexShrink: 0, width: 44, borderRadius: 10,
              background: fill.bg, display: "flex", flexDirection: "column",
              alignItems: "center", padding: "5px 3px",
            }}>
              <span style={{ fontSize: 17, fontWeight: 800, color: fill.text, lineHeight: 1 }}>
                {parseInt(h.startDate.split("-")[2], 10)}
              </span>
              <span style={{ fontSize: 9, color: fill.text, fontWeight: 600, opacity: 0.85 }}>
                {getDayName(h.startDate)}
              </span>
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="item-name">{h.name}</div>
              <div className="item-sub">
                {days > 1
                  ? `${fmtDate(h.startDate)} – ${fmtDate(h.endDate)} · ${days} days`
                  : fmtDate(h.startDate)}
              </div>
            </div>
            <span style={{
              fontSize: 11, fontWeight: 700, borderRadius: 8, padding: "3px 8px", flexShrink: 0,
              background: daysUntil === 0 ? "var(--success)" : daysUntil <= 7 ? "var(--warning-light)" : "var(--primary-light)",
              color:      daysUntil === 0 ? "#fff"           : daysUntil <= 7 ? "var(--warning)"       : "var(--primary)",
            }}>
              {daysUntil === 0 ? "Today" : daysUntil === 1 ? "Tomorrow" : `${daysUntil}d`}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* ─────────────────────────────────────────────
   Main HolidaysPage
   Layout (top→bottom, no tabs):
     stats · action buttons · add form
     ─── Calendar (always visible) ───
     Upcoming holidays
     ─── Full list (search + filter) ───
───────────────────────────────────────────── */
export function HolidaysPage({ tick, refresh, toast, askConfirm }) {
  const [search,     setSearch]     = useState("");
  const [filterType, setFilterType] = useState("All");
  const [showForm,   setShowForm]   = useState(false);
  const [editItem,   setEditItem]   = useState(null);
  const [calMonth,   setCalMonth]   = useState(DB.today().slice(0, 7));

  // Swipe to switch type filter
  const FILTER_TABS = ["All", ...HOLIDAY_TYPES]; // All, National, Regional, State, School, Other
  const touchStartX = useRef(0);
  const touchStartY = useRef(0);
  const swipeDir    = useRef(null);

  function onTouchStart(e) {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
    swipeDir.current = null;
  }
  function onTouchMove(e) {
    if (swipeDir.current) return;
    const dx = Math.abs(e.touches[0].clientX - touchStartX.current);
    const dy = Math.abs(e.touches[0].clientY - touchStartY.current);
    if (dx > 6 || dy > 6) swipeDir.current = dx > dy ? "h" : "v";
  }
  function onTouchEnd(e) {
    if (swipeDir.current !== "h") return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(dx) < 50) return;
    const idx = FILTER_TABS.indexOf(filterType);
    if (dx < 0 && idx < FILTER_TABS.length - 1) setFilterType(FILTER_TABS[idx + 1]);
    else if (dx > 0 && idx > 0) setFilterType(FILTER_TABS[idx - 1]);
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const allHolidays = useMemo(() => DB.getHolidays(), [tick]);

  const filtered = useMemo(() => {
    let list = allHolidays.map(normalise);
    if (filterType !== "All") list = list.filter((h) => h.type === filterType);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((h) => h.name.toLowerCase().includes(q));
    }
    return [...list].sort((a, b) => (a.startDate > b.startDate ? 1 : -1));
  }, [tick, search, filterType]);

  const grouped = useMemo(() => {
    const map = new Map();
    filtered.forEach((h) => {
      const key = h.startDate ? h.startDate.slice(0, 7) : "unknown";
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(h);
    });
    return map;
  }, [filtered]);

  function handleSave(data) {
    if (editItem) { DB.updateHoliday(editItem.id, data); toast("Holiday updated"); haptic("light"); }
    else          { DB.addHoliday(data);                  toast("Holiday added");   haptic("light"); }
    setShowForm(false); setEditItem(null); refresh();
  }
  function handleDelete(h) {
    askConfirm("Delete Holiday", `Remove "${h.name}"?`, () => {
      DB.deleteHoliday(h.id); toast("Holiday deleted"); haptic("medium");
      setShowForm(false); setEditItem(null);
      refresh();
    });
  }
  function startEdit(h) {
    setEditItem(h); setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function getMonthLabel(ym) {
    if (ym === "unknown") return "Unknown Date";
    const [y, m] = ym.split("-");
    const M = ["January","February","March","April","May","June",
               "July","August","September","October","November","December"];
    return `${M[parseInt(m, 10) - 1]} ${y}`;
  }

  return (
    <div className="fade-in">
      {/* ── Stats ── */}
      <div className="stat-grid" style={{ marginBottom: 14 }}>
        <div className="stat-card">
          <div className="stat-label">Total</div>
          <div className="stat-value">{allHolidays.length}</div>
        </div>
        <div className="stat-card orange">
          <div className="stat-label">This Year</div>
          <div className="stat-value">
            {allHolidays.filter((h) =>
              (h.startDate || h.date || "").startsWith(new Date().getFullYear().toString())
            ).length}
          </div>
        </div>
      </div>

      {/* ── Actions ── */}
      <div className="flex-between" style={{ marginBottom: 12, gap: 8 }}>
        <button className="btn btn-primary btn-sm" style={{ flex: 1 }}
          onClick={() => { setEditItem(null); setShowForm(true); }}>
          + Add Holiday
        </button>
        <button className="btn btn-outline btn-sm" style={{ flex: 1 }}
          onClick={() => importNationalHolidays(refresh, toast)}>
          Import National
        </button>
      </div>

      {/* ── Add/Edit form ── */}
      {showForm && (
        <HolidayForm item={editItem} onSave={handleSave}
          onCancel={() => { setShowForm(false); setEditItem(null); }}
          onDelete={editItem ? () => handleDelete(editItem) : undefined}
        />
      )}

      {/* ── Calendar — always visible ── */}
      <HolidayCalendar
        key={tick}
        holidays={allHolidays}
        month={calMonth}
        onMonthChange={setCalMonth}
      />

      {/* ── Upcoming ── */}
      <UpcomingHolidays holidays={allHolidays} />

      {/* ── Full list ── */}
      <div
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      >
      <div className="section-header" style={{ marginBottom: 8 }}>
        <div className="section-title" style={{ fontSize: 14 }}>All Holidays</div>
      </div>

      {/* Search */}
      <div className="search-wrap">
        <SearchSvg />
        <input className="search-input" placeholder="Search holidays..."
          value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {/* Type filter chips */}
      <div className="chip-row">
        {["All", ...HOLIDAY_TYPES].map((t) => (
          <button key={t} className={`chip${filterType === t ? " active" : ""}`}
            onClick={() => setFilterType(t)}>{t}</button>
        ))}
      </div>

      {/* Swipe hint for filter */}
      {(() => {
        const idx = FILTER_TABS.indexOf(filterType);
        const prev = idx > 0 ? FILTER_TABS[idx - 1] : null;
        const next = idx < FILTER_TABS.length - 1 ? FILTER_TABS[idx + 1] : null;
        return (prev || next) ? (
          <div className="swipe-hint" style={{ justifyContent: "space-between", marginBottom: 4 }}>
            {prev && <span>‹ {prev}</span>}
            <span style={{ flex: 1 }} />
            {next && <span>{next} ›</span>}
          </div>
        ) : null;
      })()}

      {filtered.length === 0 ? (
        <Empty
          icon="M12 2a5 5 0 100 10A5 5 0 0012 2zM12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"
          title={search || filterType !== "All" ? "No holidays found" : "No holidays yet"}
          sub={search || filterType !== "All" ? "Try a different filter"
            : 'Tap "+ Add Holiday" or "Import National" to get started'}
        />
      ) : (
        Array.from(grouped.entries()).map(([month, list]) => (
          <div key={month}>
            <div className="section-header" style={{ marginTop: 8 }}>
              <div className="section-title" style={{ fontSize: 13, color: "var(--text-2)" }}>
                {getMonthLabel(month)}
              </div>
              <span className="badge badge-gray">{list.length}</span>
            </div>
            {list.map((h) => {
              const days = daysBetween(h.startDate, h.endDate);
              const fill = TYPE_FILL[h.type] || TYPE_FILL.Other;
              return (
                <div key={h.id} className="list-item" style={{ alignItems: "flex-start", gap: 12 }}>
                  {/* Coloured date pill */}
                  <div style={{
                    flexShrink: 0, width: 46, borderRadius: 10, background: fill.bg,
                    display: "flex", flexDirection: "column", alignItems: "center", padding: "6px 4px",
                  }}>
                    <span style={{ fontSize: 18, fontWeight: 800, color: fill.text, lineHeight: 1 }}>
                      {h.startDate ? parseInt(h.startDate.split("-")[2], 10) : "—"}
                    </span>
                    <span style={{ fontSize: 10, color: fill.text, fontWeight: 600, opacity: 0.85 }}>
                      {h.startDate ? getDayName(h.startDate) : ""}
                    </span>
                  </div>
                  <div className="item-info">
                    <div className="item-name">{h.name}</div>
                    <div className="item-sub">
                      {days > 1
                        ? `${fmtDate(h.startDate)} – ${fmtDate(h.endDate)} · ${days} days`
                        : fmtDate(h.startDate)}
                    </div>
                    {h.note && <div className="item-sub">{h.note}</div>}
                    <div style={{ marginTop: 4 }}>
                      <span className={`badge ${TYPE_COLORS[h.type] || "badge-gray"}`}>{h.type}</span>
                      {days > 1 && <span className="badge badge-blue" style={{ marginLeft: 5 }}>{days}d</span>}
                    </div>
                  </div>
                  <div className="item-actions">
                    <button
                      className="icon-btn"
                      title="Edit holiday"
                      onClick={() => startEdit(h)}
                    >
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                        <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
                      </svg>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ))
      )}
      </div>
    </div>
  );
}
