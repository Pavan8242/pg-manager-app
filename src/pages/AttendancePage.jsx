import React, { useEffect, useMemo, useRef, useState } from "react";
import { DB } from "../db.js";
import { optionList } from "../utils.js";
import { haptic } from "../utils/haptics.js";
import { Section, Field, Select, PrereqBanner } from "../components/UI.jsx";
import { useSwipeTabs } from "../hooks/useSwipeTabs.js";

const ATT_TABS = ["students", "staff"];

/* ─────────────────────────────────────────────
   Status config  P=IN  A=AB  L=OUT
───────────────────────────────────────────── */
const STATUS_CONFIG = {
  P: { label: "IN",  bg: "var(--success)", color: "#fff", dot: "#2e7d32" },
  A: { label: "AB",  bg: "var(--danger)",  color: "#fff", dot: "#c62828" },
  L: { label: "OUT", bg: "var(--warning)", color: "#fff", dot: "#e65100" },
};
const STATUSES = ["P", "A", "L"];

const MONTH_NAMES = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December",
];

/* ─────────────────────────────────────────────
   Attendance toggle row  (IN / AB / OUT)
───────────────────────────────────────────── */
function AttRow({ avatar, name, sub, status, setStatus, onClick }) {
  return (
    <div
      className="list-item fade-in"
      style={{ cursor: onClick ? "pointer" : "default" }}
      onClick={onClick}
    >
      <div className="avatar">{avatar}</div>
      <div className="item-info">
        <div className="item-name">{name}</div>
        <div className="item-sub">{sub}</div>
      </div>
      {setStatus ? (
        <div className="flex gap-8" onClick={(e) => e.stopPropagation()}>
          {STATUSES.map((s) => {
            const cfg = STATUS_CONFIG[s];
            const active = status === s;
            return (
              <button
                key={s}
                onClick={() => { haptic("light"); setStatus(s); }}
                style={{
                  padding: "5px 10px", borderRadius: 7,
                  fontSize: 12, fontWeight: 700, minWidth: 40,
                  border: active ? "none" : "1.5px solid var(--border)",
                  background: active ? cfg.bg : "var(--bg)",
                  color: active ? cfg.color : "var(--text-2)",
                  transition: "all 0.15s",
                }}
              >
                {cfg.label}
              </button>
            );
          })}
        </div>
      ) : (
        /* Summary badge when in "tap to view" mode */
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
          {status && (
            <span style={{
              padding: "4px 10px", borderRadius: 7,
              fontSize: 12, fontWeight: 700,
              background: STATUS_CONFIG[status]?.bg || "var(--bg)",
              color: STATUS_CONFIG[status]?.color || "var(--text-2)",
            }}>
              {STATUS_CONFIG[status]?.label || status}
            </span>
          )}
          <span style={{ fontSize: 18, color: "var(--text-3)" }}>›</span>
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────
   Inline attendance calendar (class-level)
───────────────────────────────────────────── */
function InlineCalendar({ classId, date, onDaySelect, tick }) {
  const month = date.slice(0, 7);
  const [year, mon] = month.split("-").map(Number);
  const daysInMonth  = new Date(year, mon, 0).getDate();
  const firstDayIdx  = new Date(year, mon - 1, 1).getDay();

  const dayStatus = useMemo(() => {
    const recs = DB.getAttByClassMonth(classId, month);
    const map = {};
    recs.forEach((rec) => {
      const d = parseInt(rec.date.split("-")[2], 10);
      const counts = { P: 0, A: 0, L: 0 };
      rec.records.forEach((r) => { if (counts[r.status] !== undefined) counts[r.status]++; });
      const total = counts.P + counts.A + counts.L;
      if (total === 0) return;
      map[d] = counts.A > 0 ? "A" : counts.L > 0 ? "L" : "P";
    });
    return map;
  }, [classId, month, tick]);

  const selectedDay = parseInt(date.split("-")[2], 10);
  const today = new Date();
  const todayDay = today.getFullYear() === year && today.getMonth() + 1 === mon ? today.getDate() : -1;
  const DAY_NAMES = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

  function goMonth(delta) {
    let y = year, m = mon + delta;
    if (m < 1)  { m = 12; y--; }
    if (m > 12) { m = 1;  y++; }
    const newMonth = `${y}-${String(m).padStart(2, "0")}`;
    const maxDay = new Date(y, m, 0).getDate();
    const d = Math.min(selectedDay, maxDay);
    onDaySelect(`${newMonth}-${String(d).padStart(2, "0")}`);
  }

  const cells = [];
  for (let i = 0; i < firstDayIdx; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
        <button onClick={() => goMonth(-1)} style={{ background: "none", border: "none", fontSize: 20, color: "var(--text-2)", padding: "4px 10px", borderRadius: 8, cursor: "pointer" }}>‹</button>
        <span style={{ fontWeight: 700, fontSize: 14, color: "var(--text)" }}>{MONTH_NAMES[mon - 1]} {year}</span>
        <button onClick={() => goMonth(1)} style={{ background: "none", border: "none", fontSize: 20, color: "var(--text-2)", padding: "4px 10px", borderRadius: 8, cursor: "pointer" }}>›</button>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 3, marginBottom: 3 }}>
        {DAY_NAMES.map((d) => (
          <div key={d} style={{ textAlign: "center", fontSize: 10, fontWeight: 700, color: "var(--text-3)", padding: "2px 0" }}>{d}</div>
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 3 }}>
        {cells.map((day, i) => {
          if (!day) return <div key={`e${i}`} />;
          const st = dayStatus[day];
          const cfg = st ? STATUS_CONFIG[st] : null;
          const isSelected = day === selectedDay;
          const isToday = day === todayDay;
          return (
            <button
              key={day}
              onClick={() => { const dd = String(day).padStart(2, "0"); onDaySelect(`${year}-${String(mon).padStart(2, "0")}-${dd}`); }}
              style={{
                position: "relative", aspectRatio: "1",
                display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                borderRadius: 8, border: "none", cursor: "pointer",
                background: isSelected ? "var(--primary)" : cfg ? cfg.bg + "22" : isToday ? "var(--primary-light)" : "var(--bg)",
                outline: isSelected ? "2px solid var(--primary)" : isToday && !isSelected ? "1.5px solid var(--primary)" : "none",
                outlineOffset: 1, transition: "background 0.15s, transform 0.1s",
              }}
            >
              <span style={{ fontSize: 12, fontWeight: isSelected || isToday ? 800 : 600, lineHeight: 1, color: isSelected ? "#fff" : isToday ? "var(--primary)" : "var(--text)" }}>{day}</span>
              {cfg && <span style={{ display: "block", width: 5, height: 5, borderRadius: "50%", marginTop: 2, background: isSelected ? "rgba(255,255,255,0.85)" : cfg.dot }} />}
            </button>
          );
        })}
      </div>
      <div style={{ display: "flex", gap: 14, marginTop: 8, justifyContent: "center" }}>
        {Object.entries(STATUS_CONFIG).map(([, v]) => (
          <div key={v.label} style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: v.dot, display: "inline-block" }} />
            <span style={{ fontSize: 10, color: "var(--text-2)", fontWeight: 600 }}>{v.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   INDIVIDUAL STUDENT ATTENDANCE CALENDAR
   Full monthly calendar showing that student's
   personal attendance record + holidays
───────────────────────────────────────────── */
function StudentAttCalendar({ student, classId, onBack }) {
  const [yearMon, setYearMon] = useState(() => {
    const t = new Date();
    return { year: t.getFullYear(), mon: t.getMonth() + 1 };
  });
  const { year, mon } = yearMon;
  const month = `${year}-${String(mon).padStart(2, "0")}`;

  const daysInMonth = new Date(year, mon, 0).getDate();
  const firstDayIdx = new Date(year, mon - 1, 1).getDay();

  const holidays = useMemo(() => DB.getHolidays(), []);

  // Build day→{status, holiday} map
  const dayData = useMemo(() => {
    const recs = DB.getAttByClassMonth(classId, month);
    const map = {};
    recs.forEach((rec) => {
      const d = parseInt(rec.date.split("-")[2], 10);
      const r = rec.records.find((r) => r.studentId === student.id);
      if (r) map[d] = { status: r.status };
    });
    // overlay holidays
    holidays.forEach((h) => {
      const hDate = h.startDate || h.date || "";
      if (hDate.startsWith(month)) {
        const d = parseInt(hDate.split("-")[2], 10);
        if (!map[d]) map[d] = {};
        map[d].holiday = h.name;
      }
    });
    return map;
  }, [classId, student.id, month, holidays]);

  // Stats for the month
  const stats = useMemo(() => {
    const s = { P: 0, A: 0, L: 0, H: 0 };
    for (let d = 1; d <= daysInMonth; d++) {
      const dd = dayData[d];
      if (!dd) continue;
      if (dd.holiday) { s.H++; continue; }
      if (dd.status) s[dd.status] = (s[dd.status] || 0) + 1;
    }
    const total = s.P + s.A + s.L;
    return { ...s, total, pct: total > 0 ? Math.round((s.P / total) * 100) : 0 };
  }, [dayData, daysInMonth]);

  function goMonth(delta) {
    let y = year, m = mon + delta;
    if (m < 1)  { m = 12; y--; }
    if (m > 12) { m = 1;  y++; }
    setYearMon({ year: y, mon: m });
  }

  const today = new Date();
  const todayDay = today.getFullYear() === year && today.getMonth() + 1 === mon ? today.getDate() : -1;
  const DAY_NAMES = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

  const cells = [];
  for (let i = 0; i < firstDayIdx; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  return (
    <div>
      {/* Header */}
      <div className="class-detail-header" style={{ marginBottom: 10 }}>
        <button className="back-btn" onClick={onBack}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 12H5M12 5l-7 7 7 7" />
          </svg>
        </button>
        <div className="class-detail-title">
          <div className="class-detail-name">{student.name}</div>
          <div className="class-detail-sub">Attendance Record</div>
        </div>
      </div>

      {/* Month summary stats */}
      <div className="att-personal-stats">
        <div className="att-ps-cell green">
          <div className="att-ps-val">{stats.P}</div>
          <div className="att-ps-lbl">Present</div>
        </div>
        <div className="att-ps-cell red">
          <div className="att-ps-val">{stats.A}</div>
          <div className="att-ps-lbl">Absent</div>
        </div>
        <div className="att-ps-cell orange">
          <div className="att-ps-val">{stats.L}</div>
          <div className="att-ps-lbl">Late</div>
        </div>
        <div className="att-ps-cell blue">
          <div className="att-ps-val">{stats.pct}%</div>
          <div className="att-ps-lbl">Rate</div>
        </div>
        {stats.H > 0 && (
          <div className="att-ps-cell purple">
            <div className="att-ps-val">{stats.H}</div>
            <div className="att-ps-lbl">Holidays</div>
          </div>
        )}
      </div>

      {/* Calendar card */}
      <div className="card" style={{ padding: "12px 10px" }}>
        {/* Month nav */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
          <button onClick={() => goMonth(-1)} style={{ background: "none", border: "none", fontSize: 22, color: "var(--text-2)", padding: "4px 10px", borderRadius: 8, cursor: "pointer" }}>‹</button>
          <span style={{ fontWeight: 700, fontSize: 15, color: "var(--text)" }}>{MONTH_NAMES[mon - 1]} {year}</span>
          <button onClick={() => goMonth(1)} style={{ background: "none", border: "none", fontSize: 22, color: "var(--text-2)", padding: "4px 10px", borderRadius: 8, cursor: "pointer" }}>›</button>
        </div>

        {/* Day headers */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 3, marginBottom: 4 }}>
          {DAY_NAMES.map((d) => (
            <div key={d} style={{ textAlign: "center", fontSize: 10, fontWeight: 700, color: "var(--text-3)" }}>{d}</div>
          ))}
        </div>

        {/* Day cells */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4 }}>
          {cells.map((day, i) => {
            if (!day) return <div key={`e${i}`} />;
            const dd = dayData[day];
            const st = dd?.status;
            const isHoliday = !!dd?.holiday;
            const cfg = st ? STATUS_CONFIG[st] : null;
            const isToday = day === todayDay;

            let bg = "var(--bg)";
            let textColor = "var(--text)";
            let dotColor = null;
            let outline = "none";

            if (isHoliday) {
              bg = "#ede7f6";
              textColor = "#6a1b9a";
              dotColor = "#9c27b0";
            } else if (cfg) {
              bg = cfg.bg + "25";
              dotColor = cfg.dot;
            }
            if (isToday) outline = "2px solid var(--primary)";

            return (
              <div
                key={day}
                title={dd?.holiday || ""}
                style={{
                  aspectRatio: "1", display: "flex", flexDirection: "column",
                  alignItems: "center", justifyContent: "center",
                  borderRadius: 9, background: bg,
                  outline, outlineOffset: 1,
                }}
              >
                <span style={{ fontSize: 12, fontWeight: isToday ? 800 : 600, lineHeight: 1, color: isToday ? "var(--primary)" : textColor }}>
                  {day}
                </span>
                {dotColor && (
                  <span style={{ display: "block", width: 5, height: 5, borderRadius: "50%", marginTop: 2, background: dotColor }} />
                )}
              </div>
            );
          })}
        </div>

        {/* Legend */}
        <div style={{ display: "flex", gap: 10, marginTop: 12, flexWrap: "wrap", justifyContent: "center" }}>
          {Object.entries(STATUS_CONFIG).map(([, v]) => (
            <div key={v.label} style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: v.dot, display: "inline-block" }} />
              <span style={{ fontSize: 10, color: "var(--text-2)", fontWeight: 600 }}>{v.label}</span>
            </div>
          ))}
          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#9c27b0", display: "inline-block" }} />
            <span style={{ fontSize: 10, color: "var(--text-2)", fontWeight: 600 }}>Holiday</span>
          </div>
        </div>
      </div>

      {/* Holiday list for the month */}
      {holidays.filter((h) => (h.startDate || h.date || "").startsWith(month)).length > 0 && (
        <div style={{ marginTop: 4 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text-2)", textTransform: "uppercase", letterSpacing: "0.4px", marginBottom: 6 }}>
            Holidays this month
          </div>
          {holidays.filter((h) => (h.startDate || h.date || "").startsWith(month)).map((h) => (
            <div key={h.id} className="card card-flat" style={{ padding: "8px 12px", marginBottom: 6, display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 18 }}>🗓️</span>
              <div>
                <div style={{ fontWeight: 600, fontSize: 13 }}>{h.name}</div>
                <div style={{ fontSize: 11, color: "var(--text-2)" }}>{DB.fmtDate(h.startDate || h.date)} · {h.type}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────
   INDIVIDUAL STAFF ATTENDANCE CALENDAR
───────────────────────────────────────────── */
function StaffAttCalendar({ staff, onBack }) {
  const [yearMon, setYearMon] = useState(() => {
    const t = new Date();
    return { year: t.getFullYear(), mon: t.getMonth() + 1 };
  });
  const { year, mon } = yearMon;
  const month = `${year}-${String(mon).padStart(2, "0")}`;

  const daysInMonth = new Date(year, mon, 0).getDate();
  const firstDayIdx = new Date(year, mon - 1, 1).getDay();

  const holidays = useMemo(() => DB.getHolidays(), []);

  const dayData = useMemo(() => {
    const allAtt = DB.getStaffAttendance();
    const map = {};
    allAtt
      .filter((a) => a.date.startsWith(month))
      .forEach((a) => {
        const d = parseInt(a.date.split("-")[2], 10);
        const r = a.records.find((r) => r.staffId === staff.id);
        if (r) map[d] = { status: r.status };
      });
    holidays.forEach((h) => {
      const hDate = h.startDate || h.date || "";
      if (hDate.startsWith(month)) {
        const d = parseInt(hDate.split("-")[2], 10);
        if (!map[d]) map[d] = {};
        map[d].holiday = h.name;
      }
    });
    return map;
  }, [staff.id, month, holidays]);

  const stats = useMemo(() => {
    const s = { P: 0, A: 0, L: 0, H: 0 };
    for (let d = 1; d <= daysInMonth; d++) {
      const dd = dayData[d];
      if (!dd) continue;
      if (dd.holiday) { s.H++; continue; }
      if (dd.status) s[dd.status] = (s[dd.status] || 0) + 1;
    }
    const total = s.P + s.A + s.L;
    return { ...s, total, pct: total > 0 ? Math.round((s.P / total) * 100) : 0 };
  }, [dayData, daysInMonth]);

  function goMonth(delta) {
    let y = year, m = mon + delta;
    if (m < 1)  { m = 12; y--; }
    if (m > 12) { m = 1;  y++; }
    setYearMon({ year: y, mon: m });
  }

  const today = new Date();
  const todayDay = today.getFullYear() === year && today.getMonth() + 1 === mon ? today.getDate() : -1;
  const DAY_NAMES = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

  const cells = [];
  for (let i = 0; i < firstDayIdx; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  return (
    <div>
      <div className="class-detail-header" style={{ marginBottom: 10 }}>
        <button className="back-btn" onClick={onBack}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 12H5M12 5l-7 7 7 7" />
          </svg>
        </button>
        <div className="class-detail-title">
          <div className="class-detail-name">{staff.name}</div>
          <div className="class-detail-sub">{staff.designation || staff.staffType} · Attendance</div>
        </div>
      </div>

      <div className="att-personal-stats">
        <div className="att-ps-cell green">
          <div className="att-ps-val">{stats.P}</div>
          <div className="att-ps-lbl">Present</div>
        </div>
        <div className="att-ps-cell red">
          <div className="att-ps-val">{stats.A}</div>
          <div className="att-ps-lbl">Absent</div>
        </div>
        <div className="att-ps-cell orange">
          <div className="att-ps-val">{stats.L}</div>
          <div className="att-ps-lbl">Late</div>
        </div>
        <div className="att-ps-cell blue">
          <div className="att-ps-val">{stats.pct}%</div>
          <div className="att-ps-lbl">Rate</div>
        </div>
        {stats.H > 0 && (
          <div className="att-ps-cell purple">
            <div className="att-ps-val">{stats.H}</div>
            <div className="att-ps-lbl">Holidays</div>
          </div>
        )}
      </div>

      <div className="card" style={{ padding: "12px 10px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
          <button onClick={() => goMonth(-1)} style={{ background: "none", border: "none", fontSize: 22, color: "var(--text-2)", padding: "4px 10px", borderRadius: 8, cursor: "pointer" }}>‹</button>
          <span style={{ fontWeight: 700, fontSize: 15, color: "var(--text)" }}>{MONTH_NAMES[mon - 1]} {year}</span>
          <button onClick={() => goMonth(1)} style={{ background: "none", border: "none", fontSize: 22, color: "var(--text-2)", padding: "4px 10px", borderRadius: 8, cursor: "pointer" }}>›</button>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 3, marginBottom: 4 }}>
          {DAY_NAMES.map((d) => (
            <div key={d} style={{ textAlign: "center", fontSize: 10, fontWeight: 700, color: "var(--text-3)" }}>{d}</div>
          ))}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4 }}>
          {cells.map((day, i) => {
            if (!day) return <div key={`e${i}`} />;
            const dd = dayData[day];
            const st = dd?.status;
            const isHoliday = !!dd?.holiday;
            const cfg = st ? STATUS_CONFIG[st] : null;
            const isToday = day === todayDay;
            let bg = "var(--bg)", textColor = "var(--text)", dotColor = null;
            if (isHoliday) { bg = "#ede7f6"; textColor = "#6a1b9a"; dotColor = "#9c27b0"; }
            else if (cfg) { bg = cfg.bg + "25"; dotColor = cfg.dot; }
            return (
              <div key={day} title={dd?.holiday || ""} style={{ aspectRatio: "1", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", borderRadius: 9, background: bg, outline: isToday ? "2px solid var(--primary)" : "none", outlineOffset: 1 }}>
                <span style={{ fontSize: 12, fontWeight: isToday ? 800 : 600, lineHeight: 1, color: isToday ? "var(--primary)" : textColor }}>{day}</span>
                {dotColor && <span style={{ display: "block", width: 5, height: 5, borderRadius: "50%", marginTop: 2, background: dotColor }} />}
              </div>
            );
          })}
        </div>
        <div style={{ display: "flex", gap: 10, marginTop: 12, flexWrap: "wrap", justifyContent: "center" }}>
          {Object.entries(STATUS_CONFIG).map(([, v]) => (
            <div key={v.label} style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: v.dot, display: "inline-block" }} />
              <span style={{ fontSize: 10, color: "var(--text-2)", fontWeight: 600 }}>{v.label}</span>
            </div>
          ))}
          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#9c27b0", display: "inline-block" }} />
            <span style={{ fontSize: 10, color: "var(--text-2)", fontWeight: 600 }}>Holiday</span>
          </div>
        </div>
      </div>

      {holidays.filter((h) => (h.startDate || h.date || "").startsWith(month)).length > 0 && (
        <div style={{ marginTop: 4 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text-2)", textTransform: "uppercase", letterSpacing: "0.4px", marginBottom: 6 }}>Holidays this month</div>
          {holidays.filter((h) => (h.startDate || h.date || "").startsWith(month)).map((h) => (
            <div key={h.id} className="card card-flat" style={{ padding: "8px 12px", marginBottom: 6, display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 18 }}>🗓️</span>
              <div>
                <div style={{ fontWeight: 600, fontSize: 13 }}>{h.name}</div>
                <div style={{ fontSize: 11, color: "var(--text-2)" }}>{DB.fmtDate(h.startDate || h.date)} · {h.type}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────
   Helper
───────────────────────────────────────────── */
function fmtDateDisplay(d) {
  if (!d) return "";
  const [y, m, day] = d.split("-");
  const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const DAYS = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  const dow = new Date(d).getDay();
  return `${DAYS[dow]}, ${parseInt(day, 10)} ${MONTHS[parseInt(m, 10) - 1]} ${y}`;
}

/* ─────────────────────────────────────────────
   STUDENTS ATTENDANCE TAB
   Step 1 — pick class, date → mark all students
   Tap a student row → step 2: personal calendar
───────────────────────────────────────────── */
function StudentsAttendanceTab({ tick, refresh, toast, classes, onClassOpenChange }) {
  const [classId, setClassId]   = useState("");
  const [date, setDate]         = useState(DB.today());
  const [stuStatus, setStuStatus] = useState({});
  const [focusStudent, setFocusStudent] = useState(null); // student object

  // Notify parent when a class opens/closes so outer swipe is blocked
  function selectClass(id) {
    setClassId(id);
    onClassOpenChange?.(!!id);
  }

  // swipe between classes (only active when a class is selected)
  const touchStartX = useRef(0);
  const touchStartY = useRef(0);
  const swipeDir    = useRef(null);
  const classIdx    = classes.findIndex((c) => c.id === classId);

  const students = useMemo(() => (classId ? DB.getStudentsByClass(classId) : []), [classId, tick]);
  const existing = useMemo(() => (classId && date ? DB.getAttByClassDate(classId, date) : null), [classId, date, tick]);

  useEffect(() => {
    const next = {};
    students.forEach((s) => {
      next[s.id] = existing?.records.find((r) => r.studentId === s.id)?.status || "A";
    });
    setStuStatus(next);
  }, [classId, date, tick]);

  function save() {
    if (!classId || !date) return toast("Select class and date");
    DB.saveAttendance(classId, date, students.map((s) => ({ studentId: s.id, status: stuStatus[s.id] || "A" })));
    toast("Attendance saved ✓");
    haptic("light");
    refresh();
  }

  function switchClass(delta) {
    const next = classIdx + delta;
    if (next >= 0 && next < classes.length) selectClass(classes[next].id);
  }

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
    // Only switch classes when a class is open; ignore if no class selected
    if (swipeDir.current !== "h" || !classId) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(dx) < 50) return;
    dx < 0 ? switchClass(1) : switchClass(-1);
  }

  // If focusStudent is set → show personal calendar
  if (focusStudent) {
    return (
      <StudentAttCalendar
        student={focusStudent}
        classId={classId}
        onBack={() => setFocusStudent(null)}
      />
    );
  }

  return (
    <div onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd}>
      {!classes.length ? (
        <PrereqBanner message="Add classes and students before marking attendance." />
      ) : (
        <>
          {/* Class selector + swipeable tabs */}
          <div className="card" style={{ paddingBottom: 12 }}>
            <Field label="Class">
              <Select
                value={classId}
                onChange={(v) => selectClass(v)}
                options={optionList(classes, "-- Select Class --")}
              />
            </Field>

            {/* Class tabs for quick switching */}
            {classes.length > 1 && classId && (
              <div className="class-tabs-wrap" style={{ marginTop: 8 }}>
                {classes.map((cls) => (
                  <button
                    key={cls.id}
                    className={`class-tab-pill${classId === cls.id ? " active" : ""}`}
                    onClick={() => selectClass(cls.id)}
                  >
                    {cls.displayName}
                  </button>
                ))}
              </div>
            )}

            {classId && (
              <>
                <div style={{ marginTop: 8, marginBottom: 4 }}>
                  <InlineCalendar
                    key={classId + tick}
                    classId={classId}
                    date={date}
                    onDaySelect={setDate}
                    tick={tick}
                  />
                </div>
                <div style={{ textAlign: "center", fontSize: 12, fontWeight: 700, color: "var(--primary)", marginBottom: 8, padding: "5px 10px", background: "var(--primary-light)", borderRadius: 8 }}>
                  {fmtDateDisplay(date)}
                </div>
                {students.length > 0 && (
                  <div className="flex gap-8">
                    <button className="btn btn-outline btn-sm" style={{ flex: 1 }}
                      onClick={() => setStuStatus(Object.fromEntries(students.map((s) => [s.id, "P"])))}>
                      All IN
                    </button>
                    <button className="btn btn-ghost btn-sm" style={{ flex: 1 }}
                      onClick={() => setStuStatus(Object.fromEntries(students.map((s) => [s.id, "A"])))}>
                      All AB
                    </button>
                  </div>
                )}
                {students.length === 0 && (
                  <div className="text-sm text-muted" style={{ padding: "4px 0" }}>No students in this class yet.</div>
                )}
              </>
            )}
          </div>

          {/* Swipe hint */}
          {classes.length > 1 && classId && (
            <div className="swipe-hint">
              {classIdx > 0 && <span>‹ {classes[classIdx - 1].displayName}</span>}
              <span style={{ flex: 1 }} />
              {classIdx < classes.length - 1 && <span>{classes[classIdx + 1].displayName} ›</span>}
            </div>
          )}

          {/* Student rows — tap to open personal calendar */}
          {students.map((s) => (
            <AttRow
              key={s.id}
              avatar={s.photo ? <img src={s.photo} alt="" /> : s.name.charAt(0)}
              name={s.name}
              sub={`Roll: ${s.rollNo || "—"} · tap to view calendar`}
              status={stuStatus[s.id]}
              setStatus={(st) => setStuStatus({ ...stuStatus, [s.id]: st })}
              onClick={() => setFocusStudent(s)}
            />
          ))}

          {classId && students.length > 0 && (
            <button className="btn btn-primary" onClick={save}>
              Save Attendance
            </button>
          )}
        </>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────
   STAFF ATTENDANCE TAB
   Flat list → tap staff member → personal calendar
───────────────────────────────────────────── */
function StaffAttendanceTab({ tick, refresh, toast, staffList }) {
  const [staffDate, setStaffDate]   = useState(DB.today());
  const [staffStatus, setStaffStatus] = useState({});
  const [focusStaff, setFocusStaff]   = useState(null);

  const exStaff = useMemo(() => (staffDate ? DB.getStaffAttByDate(staffDate) : null), [staffDate, tick]);

  useEffect(() => {
    const next = {};
    staffList.forEach((s) => {
      next[s.id] = exStaff?.records.find((r) => r.staffId === s.id)?.status || "A";
    });
    setStaffStatus(next);
  }, [staffDate, tick]);

  function saveStaff() {
    if (!staffDate) return toast("Select a date");
    DB.saveStaffAttendance(staffDate, staffList.map((s) => ({ staffId: s.id, status: staffStatus[s.id] || "A" })));
    toast("Staff attendance saved ✓");
    haptic("light");
    refresh();
  }

  if (focusStaff) {
    return <StaffAttCalendar staff={focusStaff} onBack={() => setFocusStaff(null)} />;
  }

  if (!staffList.length) {
    return <PrereqBanner message="Add staff members before marking staff attendance." />;
  }

  return (
    <>
      <div className="card">
        <div style={{ marginBottom: 8 }}>
          <label style={{ fontSize: 11, fontWeight: 700, color: "var(--text-2)", textTransform: "uppercase", letterSpacing: "0.4px", display: "block", marginBottom: 5 }}>Date</label>
          <input className="form-control" type="date" value={staffDate} onChange={(e) => setStaffDate(e.target.value)} />
        </div>
        <div className="flex gap-8" style={{ marginTop: 4 }}>
          <button className="btn btn-outline btn-sm" style={{ flex: 1 }} onClick={() => setStaffStatus(Object.fromEntries(staffList.map((s) => [s.id, "P"])))}>All IN</button>
          <button className="btn btn-ghost btn-sm" style={{ flex: 1 }} onClick={() => setStaffStatus(Object.fromEntries(staffList.map((s) => [s.id, "A"])))}>All AB</button>
        </div>
      </div>

      {staffList.map((s) => (
        <AttRow
          key={s.id}
          avatar={s.photo ? <img src={s.photo} alt="" /> : s.name.charAt(0).toUpperCase()}
          name={s.name}
          sub={`${s.designation || s.staffType} · tap to view calendar`}
          status={staffStatus[s.id]}
          setStatus={(st) => setStaffStatus({ ...staffStatus, [s.id]: st })}
          onClick={() => setFocusStaff(s)}
        />
      ))}

      <button className="btn btn-primary" onClick={saveStaff}>Save Staff Attendance</button>
    </>
  );
}

/* ─────────────────────────────────────────────
   Main page
───────────────────────────────────────────── */
export function AttendancePage({ tick, refresh, toast }) {
  const classes   = useMemo(() => DB.getClasses(),  [tick]);
  const staffList = useMemo(() => DB.getStaff(),    [tick]);
  const [tab, setTab] = useState("students");
  // Track whether a class is open inside the students tab so we can
  // suppress the students↔staff swipe and let the inner class swipe work.
  const [classOpen, setClassOpen] = useState(false);
  const { handlers, containerStyle, contentStyle, contentKey } = useSwipeTabs(
    ATT_TABS, tab, classOpen ? null : setTab,
  );

  const tabIdx = ATT_TABS.indexOf(tab);

  return (
    <>
      <Section title="Attendance" />
      <div className="tab-row">
        <button className={`tab-btn ${tab === "students" ? "active" : ""}`} onClick={() => setTab("students")}>Students</button>
        <button className={`tab-btn ${tab === "staff" ? "active" : ""}`} onClick={() => setTab("staff")}>Staff</button>
      </div>

      {/* Swipe hint — only show students↔staff hint when no class is open */}
      {!classOpen && (
        <div className="swipe-hint" style={{ justifyContent: "space-between", marginBottom: 4 }}>
          {tabIdx > 0 && <span>‹ {ATT_TABS[tabIdx - 1].charAt(0).toUpperCase() + ATT_TABS[tabIdx - 1].slice(1)}</span>}
          <span style={{ flex: 1 }} />
          {tabIdx < ATT_TABS.length - 1 && <span>{ATT_TABS[tabIdx + 1].charAt(0).toUpperCase() + ATT_TABS[tabIdx + 1].slice(1)} ›</span>}
        </div>
      )}

      <div {...handlers} style={containerStyle}>
        <div key={contentKey} style={contentStyle}>
          {tab === "students" && (
            <StudentsAttendanceTab
              tick={tick} refresh={refresh} toast={toast} classes={classes}
              onClassOpenChange={setClassOpen}
            />
          )}
          {tab === "staff" && (
            <StaffAttendanceTab tick={tick} refresh={refresh} toast={toast} staffList={staffList} />
          )}
        </div>
      </div>
    </>
  );
}
