import React, { useMemo } from "react";
import { DB } from "../../db.js";
import { STATUS_CONFIG, MONTH_NAMES, DAY_NAMES } from "./attendanceConfig.js";

export function InlineCalendar({ classId, date, onDaySelect, tick }) {
  const month = date.slice(0, 7);
  const [year, mon] = month.split("-").map(Number);
  const daysInMonth = new Date(year, mon, 0).getDate();
  const firstDayIdx = new Date(year, mon - 1, 1).getDay();

  const dayStatus = useMemo(() => {
    const recs = DB.getAttByClassMonth(classId, month);
    const map  = {};
    recs.forEach((rec) => {
      const d      = parseInt(rec.date.split("-")[2], 10);
      const counts = { P: 0, A: 0, L: 0 };
      rec.records.forEach((r) => { if (counts[r.status] !== undefined) counts[r.status]++; });
      const total = counts.P + counts.A + counts.L;
      if (total === 0) return;
      map[d] = counts.A > 0 ? "A" : counts.L > 0 ? "L" : "P";
    });
    return map;
  }, [classId, month, tick]);

  const selectedDay = parseInt(date.split("-")[2], 10);
  const today       = new Date();
  const todayDay    = today.getFullYear() === year && today.getMonth() + 1 === mon ? today.getDate() : -1;

  function goMonth(delta) {
    let y = year, m = mon + delta;
    if (m < 1)  { m = 12; y--; }
    if (m > 12) { m = 1;  y++; }
    const newMonth = `${y}-${String(m).padStart(2, "0")}`;
    const maxDay   = new Date(y, m, 0).getDate();
    const d        = Math.min(selectedDay, maxDay);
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
        <button onClick={() => goMonth(1)}  style={{ background: "none", border: "none", fontSize: 20, color: "var(--text-2)", padding: "4px 10px", borderRadius: 8, cursor: "pointer" }}>›</button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 3, marginBottom: 3 }}>
        {DAY_NAMES.map((d) => (
          <div key={d} style={{ textAlign: "center", fontSize: 10, fontWeight: 700, color: "var(--text-3)", padding: "2px 0" }}>{d}</div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 3 }}>
        {cells.map((day, i) => {
          if (!day) return <div key={`e${i}`} />;
          const st         = dayStatus[day];
          const cfg        = st ? STATUS_CONFIG[st] : null;
          const isSelected = day === selectedDay;
          const isToday    = day === todayDay;
          return (
            <button
              key={day}
              onClick={() => {
                const dd = String(day).padStart(2, "0");
                onDaySelect(`${year}-${String(mon).padStart(2, "0")}-${dd}`);
              }}
              style={{
                position: "relative", aspectRatio: "1",
                display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                borderRadius: 8, border: "none", cursor: "pointer",
                background:   isSelected ? "var(--primary)" : cfg ? cfg.bg + "22" : isToday ? "var(--primary-light)" : "var(--bg)",
                outline:      isSelected ? "2px solid var(--primary)" : isToday && !isSelected ? "1.5px solid var(--primary)" : "none",
                outlineOffset: 1, transition: "background 0.15s, transform 0.1s",
              }}
            >
              <span style={{ fontSize: 12, fontWeight: isSelected || isToday ? 800 : 600, lineHeight: 1, color: isSelected ? "#fff" : isToday ? "var(--primary)" : "var(--text)" }}>
                {day}
              </span>
              {cfg && (
                <span style={{ display: "block", width: 5, height: 5, borderRadius: "50%", marginTop: 2, background: isSelected ? "rgba(255,255,255,0.85)" : cfg.dot }} />
              )}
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
