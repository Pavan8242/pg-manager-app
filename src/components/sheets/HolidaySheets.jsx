import React, { useState, useMemo } from "react";
import { DB } from "../../db.js";
import { haptic } from "../../utils/haptics.js";
import { HOLIDAY_TYPES } from "../../constants.js";

/* ─────────────────────────────────────────────────────────────────────
   Indian public holidays 2025–2027 (sourced from calendarlabs.com)
   Dates shift yearly (lunar calendar) so each year is explicitly listed.
   To add a future year, append a new key block here.
───────────────────────────────────────────────────────────────────── */
export const PUBLIC_HOLIDAYS = {
  2025: [
    { name: "New Year's Day",           date: "2025-01-01", type: "National" },
    { name: "Lohri",                    date: "2025-01-13", type: "State"    },
    { name: "Makar Sankranti / Pongal", date: "2025-01-14", type: "National" },
    { name: "Republic Day",             date: "2025-01-26", type: "National" },
    { name: "Maha Shivratri",           date: "2025-02-26", type: "National" },
    { name: "Holi",                     date: "2025-03-14", type: "National" },
    { name: "Ugadi / Gudi Padwa",       date: "2025-03-30", type: "State"    },
    { name: "Eid ul-Fitr",              date: "2025-03-31", type: "National" },
    { name: "Ram Navami",               date: "2025-04-06", type: "National" },
    { name: "Mahavir Jayanti",          date: "2025-04-10", type: "National" },
    { name: "Baisakhi",                 date: "2025-04-13", type: "State"    },
    { name: "Dr. Ambedkar Jayanti",     date: "2025-04-14", type: "National" },
    { name: "Good Friday",              date: "2025-04-18", type: "National" },
    { name: "Buddha Purnima",           date: "2025-05-12", type: "National" },
    { name: "Eid ul-Adha (Bakrid)",     date: "2025-06-07", type: "National" },
    { name: "Muharram",                 date: "2025-07-06", type: "National" },
    { name: "Independence Day",         date: "2025-08-15", type: "National" },
    { name: "Raksha Bandhan",           date: "2025-08-09", type: "State"    },
    { name: "Janmashtami",              date: "2025-08-16", type: "National" },
    { name: "Ganesh Chaturthi",         date: "2025-08-27", type: "State"    },
    { name: "Milad-un-Nabi",            date: "2025-09-05", type: "National" },
    { name: "Onam",                     date: "2025-09-05", type: "State"    },
    { name: "Gandhi Jayanti",           date: "2025-10-02", type: "National" },
    { name: "Dussehra (Vijayadashami)", date: "2025-10-02", type: "National" },
    { name: "Karwa Chauth",             date: "2025-10-11", type: "State"    },
    { name: "Diwali",                   date: "2025-10-20", type: "National" },
    { name: "Chhath Puja",              date: "2025-10-28", type: "State"    },
    { name: "Guru Nanak Jayanti",       date: "2025-11-05", type: "National" },
    { name: "Christmas",                date: "2025-12-25", type: "National" },
  ],
  2026: [
    { name: "New Year's Day",           date: "2026-01-01", type: "National" },
    { name: "Makar Sankranti / Pongal", date: "2026-01-14", type: "National" },
    { name: "Republic Day",             date: "2026-01-26", type: "National" },
    { name: "Maha Shivratri",           date: "2026-02-15", type: "National" },
    { name: "Holi",                     date: "2026-03-04", type: "National" },
    { name: "Ugadi / Gudi Padwa",       date: "2026-03-19", type: "State"    },
    { name: "Eid ul-Fitr",              date: "2026-03-21", type: "National" },
    { name: "Ram Navami",               date: "2026-03-26", type: "National" },
    { name: "Mahavir Jayanti",          date: "2026-03-31", type: "National" },
    { name: "Good Friday",              date: "2026-04-03", type: "National" },
    { name: "Buddha Purnima",           date: "2026-05-01", type: "National" },
    { name: "Eid ul-Adha (Bakrid)",     date: "2026-05-27", type: "National" },
    { name: "Muharram",                 date: "2026-06-26", type: "National" },
    { name: "Rath Yatra",               date: "2026-07-16", type: "State"    },
    { name: "Independence Day",         date: "2026-08-15", type: "National" },
    { name: "Milad-un-Nabi",            date: "2026-08-26", type: "National" },
    { name: "Onam",                     date: "2026-08-26", type: "State"    },
    { name: "Raksha Bandhan",           date: "2026-08-28", type: "State"    },
    { name: "Janmashtami",              date: "2026-09-04", type: "National" },
    { name: "Ganesh Chaturthi",         date: "2026-09-14", type: "State"    },
    { name: "Gandhi Jayanti",           date: "2026-10-02", type: "National" },
    { name: "Dussehra (Vijayadashami)", date: "2026-10-20", type: "National" },
    { name: "Diwali",                   date: "2026-11-08", type: "National" },
    { name: "Guru Nanak Jayanti",       date: "2026-11-24", type: "National" },
    { name: "Christmas",                date: "2026-12-25", type: "National" },
  ],
  2027: [
    { name: "New Year's Day",           date: "2027-01-01", type: "National" },
    { name: "Makar Sankranti / Pongal", date: "2027-01-14", type: "National" },
    { name: "Republic Day",             date: "2027-01-26", type: "National" },
    { name: "Maha Shivratri",           date: "2027-03-06", type: "National" },
    { name: "Eid ul-Fitr",              date: "2027-03-10", type: "National" },
    { name: "Holi",                     date: "2027-03-22", type: "National" },
    { name: "Good Friday",              date: "2027-03-26", type: "National" },
    { name: "Ugadi / Gudi Padwa",       date: "2027-04-08", type: "State"    },
    { name: "Ram Navami",               date: "2027-04-15", type: "National" },
    { name: "Eid ul-Adha (Bakrid)",     date: "2027-05-17", type: "National" },
    { name: "Buddha Purnima",           date: "2027-05-20", type: "National" },
    { name: "Muharram",                 date: "2027-06-15", type: "National" },
    { name: "Rath Yatra",               date: "2027-07-05", type: "State"    },
    { name: "Independence Day",         date: "2027-08-15", type: "National" },
    { name: "Milad-un-Nabi",            date: "2027-08-15", type: "National" },
    { name: "Raksha Bandhan",           date: "2027-08-17", type: "State"    },
    { name: "Janmashtami",              date: "2027-08-25", type: "National" },
    { name: "Ganesh Chaturthi",         date: "2027-09-04", type: "State"    },
    { name: "Onam",                     date: "2027-09-11", type: "State"    },
    { name: "Gandhi Jayanti",           date: "2027-10-02", type: "National" },
    { name: "Dussehra (Vijayadashami)", date: "2027-10-10", type: "National" },
    { name: "Diwali",                   date: "2027-10-29", type: "National" },
    { name: "Guru Nanak Jayanti",       date: "2027-11-14", type: "National" },
    { name: "Christmas",                date: "2027-12-25", type: "National" },
  ],
};

export const SUPPORTED_YEARS = Object.keys(PUBLIC_HOLIDAYS).map(Number).sort();

/* ── Helpers ── */
function fmtDate(d) {
  if (!d) return "—";
  const [, m, day] = d.split("-");
  const M = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return `${parseInt(day, 10)} ${M[parseInt(m, 10) - 1]}`;
}
function daysBetween(start, end) {
  if (!start || !end) return 1;
  return Math.max(1, Math.round((new Date(end) - new Date(start)) / 86400000) + 1);
}
function normalise(h) {
  return { ...h, startDate: h.startDate || h.date || "", endDate: h.endDate || h.date || "" };
}

const TYPE_BADGE = {
  National: { bg: "#e3eeff", text: "#1565c0" },
  Regional: { bg: "#fff3e0", text: "#e65100" },
  State:    { bg: "#fff3e0", text: "#e65100" },
  School:   { bg: "#e8f5e9", text: "#2e7d32" },
  Other:    { bg: "#f5f5f5", text: "#546e7a" },
};

/* ── Holiday Form Sheet ── */
export function HolidayFormSheet({ sheet, close, refresh, toast, askConfirm }) {
  const item = sheet.item || null;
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
    const data = { ...form, name: form.name.trim(), endDate };
    if (item) { DB.updateHoliday(item.id, data); toast("Holiday updated"); }
    else      { DB.addHoliday(data);              toast("Holiday added");   }
    haptic("light");
    refresh();
    close();
  }

  function handleDelete() {
    askConfirm("Delete Holiday", `Remove "${item.name}"?`, () => {
      DB.deleteHoliday(item.id);
      toast("Holiday deleted");
      haptic("medium");
      refresh();
      close();
    });
  }

  const days = daysBetween(form.startDate, form.endDate || form.startDate);

  return (
    <div>
      <div className="form-group">
        <label>Holiday Name *</label>
        <input className="form-control" value={form.name}
          onChange={(e) => set("name", e.target.value)} placeholder="e.g. Summer Break" />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <div className="form-group">
          <label>Start Date *</label>
          <input className="form-control" type="date" value={form.startDate}
            onChange={(e) => onStartChange(e.target.value)} />
        </div>
        <div className="form-group">
          <label>End Date</label>
          <input className="form-control" type="date" value={form.endDate}
            min={form.startDate} onChange={(e) => set("endDate", e.target.value)} />
        </div>
      </div>
      {form.startDate && days > 1 && (
        <div style={{ fontSize: 12, color: "var(--text-2)", marginTop: -6, marginBottom: 10 }}>
          {days} days
        </div>
      )}
      <div className="form-group">
        <label>Type</label>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {HOLIDAY_TYPES.map((t) => (
            <button key={t} onClick={() => set("type", t)} style={{
              padding: "5px 12px", borderRadius: 20, fontSize: 13, cursor: "pointer", border: "none",
              fontWeight: form.type === t ? 700 : 500,
              background: form.type === t ? (TYPE_BADGE[t]?.bg || "#e3eeff") : "var(--bg)",
              color: form.type === t ? (TYPE_BADGE[t]?.text || "var(--primary)") : "var(--text-2)",
              outline: form.type === t ? `2px solid ${TYPE_BADGE[t]?.text || "var(--primary)"}` : "2px solid transparent",
            }}>{t}</button>
          ))}
        </div>
      </div>
      <div className="form-group">
        <label>Note (optional)</label>
        <textarea className="form-control" value={form.note} rows={2}
          onChange={(e) => set("note", e.target.value)} placeholder="Extra details..." />
      </div>
      <button className="btn btn-primary" style={{ width: "100%", marginTop: 4 }} onClick={save}>
        {item ? "Update Holiday" : "Add Holiday"}
      </button>
      {item && (
        <button className="btn btn-danger btn-sm" style={{ width: "100%", marginTop: 8 }}
          onClick={handleDelete}>
          Delete Holiday
        </button>
      )}
    </div>
  );
}

/* ── Public Holidays Picker Sheet ── */
export function PublicHolidaysSheet({ sheet, close, refresh, toast }) {
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(
    SUPPORTED_YEARS.includes(currentYear) ? currentYear : SUPPORTED_YEARS[SUPPORTED_YEARS.length - 1]
  );
  const [tab,     setTab]     = useState("National");
  const [checked, setChecked] = useState({});

  const yearData = PUBLIC_HOLIDAYS[year];

  const existingKeys = useMemo(() => {
    const existing = DB.getHolidays();
    // Re-compute when sheet prop changes (sheet.tick passed from parent)
    return new Set(existing.map((h) => (h.startDate || h.date) + "|" + h.name));
  }, [sheet]); // eslint-disable-line react-hooks/exhaustive-deps

  const list = useMemo(() =>
    yearData ? yearData.filter((h) => h.type === tab) : [],
  [yearData, tab]);

  function switchYear(y) { setYear(y); setChecked({}); }
  function switchTab(t)  { setTab(t);  setChecked({}); }

  function toggle(key) {
    setChecked((c) => ({ ...c, [key]: !c[key] }));
  }
  function toggleAll() {
    const selectable = list.filter((h) => !existingKeys.has(h.date + "|" + h.name));
    const allSel = selectable.every((h) => checked[h.date + "|" + h.name]);
    const next = { ...checked };
    selectable.forEach((h) => { next[h.date + "|" + h.name] = !allSel; });
    setChecked(next);
  }

  const selectedCount = list.filter((h) =>
    !existingKeys.has(h.date + "|" + h.name) && checked[h.date + "|" + h.name]
  ).length;

  function addSelected() {
    if (!yearData) return;
    const toAdd = yearData.filter((h) => {
      const key = h.date + "|" + h.name;
      return checked[key] && !existingKeys.has(key);
    });
    toAdd.forEach((h) =>
      DB.addHoliday({ name: h.name, startDate: h.date, endDate: h.date, type: h.type, note: "" })
    );
    haptic("light");
    toast(`${toAdd.length} holiday${toAdd.length !== 1 ? "s" : ""} added`);
    refresh();
    close();
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      {/* Year selector */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
        <span style={{ fontSize: 13, color: "var(--text-2)", fontWeight: 600 }}>Year:</span>
        <div style={{ display: "flex", gap: 6 }}>
          {SUPPORTED_YEARS.map((y) => (
            <button key={y} onClick={() => switchYear(y)} style={{
              padding: "4px 14px", borderRadius: 20, fontSize: 13, cursor: "pointer",
              border: "none", fontWeight: year === y ? 700 : 500,
              background: year === y ? "var(--primary)" : "var(--bg)",
              color: year === y ? "#fff" : "var(--text-2)",
            }}>{y}</button>
          ))}
        </div>
      </div>

      {/* National / State tabs */}
      <div style={{ display: "flex", borderBottom: "1px solid var(--border)", marginBottom: 0 }}>
        {["National", "State"].map((t) => (
          <button key={t} onClick={() => switchTab(t)} style={{
            flex: 1, padding: "8px 0", border: "none", background: "none",
            fontWeight: tab === t ? 700 : 500, fontSize: 14,
            color: tab === t ? "var(--primary)" : "var(--text-2)",
            borderBottom: tab === t ? "2px solid var(--primary)" : "2px solid transparent",
            cursor: "pointer",
          }}>{t}</button>
        ))}
      </div>

      {yearData ? (
        <>
          {/* Select all row */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between",
            padding: "8px 0", borderBottom: "1px solid var(--border)" }}>
            <span style={{ fontSize: 13, color: "var(--text-2)" }}>
              {selectedCount > 0 ? `${selectedCount} selected` : "Tap to select"}
            </span>
            <button onClick={toggleAll} style={{
              background: "none", border: "none", fontSize: 13,
              color: "var(--primary)", fontWeight: 600, cursor: "pointer",
            }}>Select All</button>
          </div>

          {/* Holiday rows */}
          <div style={{ flex: 1, overflowY: "auto", margin: "0 -18px" }}>
            {list.map((h) => {
              const key     = h.date + "|" + h.name;
              const already = existingKeys.has(key);
              const sel     = !already && !!checked[key];
              const badge   = TYPE_BADGE[h.type] || TYPE_BADGE.Other;
              return (
                <div key={key} onClick={() => !already && toggle(key)} style={{
                  display: "flex", alignItems: "center", gap: 12,
                  padding: "11px 18px", cursor: already ? "default" : "pointer",
                  opacity: already ? 0.45 : 1,
                  borderBottom: "1px solid var(--border)",
                }}>
                  {/* Checkbox */}
                  <div style={{
                    width: 22, height: 22, borderRadius: 6, flexShrink: 0, border: "2px solid",
                    borderColor: already ? "var(--text-3)" : sel ? "var(--primary)" : "var(--border)",
                    background: sel ? "var(--primary)" : "transparent",
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}>
                    {(sel || already) && (
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none"
                        stroke={already ? "var(--text-3)" : "#fff"} strokeWidth="3"
                        strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    )}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{h.name}</div>
                    <div style={{ fontSize: 12, color: "var(--text-2)" }}>{fmtDate(h.date)}</div>
                  </div>
                  <span style={{
                    fontSize: 11, fontWeight: 600, borderRadius: 20, padding: "2px 9px",
                    background: badge.bg, color: badge.text, flexShrink: 0,
                  }}>{already ? "Added" : h.type}</span>
                </div>
              );
            })}
          </div>

          {/* Add button */}
          <div style={{ paddingTop: 12 }}>
            <button className="btn btn-primary" style={{ width: "100%" }}
              disabled={selectedCount === 0} onClick={addSelected}>
              {selectedCount > 0
                ? `Add ${selectedCount} Holiday${selectedCount > 1 ? "s" : ""} to School`
                : "Select holidays above"}
            </button>
          </div>
        </>
      ) : (
        <div style={{ flex: 1, display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center", textAlign: "center", padding: 24 }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>📅</div>
          <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 6 }}>
            {year} dates not available yet
          </div>
          <div style={{ fontSize: 13, color: "var(--text-2)", lineHeight: 1.5 }}>
            Holiday dates for {year} will be added in a future update once the
            official gazette is published.
          </div>
        </div>
      )}
    </div>
  );
}
