import React, { useMemo } from "react";
import { DB } from "../db.js";
import { money } from "../utils.js";
import { StatCard } from "./UI.jsx";
import { DrawerIcon } from "./SideDrawer.jsx";

const QA_ITEMS = [
  { id: "classes", label: "Classes", icon: "classes", color: "" },
  { id: "students", label: "Students", icon: "students", color: "green" },
  { id: "staff", label: "Staff", icon: "staff", color: "" },
  { id: "fees", label: "Fees", icon: "fees", color: "green" },
  { id: "expenses", label: "Expenses", icon: "expenses", color: "orange" },
  { id: "attendance", label: "Attendance", icon: "attendance", color: "" },
  { id: "exams", label: "Exams", icon: "exams", color: "purple" },
  { id: "reports", label: "Reports", icon: "reports", color: "blue" },
  { id: "settings", label: "Settings", icon: "settings", color: "gray" },
];

export function Dashboard({ setPage, tick, school }) {
  const stats = useMemo(() => {
    const students = DB.getStudents();
    const staff = DB.getStaff();
    const fees = DB.getFees();
    const expenses = DB.getExpenses().filter(
      (i) => i.type === "expense" && i.date.startsWith(DB.thisMonth()),
    );
    const collected = fees.reduce((s, f) => s + Number(f.paidAmount || 0), 0);
    const total = fees.reduce((s, f) => s + Number(f.totalAmount || 0), 0);
    const todayAtt = DB.getAttendance().filter((a) => a.date === DB.today());
    let present = 0,
      totalAtt = 0;
    todayAtt.forEach((a) =>
      a.records.forEach((r) => {
        totalAtt++;
        if (r.status === "P") present++;
      }),
    );
    return {
      students: students.length,
      staff: staff.length,
      collected,
      pending: Math.max(0, total - collected),
      expenses: expenses.reduce((s, i) => s + Number(i.amount || 0), 0),
      attendance: totalAtt ? Math.round((present / totalAtt) * 100) + "%" : "—",
    };
  }, [tick]);

  return (
    <>
      <div className="welcome-card">
        {school.logo && (
          <div className="welcome-logo">
            <img src={school.logo} alt="logo" />
          </div>
        )}
        <div className="welcome-name">{school.name}</div>
        <div className="welcome-date">
          {new Date().toLocaleDateString("en-IN", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </div>
      </div>
      <div className="stat-grid">
        <StatCard label="Students" value={stats.students} />
        <StatCard label="Attendance" value={stats.attendance} />
        <StatCard
          label="Collected"
          value={money(stats.collected)}
          cls="green"
        />
        <StatCard label="Pending" value={money(stats.pending)} cls="orange" />
        <StatCard label="Staff" value={stats.staff} />
        <StatCard label="Expenses" value={money(stats.expenses)} cls="red" />
      </div>
      <div className="section-header">
        <div className="section-title">Modules</div>
      </div>
      <div className="qa-grid">
        {QA_ITEMS.map(({ id, label, icon, color }) => (
          <button key={id} className="qa-btn" onClick={() => setPage(id)}>
            <div className={`qa-icon-wrap ${color}`}>
              <DrawerIcon name={icon} />
            </div>
            <span className="qa-label">{label}</span>
          </button>
        ))}
      </div>
    </>
  );
}
