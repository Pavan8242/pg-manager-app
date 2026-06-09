import React, { useState } from "react";
import { DB } from "../db.js";
import { money, optionList } from "../utils.js";
import {
  Section,
  Input,
  Field,
  Select,
  StatCard,
  Empty,
  RptTable,
} from "../components/UI.jsx";
import { PrintIcon } from "../components/Icons.jsx";

function StudentsReport({ classes, classId, setClassId, exportRows }) {
  const rows = DB.getStudents().filter(
    (s) => !classId || s.classId === classId,
  );
  return (
    <>
      <Field label="Class">
        <Select
          value={classId}
          onChange={setClassId}
          options={optionList(classes, "All Classes")}
        />
      </Field>
      <button
        className="btn btn-outline btn-sm mb-8"
        onClick={() =>
          exportRows("students.csv", [
            ["Name", "Class", "Roll", "PEN", "Father", "Father Mobile", "Mother", "Mother Mobile", "Guardian", "Guardian Mobile"],
            ...rows.map((s) => [
              s.name,
              DB.getClassById(s.classId)?.displayName,
              s.rollNo,
              s.pen,
              s.fatherName,
              s.fatherMobile,
              s.motherName,
              s.motherMobile,
              s.guardianName,
              s.guardianMobile,
            ]),
          ])
        }
      >
        Export CSV
      </button>
      <RptTable
        headers={["#", "Name", "Class", "Roll", "Father/Mother", "Mobile"]}
        rows={rows.map((s, i) => [
          i + 1,
          s.name,
          DB.getClassById(s.classId)?.displayName || "—",
          s.rollNo || "—",
          s.fatherName || s.motherName || s.guardianName || "—",
          s.fatherMobile || s.motherMobile || s.guardianMobile || "—",
        ])}
      />
    </>
  );
}

function StaffReport({ exportRows }) {
  const rows = DB.getStaff();
  return (
    <>
      <button
        className="btn btn-outline btn-sm mb-8"
        onClick={() =>
          exportRows("staff.csv", [
            ["Name", "Type", "Designation", "Salary", "Mobile"],
            ...rows.map((s) => [
              s.name,
              s.staffType,
              s.designation,
              s.salary,
              s.mobile,
            ]),
          ])
        }
      >
        Export CSV
      </button>
      <RptTable
        headers={["Name", "Type", "Designation", "Salary", "Mobile"]}
        rows={rows.map((s) => [
          s.name,
          s.staffType,
          s.designation,
          money(s.salary),
          s.mobile,
        ])}
      />
    </>
  );
}

function FeesReport({ from, to, setFrom, setTo, exportRows }) {
  const rows = DB.getFees().filter(
    (f) => (!from || f.date >= from) && (!to || f.date <= to),
  );
  const total = rows.reduce((s, f) => s + Number(f.paidAmount || 0), 0);
  return (
    <>
      <div className="card">
        <Input label="From" type="date" value={from} onChange={setFrom} />
        <Input label="To" type="date" value={to} onChange={setTo} />
      </div>
      {rows.length > 0 && (
        <div className="stat-grid">
          <StatCard label="Total Collected" value={money(total)} cls="green" />
        </div>
      )}
      <button
        className="btn btn-outline btn-sm mb-8"
        onClick={() =>
          exportRows("fees.csv", [
            ["Student", "Fee", "Paid", "Total", "Date", "Receipt"],
            ...rows.map((f) => [
              DB.getStudentById(f.studentId)?.name || "Deleted",
              f.label || f.feeType,
              f.paidAmount,
              f.totalAmount,
              f.date,
              f.receiptNo || "",
            ]),
          ])
        }
      >
        Export CSV
      </button>
      <RptTable
        headers={["Student", "Fee", "Paid", "Total", "Date"]}
        rows={rows.map((f) => [
          DB.getStudentById(f.studentId)?.name || "Deleted",
          f.label || f.feeType,
          money(f.paidAmount),
          money(f.totalAmount),
          DB.fmtDate(f.date),
        ])}
      />
    </>
  );
}

function ExpensesReport({ month, setMonth, exportRows }) {
  const rows = DB.getExpenses().filter((i) => i.date.startsWith(month));
  return (
    <>
      <div className="card">
        <Input label="Month" type="month" value={month} onChange={setMonth} />
      </div>
      <button
        className="btn btn-outline btn-sm mb-8"
        onClick={() =>
          exportRows("expenses.csv", [
            ["Date", "Type", "Title", "Category", "Amount"],
            ...rows.map((e) => [e.date, e.type, e.title, e.category, e.amount]),
          ])
        }
      >
        Export CSV
      </button>
      <RptTable
        headers={["Date", "Type", "Title", "Category", "Amount"]}
        rows={rows.map((e) => [
          DB.fmtDate(e.date),
          e.type,
          e.title,
          e.category,
          money(e.amount),
        ])}
      />
    </>
  );
}

function PendingReport({ exportRows }) {
  const rows = DB.getStudents()
    .map((s) => {
      const fees = DB.getFeesByStudent(s.id);
      const paid = fees.reduce((t, f) => t + Number(f.paidAmount || 0), 0);
      const total = fees.reduce((t, f) => t + Number(f.totalAmount || 0), 0);
      return { s, paid, total, pending: total - paid };
    })
    .filter((r) => r.pending > 0)
    .sort((a, b) => b.pending - a.pending);
  const grand = rows.reduce((t, r) => t + r.pending, 0);
  return (
    <>
      {rows.length > 0 && (
        <div className="stat-grid">
          <StatCard label="Total Pending" value={money(grand)} cls="red" />
        </div>
      )}
      <button
        className="btn btn-outline btn-sm mb-8"
        onClick={() =>
          exportRows("pending_fees.csv", [
            ["Student", "Class", "Paid", "Total", "Pending"],
            ...rows.map((r) => [
              r.s.name,
              DB.getClassById(r.s.classId)?.displayName,
              r.paid,
              r.total,
              r.pending,
            ]),
          ])
        }
      >
        Export CSV
      </button>
      <RptTable
        headers={["Student", "Class", "Paid", "Total", "Pending"]}
        rows={rows.map((r) => [
          r.s.name,
          DB.getClassById(r.s.classId)?.displayName || "—",
          money(r.paid),
          money(r.total),
          money(r.pending),
        ])}
      />
    </>
  );
}

function AttendanceReport({
  classes,
  classId,
  setClassId,
  month,
  setMonth,
  exportRows,
}) {
  const students = classId ? DB.getStudentsByClass(classId) : [];
  const att = classId && month ? DB.getAttByClassMonth(classId, month) : [];
  const tableRows = students.map((s) => {
    let p = 0,
      a = 0,
      l = 0;
    att.forEach((day) => {
      const r = day.records.find((x) => x.studentId === s.id);
      if (r?.status === "P") p++;
      else if (r?.status === "A") a++;
      else if (r?.status === "L") l++;
    });
    return [
      s.name,
      p,
      a,
      l,
      att.length ? Math.round((p / att.length) * 100) + "%" : "—",
    ];
  });
  return (
    <>
      <div className="card">
        <Field label="Class">
          <Select
            value={classId}
            onChange={setClassId}
            options={optionList(classes, "-- Select Class --")}
          />
        </Field>
        <Input label="Month" type="month" value={month} onChange={setMonth} />
      </div>
      <button
        className="btn btn-outline btn-sm mb-8"
        onClick={() =>
          exportRows("attendance.csv", [
            ["Student", "Present", "Absent", "Leave", "%"],
            ...tableRows,
          ])
        }
      >
        Export CSV
      </button>
      <RptTable headers={["Student", "P", "A", "L", "%"]} rows={tableRows} />
    </>
  );
}

function ResultsReport({
  classes,
  classId,
  setClassId,
  examId,
  setExamId,
  exportRows,
  printCard,
}) {
  const exams = classId ? DB.getExamsByClass(classId) : DB.getExams();
  const students = classId ? DB.getStudentsByClass(classId) : DB.getStudents();
  const rows = students
    .map((s) => {
      const allMarks = DB.getMarks().filter(
        (m) => m.studentId === s.id && (!examId || m.examId === examId),
      );
      if (!allMarks.length) return null;
      const exam = examId ? DB.getExamById(examId) : null;
      const max = exam?.maxMark || 100;
      const pass = exam?.passMark || 35;
      const obtained = allMarks.reduce((t, m) => t + Number(m.obtained || 0), 0);
      const total = allMarks.length * max;
      const pct = total ? Math.round((obtained / total) * 100) : 0;
      // Fail if ANY subject is below passMark (not just overall %)
      const passed = allMarks.every((m) => Number(m.obtained || 0) >= pass);
      return {
        s,
        obtained,
        total,
        pct,
        grade: DB.getGrade(pct),
        passed,
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.pct - a.pct);

  return (
    <>
      <div className="card">
        <Field label="Class">
          <Select
            value={classId}
            onChange={(v) => {
              setClassId(v);
              setExamId("");
            }}
            options={optionList(classes, "All Classes")}
          />
        </Field>
        <Field label="Exam">
          <Select
            value={examId}
            onChange={setExamId}
            options={[
              { value: "", label: "-- All Exams --" },
              ...exams.map((e) => ({
                value: e.id,
                label: `${e.name} (${e.type})`,
              })),
            ]}
          />
        </Field>
      </div>
      <button
        className="btn btn-outline btn-sm mb-8"
        onClick={() =>
          exportRows("results.csv", [
            ["Rank", "Student", "Marks", "%", "Grade", "Result"],
            ...rows.map((r, i) => [
              i + 1,
              r.s.name,
              `${r.obtained}/${r.total}`,
              r.pct + "%",
              r.grade.g,
              r.passed ? "Pass" : "Fail",
            ]),
          ])
        }
      >
        Export CSV
      </button>
      {!rows.length ? (
        <Empty title="No marks found" sub="Select a class and exam" />
      ) : (
        <div className="table-wrap">
          <table className="report-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Student</th>
                <th>Marks</th>
                <th>%</th>
                <th>Grade</th>
                <th>Result</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.s.id}>
                  <td>
                    <b>{i + 1}</b>
                  </td>
                  <td>{r.s.name}</td>
                  <td>
                    {r.obtained}/{r.total}
                  </td>
                  <td>
                    <b>{r.pct}%</b>
                  </td>
                  <td>
                    <span className={`badge ${r.grade.cls}`}>{r.grade.g}</span>
                  </td>
                  <td>
                    <span
                      className={`badge ${r.passed ? "badge-green" : "badge-red"}`}
                    >
                      {r.passed ? "Pass" : "Fail"}
                    </span>
                  </td>
                  <td>
                    <button
                      className="btn btn-outline btn-xs"
                      style={{
                        display: "inline-flex",
                        gap: 4,
                        alignItems: "center",
                      }}
                      onClick={() => printCard(r.s.id, examId)}
                    >
                      <PrintIcon size={13} /> Print
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

export function ReportsPage({ tick, toast, school }) {
  const [tab, setTab] = useState("students");
  const [studentClass, setStudentClass] = useState("");
  const [feeFrom, setFeeFrom] = useState(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      .toISOString()
      .split("T")[0],
  );
  const [feeTo, setFeeTo] = useState(DB.today());
  const [expMonth, setExpMonth] = useState(DB.thisMonth());
  const [attClass, setAttClass] = useState("");
  const [attMonth, setAttMonth] = useState(DB.thisMonth());
  const [resClass, setResClass] = useState("");
  const [resExam, setResExam] = useState("");
  const classes = DB.getClasses();
  const TABS = [
    "students",
    "staff",
    "fees",
    "expenses",
    "pending",
    "attendance",
    "results",
  ];

  function exportRows(filename, rows) {
    if (rows.length <= 1) return toast("No data to export");
    const csv = rows
      .map((r) =>
        r.map((c) => '"' + String(c ?? "").replace(/"/g, '""') + '"').join(","),
      )
      .join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = filename;
    a.click();
    toast("Exported successfully");
  }

  function printCard(studentId, examId) {
    const s = DB.getStudentById(studentId);
    const cls = DB.getClassById(s.classId);
    const exam = examId ? DB.getExamById(examId) : null;
    const marks = DB.getMarks().filter(
      (m) => m.studentId === studentId && (!examId || m.examId === examId),
    );
    const maxMark = exam?.maxMark || 100;
    const passMark = exam?.passMark || 35;
    const obtained = marks.reduce((t, m) => t + Number(m.obtained || 0), 0);
    const total = marks.length * maxMark;
    const pct = total > 0 ? Math.round((obtained / total) * 100) : 0;
    const grade = DB.getGrade(pct);
    // Fail if ANY subject is below passMark
    const pass = marks.every((m) => Number(m.obtained || 0) >= passMark);
    const schoolName = school?.name || "School Manager";

    const subjectRows = marks
      .map((m) => {
        const mp = maxMark > 0 ? Math.round((m.obtained / maxMark) * 100) : 0;
        return `<tr><td>${m.subject}</td><td style="text-align:center">${m.obtained}</td><td style="text-align:center">${maxMark}</td><td style="text-align:center">${mp}%</td><td style="text-align:center">${DB.getGrade(mp).g}</td></tr>`;
      })
      .join("");

    document.getElementById("printArea").innerHTML = `
      <div class="report-card-print">
        <h2>${schoolName}</h2>
        <h3>${exam ? exam.name + " — " + exam.type : "Result"} · Report Card</h3>
        <table><tr><td><b>Name:</b> ${s.name}</td><td><b>Class:</b> ${cls?.displayName || "—"}</td></tr>
          <tr><td><b>Roll No:</b> ${s.rollNo || "—"}</td><td><b>Parent:</b> ${s.parentName}</td></tr></table>
        <table>
          <thead><tr><th>Subject</th><th>Marks</th><th>Max</th><th>%</th><th>Grade</th></tr></thead>
          <tbody>${subjectRows}</tbody>
        </table>
        <div class="summary-row">
          <div class="summary-box"><div class="summary-label">Total</div><div class="summary-value">${obtained}/${total}</div></div>
          <div class="summary-box"><div class="summary-label">Percentage</div><div class="summary-value">${pct}%</div></div>
          <div class="summary-box"><div class="summary-label">Grade</div><div class="summary-value">${grade.g}</div></div>
          <div class="summary-box"><div class="summary-label">Result</div><div class="summary-value" style="color:${pass ? "#2E7D32" : "#C62828"}">${pass ? "PASS" : "FAIL"}</div></div>
        </div>
      </div>`;
    document.getElementById("printArea").style.display = "block";
    window.print();
    document.getElementById("printArea").style.display = "none";
  }

  return (
    <>
      <Section title="Reports" />
      <div className="tab-row">
        {TABS.map((t) => (
          <button
            key={t}
            className={`tab-btn ${tab === t ? "active" : ""}`}
            onClick={() => setTab(t)}
          >
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>
      {tab === "students" && (
        <StudentsReport
          classes={classes}
          classId={studentClass}
          setClassId={setStudentClass}
          exportRows={exportRows}
        />
      )}
      {tab === "staff" && <StaffReport exportRows={exportRows} />}
      {tab === "fees" && (
        <FeesReport
          from={feeFrom}
          to={feeTo}
          setFrom={setFeeFrom}
          setTo={setFeeTo}
          exportRows={exportRows}
        />
      )}
      {tab === "expenses" && (
        <ExpensesReport
          month={expMonth}
          setMonth={setExpMonth}
          exportRows={exportRows}
        />
      )}
      {tab === "pending" && <PendingReport exportRows={exportRows} />}
      {tab === "attendance" && (
        <AttendanceReport
          classes={classes}
          classId={attClass}
          setClassId={setAttClass}
          month={attMonth}
          setMonth={setAttMonth}
          exportRows={exportRows}
        />
      )}
      {tab === "results" && (
        <ResultsReport
          classes={classes}
          classId={resClass}
          setClassId={setResClass}
          examId={resExam}
          setExamId={setResExam}
          exportRows={exportRows}
          printCard={printCard}
        />
      )}
    </>
  );
}
