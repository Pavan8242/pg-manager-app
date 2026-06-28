import React, { useEffect, useMemo, useState } from "react";
import { DB } from "../../db.js";
import { haptic } from "../../utils/haptics.js";
import { PrereqBanner } from "../UI.jsx";
import { AttRow } from "./AttRow.jsx";
import { StaffAttCalendar } from "./StaffAttCalendar.jsx";

export function StaffAttendanceTab({ tick, refresh, toast, staffList }) {
  const [staffDate, setStaffDate]     = useState(DB.today());
  const [staffStatus, setStaffStatus] = useState({});
  const [focusStaff, setFocusStaff]   = useState(null);

  const exStaff = useMemo(
    () => (staffDate ? DB.getStaffAttByDate(staffDate) : null),
    [staffDate, tick],
  );

  useEffect(() => {
    const next = {};
    staffList.forEach((s) => {
      next[s.id] = exStaff?.records.find((r) => r.staffId === s.id)?.status || "A";
    });
    setStaffStatus(next);
  }, [staffDate, tick]);

  function saveStaff() {
    if (!staffDate) return toast("Select a date");
    DB.saveStaffAttendance(
      staffDate,
      staffList.map((s) => ({ staffId: s.id, status: staffStatus[s.id] || "A" })),
    );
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
          <label style={{ fontSize: 11, fontWeight: 700, color: "var(--text-2)", textTransform: "uppercase", letterSpacing: "0.4px", display: "block", marginBottom: 5 }}>
            Date
          </label>
          <input className="form-control" type="date" value={staffDate}
            onChange={(e) => setStaffDate(e.target.value)} />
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
