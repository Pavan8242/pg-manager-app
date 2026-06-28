import React, { useMemo, useState } from "react";
import { DB } from "../db.js";
import { Section } from "../components/UI.jsx";
import { useSwipeTabs } from "../hooks/useSwipeTabs.js";
import { StudentsAttendanceTab } from "../components/attendance/StudentsAttendanceTab.jsx";
import { StaffAttendanceTab }    from "../components/attendance/StaffAttendanceTab.jsx";

const ATT_TABS = ["students", "staff"];

export function AttendancePage({ tick, refresh, toast }) {
  const classes   = useMemo(() => DB.getClasses(), [tick]);
  const staffList = useMemo(() => DB.getStaff(),   [tick]);
  const [tab, setTab]           = useState("students");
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
        <button className={`tab-btn ${tab === "staff"    ? "active" : ""}`} onClick={() => setTab("staff")}>Staff</button>
      </div>

      {/* Swipe hint — suppressed when a class is open (inner swipe takes over) */}
      {!classOpen && (
        <div className="swipe-hint" style={{ justifyContent: "space-between", marginBottom: 4 }}>
          {tabIdx > 0 && (
            <span>‹ {ATT_TABS[tabIdx - 1].charAt(0).toUpperCase() + ATT_TABS[tabIdx - 1].slice(1)}</span>
          )}
          <span style={{ flex: 1 }} />
          {tabIdx < ATT_TABS.length - 1 && (
            <span>{ATT_TABS[tabIdx + 1].charAt(0).toUpperCase() + ATT_TABS[tabIdx + 1].slice(1)} ›</span>
          )}
        </div>
      )}

      <div {...handlers} style={containerStyle}>
        <div key={contentKey} style={contentStyle}>
          {tab === "students" && (
            <StudentsAttendanceTab
              tick={tick} refresh={refresh} toast={toast}
              classes={classes} onClassOpenChange={setClassOpen}
            />
          )}
          {tab === "staff" && (
            <StaffAttendanceTab
              tick={tick} refresh={refresh} toast={toast} staffList={staffList}
            />
          )}
        </div>
      </div>
    </>
  );
}
