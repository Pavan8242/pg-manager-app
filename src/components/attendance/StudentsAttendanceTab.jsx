import React, { useEffect, useMemo, useRef, useState } from "react";
import { DB } from "../../db.js";
import { optionList } from "../../utils.js";
import { haptic } from "../../utils/haptics.js";
import { Field, Select, PrereqBanner } from "../UI.jsx";
import { AttRow } from "./AttRow.jsx";
import { StudentAttCalendar } from "./StudentAttCalendar.jsx";
import { fmtDateDisplay } from "./attendanceConfig.js";

export function StudentsAttendanceTab({ tick, refresh, toast, classes, onClassOpenChange }) {
  const [classId, setClassId]     = useState("");
  const [date, setDate]           = useState(DB.today());
  const [stuStatus, setStuStatus] = useState({});
  const [focusStudent, setFocusStudent] = useState(null);

  function selectClass(id) {
    setClassId(id);
    onClassOpenChange?.(!!id);
  }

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
    if (swipeDir.current !== "h" || !classId) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(dx) < 50) return;
    dx < 0 ? switchClass(1) : switchClass(-1);
  }

  if (focusStudent) {
    return (
      <StudentAttCalendar
        student={focusStudent}
        classId={classId}
        tick={tick}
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
          <div className="card" style={{ paddingBottom: 12 }}>
            <Field label="Class">
              <Select
                value={classId}
                onChange={(v) => selectClass(v)}
                options={optionList(classes, "-- Select Class --")}
              />
            </Field>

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
                  <Field label="Date">
                    <input
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      style={{ width: "100%", padding: "8px 10px", borderRadius: 8, border: "1.5px solid var(--border)", background: "var(--bg)", color: "var(--text)", fontSize: 14 }}
                    />
                  </Field>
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

          {classes.length > 1 && classId && (
            <div className="swipe-hint">
              {classIdx > 0 && <span>‹ {classes[classIdx - 1].displayName}</span>}
              <span style={{ flex: 1 }} />
              {classIdx < classes.length - 1 && <span>{classes[classIdx + 1].displayName} ›</span>}
            </div>
          )}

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
            <button className="btn btn-primary" onClick={save}>Save Attendance</button>
          )}
        </>
      )}
    </div>
  );
}
