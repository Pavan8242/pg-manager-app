import React, { useEffect, useMemo, useState } from "react";
import { DB } from "../db.js";
import { optionList } from "../utils.js";
import {
  Section,
  AttRow,
  Input,
  Field,
  Select,
  PrereqBanner,
} from "../components/UI.jsx";

export function AttendancePage({ tick, refresh, toast }) {
  const classes = useMemo(() => DB.getClasses(), [tick]);
  const staffList = useMemo(() => DB.getStaff(), [tick]);
  const [tab, setTab] = useState("students");
  const [classId, setClassId] = useState("");
  const [date, setDate] = useState(DB.today());
  const [staffDate, setStaffDate] = useState(DB.today());
  const [stuStatus, setStuStatus] = useState({});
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

  useEffect(() => {
    const next = {};
    students.forEach((s) => {
      next[s.id] =
        existing?.records.find((r) => r.studentId === s.id)?.status || "P";
    });
    setStuStatus(next);
  }, [classId, date, tick]);

  useEffect(() => {
    const next = {};
    staffList.forEach((s) => {
      next[s.id] =
        exStaff?.records.find((r) => r.staffId === s.id)?.status || "P";
    });
    setStaffStatus(next);
  }, [staffDate, tick]);

  function save() {
    if (!classId || !date) return toast("Select class and date");
    DB.saveAttendance(
      classId,
      date,
      students.map((s) => ({
        studentId: s.id,
        status: stuStatus[s.id] || "A",
      })),
    );
    toast("Attendance saved ✓");
    refresh();
  }

  function saveStaff() {
    if (!staffDate) return toast("Select a date");
    DB.saveStaffAttendance(
      staffDate,
      staffList.map((s) => ({
        staffId: s.id,
        status: staffStatus[s.id] || "A",
      })),
    );
    toast("Staff attendance saved ✓");
    refresh();
  }

  return (
    <>
      <Section title="Attendance" />
      <div className="tab-row">
        <button
          className={`tab-btn ${tab === "students" ? "active" : ""}`}
          onClick={() => setTab("students")}
        >
          Students
        </button>
        <button
          className={`tab-btn ${tab === "staff" ? "active" : ""}`}
          onClick={() => setTab("staff")}
        >
          Staff
        </button>
      </div>

      {tab === "students" ? (
        <>
          {!classes.length ? (
            <PrereqBanner message="Add classes and students before marking attendance." />
          ) : (
            <>
              <div className="card">
                <Input
                  label="Date"
                  type="date"
                  value={date}
                  onChange={setDate}
                />
                <Field label="Class">
                  <Select
                    value={classId}
                    onChange={setClassId}
                    options={optionList(classes, "-- Select Class --")}
                  />
                </Field>
                {classId && DB.getStudentsByClass(classId).length === 0 && (
                  <div
                    className="text-sm text-muted"
                    style={{ padding: "6px 0" }}
                  >
                    No students in this class yet.
                  </div>
                )}
                {students.length > 0 && (
                  <button
                    className="btn btn-outline btn-sm"
                    onClick={() =>
                      setStuStatus(
                        Object.fromEntries(students.map((s) => [s.id, "P"])),
                      )
                    }
                  >
                    Mark All Present
                  </button>
                )}
              </div>
              {students.map((s) => (
                <AttRow
                  key={s.id}
                  avatar={s.photo ? <img src={s.photo} /> : s.name.charAt(0)}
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
      ) : (
        <>
          {!staffList.length ? (
            <PrereqBanner message="Add staff members before marking staff attendance." />
          ) : (
            <>
              <div className="card">
                <Input
                  label="Date"
                  type="date"
                  value={staffDate}
                  onChange={setStaffDate}
                />
                <button
                  className="btn btn-outline btn-sm"
                  onClick={() =>
                    setStaffStatus(
                      Object.fromEntries(staffList.map((s) => [s.id, "P"])),
                    )
                  }
                >
                  Mark All Present
                </button>
              </div>
              {staffList.map((s) => (
                <AttRow
                  key={s.id}
                  avatar={s.name.charAt(0).toUpperCase()}
                  name={s.name}
                  sub={s.designation || s.staffType}
                  status={staffStatus[s.id]}
                  setStatus={(st) =>
                    setStaffStatus({ ...staffStatus, [s.id]: st })
                  }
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
