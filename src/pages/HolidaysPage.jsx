import React, { useState, useMemo, useEffect } from "react";
import { DB } from "../db.js";
import { HOLIDAY_TYPES } from "../constants.js";
import { PUBLIC_HOLIDAYS, SUPPORTED_YEARS } from "../components/sheets/HolidaySheets.jsx";

/* ── Helpers ── */
function fmtDate(d) {
  if (!d) return "—";
  const [y, m, day] = d.split("-");
  const M = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return `${parseInt(day, 10)} ${M[parseInt(m, 10) - 1]} ${y}`;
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

export function HolidaysPage({ tick, refresh, toast, openSheet, askConfirm }) {
  const [filterType, setFilterType] = useState("All");
  const [showPast,   setShowPast]   = useState(false);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const allHolidays = useMemo(() => DB.getHolidays(), [tick]);

  const today = DB.today();

  // Auto-seed current year's holidays on first mount if none exist for that year
  useEffect(() => {
    const currentYear = new Date().getFullYear();
    if (!SUPPORTED_YEARS.includes(currentYear)) return;
    const yearStr   = currentYear.toString();
    const existing  = DB.getHolidays();
    const hasAny    = existing.some((h) => (h.startDate || h.date || "").startsWith(yearStr));
    if (hasAny) return;
    PUBLIC_HOLIDAYS[currentYear].forEach((h) =>
      DB.addHoliday({ name: h.name, startDate: h.date, endDate: h.date, type: h.type, note: "" })
    );
    refresh();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = useMemo(() => {
    let list = allHolidays.map(normalise);
    if (!showPast) list = list.filter((h) => (h.endDate || h.startDate) >= today);
    if (filterType !== "All") list = list.filter((h) => h.type === filterType);
    return [...list].sort((a, b) => (a.startDate > b.startDate ? 1 : -1));
  }, [allHolidays, filterType, showPast, today]);

  const grouped = useMemo(() => {
    const map = new Map();
    filtered.forEach((h) => {
      const key = h.startDate ? h.startDate.slice(0, 7) : "unknown";
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(h);
    });
    return map;
  }, [filtered]);

  function monthLabel(ym) {
    if (ym === "unknown") return "Unknown Date";
    const [y, m] = ym.split("-");
    const M = ["January","February","March","April","May","June",
               "July","August","September","October","November","December"];
    return `${M[parseInt(m, 10) - 1]} ${y}`;
  }

  const thisYear  = new Date().getFullYear().toString();
  const yearCount = allHolidays.filter((h) =>
    (h.startDate || h.date || "").startsWith(thisYear)
  ).length;

  const upcoming = allHolidays.map(normalise)
    .filter((h) => (h.endDate || h.startDate) >= today)
    .sort((a, b) => (a.startDate > b.startDate ? 1 : -1))[0];

  const FILTERS = ["All", ...HOLIDAY_TYPES];

  return (
    <div className="fade-in" style={{ paddingBottom: 24 }}>

      {/* Stats */}
      <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
        <div className="stat-card" style={{ flex: 1 }}>
          <div className="stat-label">Total</div>
          <div className="stat-value">{allHolidays.length}</div>
        </div>
        <div className="stat-card orange" style={{ flex: 1 }}>
          <div className="stat-label">This Year</div>
          <div className="stat-value">{yearCount}</div>
        </div>
        {upcoming && (
          <div className="stat-card" style={{ flex: 2, background: "var(--primary-light)" }}>
            <div className="stat-label" style={{ color: "var(--primary)" }}>Next Holiday</div>
            <div style={{ fontWeight: 700, fontSize: 13, color: "var(--primary)", lineHeight: 1.3, marginTop: 2 }}>
              {upcoming.name}
            </div>
            <div style={{ fontSize: 11, color: "var(--primary)", opacity: 0.8 }}>
              {fmtDate(upcoming.startDate)}
            </div>
          </div>
        )}
      </div>

      {/* Action buttons */}
      <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
        <button className="btn btn-primary" style={{ flex: 1 }}
          onClick={() => openSheet({ type: "holidayForm", item: null })}>
          + New Holiday
        </button>
        <button className="btn btn-outline" style={{ flex: 1 }}
          onClick={() => openSheet({ type: "publicHolidays" })}>
          🇮🇳 Public Holidays
        </button>
      </div>

      {/* Filter chips + past toggle */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
        <div className="chip-row" style={{ flex: 1, marginBottom: 0 }}>
          {FILTERS.map((t) => (
            <button key={t} className={`chip${filterType === t ? " active" : ""}`}
              onClick={() => setFilterType(t)}>{t}</button>
          ))}
        </div>
        {/* Past toggle pill */}
        <button
          onClick={() => setShowPast((v) => !v)}
          style={{
            display: "flex", alignItems: "center", gap: 5, flexShrink: 0,
            padding: "5px 10px", borderRadius: 20, border: "1.5px solid",
            borderColor: showPast ? "var(--primary)" : "var(--border)",
            background: showPast ? "var(--primary-light)" : "var(--bg)",
            color: showPast ? "var(--primary)" : "var(--text-2)",
            fontSize: 12, fontWeight: 600, cursor: "pointer",
          }}
        >
          {/* eye icon */}
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            {showPast
              ? <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></>
              : <><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></>
            }
          </svg>
          Past
        </button>
      </div>

      {/* List grouped by month */}
      {filtered.length === 0 ? (
        <div style={{ textAlign: "center", padding: "40px 0", color: "var(--text-2)" }}>
          <div style={{ fontSize: 40, marginBottom: 10 }}>🗓️</div>
          <div style={{ fontWeight: 600, marginBottom: 4 }}>
            {filterType !== "All"
              ? "No holidays in this category"
              : !showPast
              ? "No upcoming holidays"
              : "No holidays yet"}
          </div>
          <div style={{ fontSize: 13 }}>
            {filterType !== "All"
              ? "Try a different filter"
              : !showPast
              ? "All past holidays are hidden — tap \"Past\" to show them"
              : 'Use "Public Holidays" to add Indian holidays, or tap "+ New Holiday"'}
          </div>
        </div>
      ) : (
        Array.from(grouped.entries()).map(([ym, list]) => (
          <div key={ym} style={{ marginBottom: 8 }}>
            {/* Month label */}
            <div style={{
              fontSize: 12, fontWeight: 700, color: "var(--text-3)",
              textTransform: "uppercase", letterSpacing: "0.5px",
              padding: "6px 0 4px",
              display: "flex", alignItems: "center", justifyContent: "space-between",
            }}>
              <span>{monthLabel(ym)}</span>
              <span style={{ fontWeight: 500, fontSize: 11 }}>
                {list.length} holiday{list.length !== 1 ? "s" : ""}
              </span>
            </div>
            {list.map((h) => {
              const days  = daysBetween(h.startDate, h.endDate);
              const badge = TYPE_BADGE[h.type] || TYPE_BADGE.Other;
              const isPast = (h.endDate || h.startDate) < today;
              return (
                <div key={h.id}
                  onClick={() => openSheet({ type: "holidayForm", item: h })}
                  style={{
                    display: "flex", alignItems: "center", gap: 12,
                    padding: "12px 14px", borderRadius: 14, marginBottom: 6,
                    background: "var(--surface)", border: "1px solid var(--border)",
                    cursor: "pointer", boxShadow: "var(--shadow-sm)",
                    opacity: isPast ? 0.5 : 1,
                  }}>
                  {/* Date pill */}
                  <div style={{
                    flexShrink: 0, width: 46, borderRadius: 12,
                    background: badge.bg,
                    display: "flex", flexDirection: "column",
                    alignItems: "center", padding: "6px 4px",
                  }}>
                    <span style={{ fontSize: 18, fontWeight: 800, color: badge.text, lineHeight: 1 }}>
                      {h.startDate ? parseInt(h.startDate.split("-")[2], 10) : "—"}
                    </span>
                    <span style={{ fontSize: 9, color: badge.text, fontWeight: 600 }}>
                      {h.startDate
                        ? ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][new Date(h.startDate).getDay()]
                        : ""}
                    </span>
                  </div>
                  {/* Info */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 14, color: "var(--text)", marginBottom: 2 }}>
                      {h.name}
                    </div>
                    <div style={{ fontSize: 12, color: "var(--text-2)" }}>
                      {days > 1
                        ? `${fmtDate(h.startDate)} – ${fmtDate(h.endDate)} · ${days} days`
                        : fmtDate(h.startDate)}
                    </div>
                    {h.note && (
                      <div style={{ fontSize: 12, color: "var(--text-3)", marginTop: 1 }}>{h.note}</div>
                    )}
                  </div>
                  {/* Type badge */}
                  <span style={{
                    fontSize: 11, fontWeight: 600, borderRadius: 20,
                    padding: "3px 10px", flexShrink: 0,
                    background: badge.bg, color: badge.text,
                  }}>{h.type}</span>
                </div>
              );
            })}
          </div>
        ))
      )}
    </div>
  );
}
