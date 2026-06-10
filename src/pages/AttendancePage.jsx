import React, { useEffect, useMemo, useState } from "react";
import { DB } from "../db.js";
import { optionList } from "../utils.js";
import { Section, Field, Select, PrereqBanner } from "../components/UI.jsx";

/* ─────────────────────────────────────────────
   Status config  P=IN  A=AB  L=OUT
───────────────────────────────────────────── */
const STATUS_CONFIG = {
  P: { label: "IN",  bg: "var(--success)", color: "#fff", dot: "#2e7d32" },
  A: { label: "AB",  bg: "var(--danger)",  color: "#fff", dot: "#c62828" },
  L: { label: "OUT", bg: "var(--warning)", color: "#fff", dot: "#e65100" },
};
const STATUSES = ["P", "A", "L"];

/* ─────────────────────────────────────────────
   Attendance toggle row  (IN / AB / OUT)
───────────────────────────────────────────── */
function AttRow({ avatar, name, sub, status, setStatus }) {
  return (
    <div className="list-item fade-in">
      <div className="avatar">{avatar}</div>
      <div className="item-info">
        <div className="item-name">{name}</div>
        <div className="item-sub">{sub}</div>
      </div>
      <div className="flex gap-8">
        {STATUSES.map((s) => {
          const cfg = STATUS_CONFIG[s];
          const active = status === s;
          return (
            <button
              key={s}
              onClick={() => setStatus(s)}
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
    </div>
  );
}

/* ─────────────────────────────────────────────
   Inline attendance calendar
   Shows the current month's attendance as
   coloured dots/fills. Tap a day → select it.
───────────────────────────────────────────── */
function InlineCalendar({ classId, date, onDaySelect, tick }) {
  const month = date.slice(0, 7);           // "YYYY-MM"
  const [year, mon] = month.split("-").map(Number);
  const daysInMonth  = new Date(year, mon, 0).getDate();
  const firstDayIdx  = new Date(year, mon - 1, 1).getDay(); // 0=Sun

  // Build day→status map from saved records for this class+month
  const dayStatus = useMemo(() => {
    const recs = DB.getAttByClassMonth(classId, month);
    const map = {};
    recs.forEach((rec) => {
      const d = parseInt(rec.date.split("-")[2], 10);
      // summary status = majority: if all present → P, any absent → A, else L
      const counts = { P: 0, A: 0, L: 0 };
      rec.records.forEach((r) => { if (counts[r.status] !== undefined) counts[r.status]++; });
      const total = counts.P + counts.A + counts.L;
      if (total === 0) return;
      // dominant status for the day dot
      map[d] = counts.A > 0 ? "A" : counts.L > 0 ? "L" : "P";
    });
    return map;
  }, [classId, month, tick]);

  const selectedDay = parseInt(date.split("-")[2], 10);
  const today = new Date();
  const todayDay = today.getFullYear() === year && today.getMonth() + 1 === mon
    ? today.getDate() : -1;

  const DAY_NAMES = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

  // Navigate months
  function goMonth(delta) {
    let y = year, m = mon + delta;
    if (m < 1)  { m = 12; y--; }
    if (m > 12) { m = 1;  y++; }
    const newMonth = `${y}-${String(m).padStart(2, "0")}`;
    // keep day clamped to valid range
    const maxDay = new Date(y, m, 0).getDate();
    const d = Math.min(selectedDay, maxDay);
    onDaySelect(`${newMonth}-${String(d).padStart(2, "0")}`);
  }

  const MONTH_NAMES = [
    "January","February","March","April","May","June",
    "July","August","September","October","November","December",
  ];

  // build cells
  const cells = [];
  for (let i = 0; i < firstDayIdx; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  return (
    <div style={{ marginBottom: 10 }}>
      {/* Month header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
        <button
          onClick={() => goMonth(-1)}
          style={{ background: "none", border: "none", fontSize: 20, color: "var(--text-2)",
            padding: "4px 10px", borderRadius: 8, cursor: "pointer" }}
        >‹</button>
        <span style={{ fontWeight: 700, fontSize: 14, color: "var(--text)" }}>
          {MONTH_NAMES[mon - 1]} {year}
        </span>
        <button
          onClick={() => goMonth(1)}
          style={{ background: "none", border: "none", fontSize: 20, color: "var(--text-2)",
            padding: "4px 10px", borderRadius: 8, cursor: "pointer" }}
        >›</button>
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
          const st = dayStatus[day];          // "P" | "A" | "L" | undefined
          const cfg = st ? STATUS_CONFIG[st] : null;
          const isSelected = day === selectedDay;
          const isToday = day === todayDay;

          return (
            <button
              key={day}
              onClick={() => {
                const dd = String(day).padStart(2, "0");
                onDaySelect(`${year}-${String(mon).padStart(2, "0")}-${dd}`);
              }}
              style={{
                position: "relative",
                aspectRatio: "1",
                display: "flex", flexDirection: "column",
                alignItems: "center", justifyContent: "center",
                borderRadius: 8, border: "none", cursor: "pointer",
                background: isSelected
                  ? "var(--primary)"
                  : cfg
                  ? cfg.bg + "22"          // 13 % opacity tint of status colour
                  : isToday
                  ? "var(--primary-light)"
                  : "var(--bg)",
                outline: isSelected ? "2px solid var(--primary)" : isToday && !isSelected ? "1.5px solid var(--primary)" : "none",
                outlineOffset: 1,
                transition: "background 0.15s, transform 0.1s",
              }}
            >
              <span style={{
                fontSize: 12, fontWeight: isSelected || isToday ? 800 : 600, lineHeight: 1,
                color: isSelected ? "#fff" : isToday ? "var(--primary)" : "var(--text)",
              }}>
                {day}
              </span>

              {/* Coloured dot under the number */}
              {cfg && (
                <span style={{
                  display: "block", width: isSelected ? 5 : 5, height: isSelected ? 5 : 5,
                  borderRadius: "50%", marginTop: 2,
                  background: isSelected ? "rgba(255,255,255,0.85)" : cfg.dot,
                }} />
              )}
            </button>
          );
        })}
      </div>

      {/* Legend */}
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
   Month helpers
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
   Main page
───────────────────────────────────────────── */
export function AttendancePage({ tick, refresh, toast }) {
  const classes   = useMemo(() => DB.getClasses(),  [tick]);
  const staffList = useMemo(() => DB.getStaff(),    [tick]);

  // shared tab: "students" | "staff"
  const [tab, setTab] = useState("students");

  // student attendance state
  const [classId, setClassId] = useState("");
  const [date,    setDate]    = useState(DB.today());
  const [stuStatus, setStuStatus] = useState({});

  // staff attendance state
  const [staffDate,   setStaffDate]   = useState(DB.today());
  const [staffStatus, setStaffStatus] = useState({});

  const students = useMemo(
    () => (classId ? DB.getStudentsByClass(classId) : []),
    [classId, tick],
  );
  const existing = useMemo(
    () => (classId && date ? DB.getAttByClassDate(classId, date) : null),
    [classId, date, tick],
  );
  const exStaff = useMemo(
    () => (staffDate ? DB.getStaffAttByDate(staffDate) : null),
    [staffDate, tick],
  );

  // Populate toggle states when class / date / tick changes
  useEffect(() => {
    const next = {};
    students.forEach((s) => {
      next[s.id] = existing?.records.find((r) => r.studentId === s.id)?.status || "A";
    });
    setStuStatus(next);
  }, [classId, date, tick]);

  useEffect(() => {
    const next = {};
    staffList.forEach((s) => {
      next[s.id] = exStaff?.records.find((r) => r.staffId === s.id)?.status || "A";
    });
    setStaffStatus(next);
  }, [staffDate, tick]);

  function save() {
    if (!classId || !date) return toast("Select class and date");
    DB.saveAttendance(classId, date,
      students.map((s) => ({ studentId: s.id, status: stuStatus[s.id] || "A" })),
    );
    toast("Attendance saved ✓");
    refresh();
  }

  function saveStaff() {
    if (!staffDate) return toast("Select a date");
    DB.saveStaffAttendance(staffDate,
      staffList.map((s) => ({ staffId: s.id, status: staffStatus[s.id] || "A" })),
    );
    toast("Staff attendance saved ✓");
    refresh();
  }

  return (
    <>
      <Section title="Attendance" />

      {/* Tab selector */}
      <div className="tab-row">
        <button className={`tab-btn ${tab === "students" ? "active" : ""}`} onClick={() => setTab("students")}>
          Students
        </button>
        <button className={`tab-btn ${tab === "staff" ? "active" : ""}`} onClick={() => setTab("staff")}>
          Staff
        </button>
      </div>

      {/* ── STUDENTS TAB ── */}
      {tab === "students" && (
        <>
          {!classes.length ? (
            <PrereqBanner message="Add classes and students before marking attendance." />
          ) : (
            <>
              {/* Controls card — class picker + calendar integrated */}
              <div className="card" style={{ paddingBottom: 12 }}>
                <Field label="Class">
                  <Select
                    value={classId}
                    onChange={(v) => { setClassId(v); }}
                    options={optionList(classes, "-- Select Class --")}
                  />
                </Field>

                {/* Calendar: always shown once a class is selected */}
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
                    {/* Selected date label */}
                    <div style={{
                      textAlign: "center", fontSize: 12, fontWeight: 700,
                      color: "var(--primary)", marginBottom: 8,
                      padding: "5px 10px", background: "var(--primary-light)",
                      borderRadius: 8,
                    }}>
                      {fmtDateDisplay(date)}
                    </div>

                    {/* Bulk buttons */}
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

                    {classId && students.length === 0 && (
                      <div className="text-sm text-muted" style={{ padding: "4px 0" }}>
                        No students in this class yet.
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Student rows */}
              {students.map((s) => (
                <AttRow
                  key={s.id}
                  avatar={s.photo ? <img src={s.photo} alt="" /> : s.name.charAt(0)}
                  name={s.name}
                  sub={`Roll: ${s.rollNo || "—"}`}
                  status={stuStatus[s.id]}
                  setStatus={(st) => setStuStatus({ ...stuStatus, [s.id]: st })}
                />
              ))}

              {classId && students.length > 0 && (
                <button className="btn btn-primary" onClick={save}>
                  Save Attendance
                </button>
              )}
            </>
          )}
        </>
      )}

      {/* ── STAFF TAB ── */}
      {tab === "staff" && (
        <>
          {!staffList.length ? (
            <PrereqBanner message="Add staff members before marking staff attendance." />
          ) : (
            <>
              <div className="card">
                <div style={{ marginBottom: 8 }}>
                  {/* Minimal date nav for staff — simple date input */}
                  <label style={{ fontSize: 11, fontWeight: 700, color: "var(--text-2)",
                    textTransform: "uppercase", letterSpacing: "0.4px", display: "block", marginBottom: 5 }}>
                    Date
                  </label>
                  <input
                    className="form-control"
                    type="date"
                    value={staffDate}
                    onChange={(e) => setStaffDate(e.target.value)}
                  />
                </div>
                <div className="flex gap-8" style={{ marginTop: 4 }}>
                  <button className="btn btn-outline btn-sm" style={{ flex: 1 }}
                    onClick={() => setStaffStatus(Object.fromEntries(staffList.map((s) => [s.id, "P"])))}>
                    All IN
                  </button>
                  <button className="btn btn-ghost btn-sm" style={{ flex: 1 }}
                    onClick={() => setStaffStatus(Object.fromEntries(staffList.map((s) => [s.id, "A"])))}>
                    All AB
                  </button>
                </div>
              </div>

              {staffList.map((s) => (
                <AttRow
                  key={s.id}
                  avatar={s.name.charAt(0).toUpperCase()}
                  name={s.name}
                  sub={s.designation || s.staffType}
                  status={staffStatus[s.id]}
                  setStatus={(st) => setStaffStatus({ ...staffStatus, [s.id]: st })}
                />
              ))}

              <button className="btn btn-primary" onClick={saveStaff}>
                Save Staff Attendance
              </button>
            </>
          )}
        </>
      )}
    </>
  );
}
