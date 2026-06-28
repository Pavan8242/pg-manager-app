import React, { useMemo, useState } from "react";
import { DB } from "../../db.js";
import { STATUS_CONFIG, MONTH_NAMES, DAY_NAMES } from "./attendanceConfig.js";

export function StaffAttCalendar({ staff, onBack }) {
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
    const map    = {};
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

  const today    = new Date();
  const todayDay = today.getFullYear() === year && today.getMonth() + 1 === mon ? today.getDate() : -1;

  const cells = [];
  for (let i = 0; i < firstDayIdx; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const monthHolidays = holidays.filter((h) => (h.startDate || h.date || "").startsWith(month));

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
        <div className="att-ps-cell green"> <div className="att-ps-val">{stats.P}</div><div className="att-ps-lbl">Present</div></div>
        <div className="att-ps-cell red">   <div className="att-ps-val">{stats.A}</div><div className="att-ps-lbl">Absent</div></div>
        <div className="att-ps-cell orange"><div className="att-ps-val">{stats.L}</div><div className="att-ps-lbl">Late</div></div>
        <div className="att-ps-cell blue">  <div className="att-ps-val">{stats.pct}%</div><div className="att-ps-lbl">Rate</div></div>
        {stats.H > 0 && (
          <div className="att-ps-cell purple"><div className="att-ps-val">{stats.H}</div><div className="att-ps-lbl">Holidays</div></div>
        )}
      </div>

      <div className="card" style={{ padding: "12px 10px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
          <button onClick={() => goMonth(-1)} style={{ background: "none", border: "none", fontSize: 22, color: "var(--text-2)", padding: "4px 10px", borderRadius: 8, cursor: "pointer" }}>‹</button>
          <span style={{ fontWeight: 700, fontSize: 15, color: "var(--text)" }}>{MONTH_NAMES[mon - 1]} {year}</span>
          <button onClick={() => goMonth(1)}  style={{ background: "none", border: "none", fontSize: 22, color: "var(--text-2)", padding: "4px 10px", borderRadius: 8, cursor: "pointer" }}>›</button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 3, marginBottom: 4 }}>
          {DAY_NAMES.map((d) => (
            <div key={d} style={{ textAlign: "center", fontSize: 10, fontWeight: 700, color: "var(--text-3)" }}>{d}</div>
          ))}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4 }}>
          {cells.map((day, i) => {
            if (!day) return <div key={`e${i}`} />;
            const dd        = dayData[day];
            const st        = dd?.status;
            const isHoliday = !!dd?.holiday;
            const cfg       = st ? STATUS_CONFIG[st] : null;
            const isToday   = day === todayDay;
            let bg = "var(--bg)", textColor = "var(--text)", dotColor = null;
            if (isHoliday) { bg = "#ede7f6"; textColor = "#6a1b9a"; dotColor = "#9c27b0"; }
            else if (cfg)  { bg = cfg.bg + "25"; dotColor = cfg.dot; }
            return (
              <div key={day} title={dd?.holiday || ""} style={{
                aspectRatio: "1", display: "flex", flexDirection: "column",
                alignItems: "center", justifyContent: "center",
                borderRadius: 9, background: bg,
                outline: isToday ? "2px solid var(--primary)" : "none", outlineOffset: 1,
              }}>
                <span style={{ fontSize: 12, fontWeight: isToday ? 800 : 600, lineHeight: 1, color: isToday ? "var(--primary)" : textColor }}>
                  {day}
                </span>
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

      {monthHolidays.length > 0 && (
        <div style={{ marginTop: 4 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text-2)", textTransform: "uppercase", letterSpacing: "0.4px", marginBottom: 6 }}>
            Holidays this month
          </div>
          {monthHolidays.map((h) => (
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
