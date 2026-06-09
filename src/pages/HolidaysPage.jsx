import React, { useState, useMemo } from "react";
import { DB } from "../db.js";
import { HOLIDAY_TYPES } from "../constants.js";
import { SearchSvg } from "../components/Icons.jsx";
import { Empty } from "../components/UI.jsx";

// ── Indian national public holidays (pre-loaded) ────────────────────────────
const NATIONAL_HOLIDAYS_2025 = [
  { name: "New Year's Day",              date: "2025-01-01", type: "National" },
  { name: "Makar Sankranti / Pongal",    date: "2025-01-14", type: "National" },
  { name: "Republic Day",                date: "2025-01-26", type: "National" },
  { name: "Maha Shivratri",              date: "2025-02-26", type: "National" },
  { name: "Holi",                        date: "2025-03-14", type: "National" },
  { name: "Good Friday",                 date: "2025-04-18", type: "National" },
  { name: "Dr. Ambedkar Jayanti",        date: "2025-04-14", type: "National" },
  { name: "Ram Navami",                  date: "2025-04-06", type: "National" },
  { name: "Mahavir Jayanti",             date: "2025-04-10", type: "National" },
  { name: "Buddha Purnima",              date: "2025-05-12", type: "National" },
  { name: "Eid ul-Fitr",                 date: "2025-03-31", type: "National" },
  { name: "Eid ul-Adha (Bakrid)",        date: "2025-06-07", type: "National" },
  { name: "Independence Day",            date: "2025-08-15", type: "National" },
  { name: "Janmashtami",                 date: "2025-08-16", type: "National" },
  { name: "Ganesh Chaturthi",            date: "2025-08-27", type: "National" },
  { name: "Gandhi Jayanti",              date: "2025-10-02", type: "National" },
  { name: "Navratri (Start)",            date: "2025-10-02", type: "National" },
  { name: "Dussehra (Vijayadashami)",    date: "2025-10-02", type: "National" },
  { name: "Diwali",                      date: "2025-10-20", type: "National" },
  { name: "Guru Nanak Jayanti",          date: "2025-11-05", type: "National" },
  { name: "Christmas",                   date: "2025-12-25", type: "National" },
];

function importNationalHolidays(refresh, toast) {
  const existing = DB.getHolidays();
  const existingDates = new Set(
    existing.filter((h) => h.type === "National").map((h) => h.date + h.name)
  );
  let added = 0;
  NATIONAL_HOLIDAYS_2025.forEach((h) => {
    if (!existingDates.has(h.date + h.name)) {
      DB.addHoliday({ ...h, note: "" });
      added++;
    }
  });
  toast(added > 0 ? `${added} national holidays imported` : "Already up to date");
  refresh();
}

const TYPE_COLORS = {
  National: "badge-blue",
  Regional: "badge-orange",
  State:    "badge-orange",
  School:   "badge-green",
  Other:    "badge-gray",
};

function fmtDate(d) {
  if (!d) return "—";
  const [y, m, day] = d.split("-");
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return `${parseInt(day, 10)} ${months[parseInt(m, 10) - 1]} ${y}`;
}

function getDayName(dateStr) {
  if (!dateStr) return "";
  const days = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  return days[new Date(dateStr).getDay()];
}

// ── Holiday Form ─────────────────────────────────────────────────────────────
function HolidayForm({ item, onSave, onCancel }) {
  const [form, setForm] = useState({
    name: item?.name || "",
    date: item?.date || "",
    type: item?.type || "School",
    note: item?.note || "",
  });
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  function save() {
    if (!form.name.trim()) return;
    if (!form.date) return;
    onSave({ ...form, name: form.name.trim() });
  }

  return (
    <div className="card" style={{ marginBottom: 12 }}>
      <div className="form-group">
        <label>Holiday Name *</label>
        <input
          className="form-control"
          value={form.name}
          onChange={(e) => set("name", e.target.value)}
          placeholder="e.g. Summer Break"
        />
      </div>
      <div className="form-group">
        <label>Date *</label>
        <input
          className="form-control"
          type="date"
          value={form.date}
          onChange={(e) => set("date", e.target.value)}
        />
      </div>
      <div className="form-group">
        <label>Type</label>
        <select
          className="form-control"
          value={form.type}
          onChange={(e) => set("type", e.target.value)}
        >
          {HOLIDAY_TYPES.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>
      <div className="form-group">
        <label>Note (optional)</label>
        <textarea
          className="form-control"
          value={form.note}
          onChange={(e) => set("note", e.target.value)}
          rows={2}
          placeholder="Extra details..."
        />
      </div>
      <div className="flex gap-8" style={{ marginTop: 4 }}>
        <button className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={save}>
          {item ? "Update" : "Add Holiday"}
        </button>
        <button className="btn btn-ghost btn-sm" style={{ flex: 1 }} onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}

// ── Main Page ────────────────────────────────────────────────────────────────
export function HolidaysPage({ tick, refresh, toast, askConfirm }) {
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState(null);

  const allHolidays = DB.getHolidays();

  const filtered = useMemo(() => {
    let list = allHolidays;
    if (filterType !== "All") list = list.filter((h) => h.type === filterType);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((h) => h.name.toLowerCase().includes(q));
    }
    // Sort by date
    return [...list].sort((a, b) => (a.date > b.date ? 1 : -1));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick, search, filterType]);

  // Group by month
  const grouped = useMemo(() => {
    const map = new Map();
    filtered.forEach((h) => {
      const key = h.date ? h.date.slice(0, 7) : "unknown";
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(h);
    });
    return map;
  }, [filtered]);

  function handleSave(data) {
    if (editItem) {
      DB.updateHoliday(editItem.id, data);
      toast("Holiday updated");
    } else {
      DB.addHoliday(data);
      toast("Holiday added");
    }
    setShowForm(false);
    setEditItem(null);
    refresh();
  }

  function handleDelete(h) {
    askConfirm("Delete Holiday", `Remove "${h.name}"?`, () => {
      DB.deleteHoliday(h.id);
      toast("Holiday deleted");
      refresh();
    });
  }

  function startEdit(h) {
    setEditItem(h);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelForm() {
    setShowForm(false);
    setEditItem(null);
  }

  function getMonthLabel(ym) {
    if (ym === "unknown") return "Unknown Date";
    const [y, m] = ym.split("-");
    const months = [
      "January","February","March","April","May","June",
      "July","August","September","October","November","December",
    ];
    return `${months[parseInt(m, 10) - 1]} ${y}`;
  }

  return (
    <div className="fade-in">
      {/* Stats row */}
      <div className="stat-grid" style={{ marginBottom: 14 }}>
        <div className="stat-card">
          <div className="stat-label">Total</div>
          <div className="stat-value">{allHolidays.length}</div>
        </div>
        <div className="stat-card orange">
          <div className="stat-label">This Year</div>
          <div className="stat-value">
            {allHolidays.filter((h) => h.date?.startsWith(new Date().getFullYear().toString())).length}
          </div>
        </div>
      </div>

      {/* Action row */}
      <div className="flex-between" style={{ marginBottom: 12, gap: 8 }}>
        <button
          className="btn btn-primary btn-sm"
          style={{ flex: 1 }}
          onClick={() => { setEditItem(null); setShowForm(true); }}
        >
          + Add Holiday
        </button>
        <button
          className="btn btn-outline btn-sm"
          style={{ flex: 1 }}
          onClick={() => importNationalHolidays(refresh, toast)}
        >
          Import National
        </button>
      </div>

      {/* Inline form */}
      {showForm && (
        <HolidayForm
          item={editItem}
          onSave={handleSave}
          onCancel={cancelForm}
        />
      )}

      {/* Search */}
      <div className="search-wrap">
        <SearchSvg />
        <input
          className="search-input"
          placeholder="Search holidays..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Type filter */}
      <div className="chip-row">
        {["All", ...HOLIDAY_TYPES].map((t) => (
          <button
            key={t}
            className={`chip${filterType === t ? " active" : ""}`}
            onClick={() => setFilterType(t)}
          >
            {t}
          </button>
        ))}
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <Empty
          icon="M12 2a5 5 0 100 10A5 5 0 0012 2zM12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"
          title={search || filterType !== "All" ? "No holidays found" : "No holidays yet"}
          sub={search || filterType !== "All" ? "Try a different filter" : 'Tap "+ Add Holiday" or "Import National" to get started'}
        />
      ) : (
        Array.from(grouped.entries()).map(([month, list]) => (
          <div key={month}>
            <div className="section-header" style={{ marginTop: 8 }}>
              <div className="section-title" style={{ fontSize: 14, color: "var(--text-2)" }}>
                {getMonthLabel(month)}
              </div>
              <span className="badge badge-gray">{list.length}</span>
            </div>
            {list.map((h) => (
              <div key={h.id} className="list-item" style={{ alignItems: "flex-start", gap: 12 }}>
                {/* Date pill */}
                <div
                  style={{
                    flexShrink: 0,
                    width: 46,
                    background: "var(--primary-light)",
                    borderRadius: 10,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    padding: "6px 4px",
                  }}
                >
                  <span style={{ fontSize: 18, fontWeight: 800, color: "var(--primary)", lineHeight: 1 }}>
                    {h.date ? parseInt(h.date.split("-")[2], 10) : "—"}
                  </span>
                  <span style={{ fontSize: 10, color: "var(--primary)", fontWeight: 600 }}>
                    {h.date ? getDayName(h.date) : ""}
                  </span>
                </div>
                <div className="item-info">
                  <div className="item-name">{h.name}</div>
                  {h.note ? (
                    <div className="item-sub">{h.note}</div>
                  ) : null}
                  <div style={{ marginTop: 4 }}>
                    <span className={`badge ${TYPE_COLORS[h.type] || "badge-gray"}`}>{h.type}</span>
                  </div>
                </div>
                <div className="item-actions">
                  <button
                    className="btn btn-outline btn-xs"
                    onClick={() => startEdit(h)}
                  >
                    Edit
                  </button>
                  <button
                    className="btn btn-danger btn-xs"
                    onClick={() => handleDelete(h)}
                  >
                    Del
                  </button>
                </div>
              </div>
            ))}
          </div>
        ))
      )}
    </div>
  );
}
