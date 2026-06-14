import React, { useState } from "react";
import { DB } from "../db.js";
import { money, optionList, printPage } from "../utils.js";
import {
  Section,
  Input,
  Field,
  Select,
  StatCard,
  Empty,
  RptTable,
} from "../components/UI.jsx";
import { useSwipeTabs } from "../hooks/useSwipeTabs.js";

const REPORT_TABS = ["students", "staff", "fees", "expenses", "pending", "attendance", "results"];

/* ── shared PDF + WhatsApp share buttons ── */
function ReportActions({ onPdf, waText }) {
  return (
    <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
      <button className="btn btn-outline btn-sm" onClick={onPdf}
        style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
          <path d="M14 2v6h6M12 18v-6M9 15l3 3 3-3" />
        </svg>
        Download PDF
      </button>
      {waText && (
        <a
          className="btn btn-outline btn-sm"
          style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "#25D366", borderColor: "#25D366" }}
          href={`https://wa.me/?text=${encodeURIComponent(waText)}`}
          target="_blank"
          rel="noreferrer"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="#25D366" stroke="none">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
            <path d="M12 0C5.373 0 0 5.373 0 12c0 2.135.558 4.14 1.535 5.876L0 24l6.335-1.506A11.95 11.95 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.885 0-3.644-.52-5.148-1.424l-.369-.217-3.763.895.956-3.668-.24-.381A9.955 9.955 0 012 12C2 6.477 6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z"/>
          </svg>
          Share
        </a>
      )}
    </div>
  );
}

function PdfBtn({ onClick }) {
  return (
    <button className="btn btn-outline btn-sm mb-8" onClick={onClick}
      style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
        <path d="M14 2v6h6M12 18v-6M9 15l3 3 3-3" />
      </svg>
      Download PDF
    </button>
  );
}

/* ── generic table HTML builder ── */
function tableHtml(headers, rows) {
  if (!rows.length) return "<p style='color:#888;'>No records found.</p>";
  const ths = headers.map((h) => `<th>${h}</th>`).join("");
  const trs = rows
    .map((r) => `<tr>${r.map((c) => `<td>${c ?? "—"}</td>`).join("")}</tr>`)
    .join("");
  return `<table class="print-table"><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table>`;
}

/* ═══════════════════════════════ REPORT TABS ═══════════════════════════════ */

function StudentsReport({ classes, classId, setClassId, school }) {
  const rows = DB.getStudents().filter((s) => !classId || s.classId === classId);

  function downloadPDF() {
    const tableRows = rows.map((s, i) => [
      i + 1,
      s.name,
      DB.getClassById(s.classId)?.displayName || "—",
      s.rollNo || "—",
      s.fatherName || s.motherName || s.guardianName || "—",
      s.fatherMobile || s.motherMobile || s.guardianMobile || "—",
    ]);
    printPage({
      schoolName: school?.name,
      schoolLogo: school?.logo,
      title: "Students Report",
      subtitle: classId ? DB.getClassById(classId)?.displayName : "All Classes",
      bodyHtml: tableHtml(["#", "Name", "Class", "Roll", "Parent", "Mobile"], tableRows),
    });
  }

  return (
    <>
      <Field label="Class">
        <Select value={classId} onChange={setClassId}
          options={optionList(classes, "All Classes")} />
      </Field>
      <ReportActions onPdf={downloadPDF} waText={`Students Report — ${school?.name || "School Manager"}\nTotal students: ${rows.length}\nGenerated on ${new Date().toLocaleDateString("en-IN")}`} />
      <RptTable
        headers={["#", "Name", "Class", "Roll", "Parent", "Mobile"]}
        rows={rows.map((s, i) => [
          i + 1, s.name,
          DB.getClassById(s.classId)?.displayName || "—",
          s.rollNo || "—",
          s.fatherName || s.motherName || s.guardianName || "—",
          s.fatherMobile || s.motherMobile || s.guardianMobile || "—",
        ])}
      />
    </>
  );
}

function StaffReport({ school }) {
  const rows = DB.getStaff();

  function downloadPDF() {
    printPage({
      schoolName: school?.name,
      schoolLogo: school?.logo,
      title: "Staff Report",
      bodyHtml: tableHtml(
        ["Name", "Type", "Designation", "Salary", "Mobile"],
        rows.map((s) => [s.name, s.staffType, s.designation, money(s.salary), s.mobile || "—"]),
      ),
    });
  }

  return (
    <>
      <ReportActions onPdf={downloadPDF} waText={`Staff Report — ${school?.name || "School Manager"}\nTotal staff: ${rows.length}\nGenerated on ${new Date().toLocaleDateString("en-IN")}`} />
      <RptTable
        headers={["Name", "Type", "Designation", "Salary", "Mobile"]}
        rows={rows.map((s) => [s.name, s.staffType, s.designation, money(s.salary), s.mobile || "—"])}
      />
    </>
  );
}

function FeesReport({ from, to, setFrom, setTo, school }) {
  const rows = DB.getFees().filter(
    (f) => (!from || f.date >= from) && (!to || f.date <= to),
  );
  const total = rows.reduce((s, f) => s + Number(f.paidAmount || 0), 0);

  function downloadPDF() {
    const tRows = rows.map((f) => [
      DB.getStudentById(f.studentId)?.name || "Deleted",
      f.label || f.feeType,
      money(f.paidAmount),
      money(f.totalAmount),
      DB.fmtDate(f.date),
      f.receiptNo || "—",
    ]);
    const summary = `<div style="margin-bottom:12px;font-weight:700;font-size:14px;">
      Total Collected: <span style="color:#2e7d32">${money(total)}</span>
    </div>`;
    printPage({
      schoolName: school?.name,
      schoolLogo: school?.logo,
      title: "Fee Collection Report",
      subtitle: from && to ? `${DB.fmtDate(from)} to ${DB.fmtDate(to)}` : "",
      bodyHtml: summary + tableHtml(
        ["Student", "Fee", "Paid", "Total", "Date", "Receipt #"],
        tRows,
      ),
    });
  }

  return (
    <>
      <div className="card">
        <Input label="From" type="date" value={from} onChange={setFrom} />
        <Input label="To"   type="date" value={to}   onChange={setTo}   />
      </div>
      {rows.length > 0 && (
        <div className="stat-grid">
          <StatCard label="Total Collected" value={money(total)} cls="green" />
        </div>
      )}
      <ReportActions onPdf={downloadPDF} waText={`Fee Report — ${school?.name || "School Manager"}\nTotal collected: ${money(total)}\nRecords: ${rows.length}\nGenerated on ${new Date().toLocaleDateString("en-IN")}`} />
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

function ExpensesReport({ month, setMonth, school }) {
  const rows = DB.getExpenses().filter(
    (i) => i.type !== "budget" && i.date.startsWith(month),
  );
  const income  = rows.filter((r) => r.type === "income").reduce((s, i) => s + Number(i.amount), 0);
  const expense = rows.filter((r) => r.type === "expense").reduce((s, i) => s + Number(i.amount), 0);

  function downloadPDF() {
    const summary = `
      <div class="summary-row">
        <div class="summary-cell">
          <div class="summary-label">Income</div>
          <div class="summary-value green">${money(income)}</div>
        </div>
        <div class="summary-cell">
          <div class="summary-label">Expense</div>
          <div class="summary-value red">${money(expense)}</div>
        </div>
        <div class="summary-cell">
          <div class="summary-label">Balance</div>
          <div class="summary-value ${income - expense >= 0 ? "green" : "red"}">${money(income - expense)}</div>
        </div>
      </div>`;
    printPage({
      schoolName: school?.name,
      schoolLogo: school?.logo,
      title: "Expenses & Income Report",
      subtitle: month,
      bodyHtml: summary + tableHtml(
        ["Date", "Type", "Title", "Category", "Amount"],
        rows.map((e) => [DB.fmtDate(e.date), e.type, e.title, e.category, money(e.amount)]),
      ),
    });
  }

  return (
    <>
      <div className="card">
        <Input label="Month" type="month" value={month} onChange={setMonth} />
      </div>
      <ReportActions onPdf={downloadPDF} waText={`Expenses Report — ${school?.name || "School Manager"}\nMonth: ${month}\nIncome: ${money(income)} | Expense: ${money(expense)} | Balance: ${money(income - expense)}\nGenerated on ${new Date().toLocaleDateString("en-IN")}`} />
      <RptTable
        headers={["Date", "Type", "Title", "Category", "Amount"]}
        rows={rows.map((e) => [DB.fmtDate(e.date), e.type, e.title, e.category, money(e.amount)])}
      />
    </>
  );
}

function PendingReport({ school }) {
  const rows = DB.getStudents()
    .map((s) => {
      const fees  = DB.getFeesByStudent(s.id);
      const paid  = fees.reduce((t, f) => t + Number(f.paidAmount  || 0), 0);
      const total = fees.reduce((t, f) => t + Number(f.totalAmount || 0), 0);
      return { s, paid, total, pending: total - paid };
    })
    .filter((r) => r.pending > 0)
    .sort((a, b) => b.pending - a.pending);
  const grand = rows.reduce((t, r) => t + r.pending, 0);

  function downloadPDF() {
    const summary = `<div style="margin-bottom:12px;font-weight:700;font-size:14px;">
      Total Pending: <span style="color:#c62828">${money(grand)}</span>
    </div>`;
    printPage({
      schoolName: school?.name,
      schoolLogo: school?.logo,
      title: "Pending Fees Report",
      bodyHtml: summary + tableHtml(
        ["Student", "Class", "Paid", "Total", "Pending"],
        rows.map((r) => [
          r.s.name,
          DB.getClassById(r.s.classId)?.displayName || "—",
          money(r.paid), money(r.total), money(r.pending),
        ]),
      ),
    });
  }

  return (
    <>
      {rows.length > 0 && (
        <div className="stat-grid">
          <StatCard label="Total Pending" value={money(grand)} cls="red" />
        </div>
      )}
      <ReportActions onPdf={downloadPDF} waText={`Pending Fees — ${school?.name || "School Manager"}\nTotal pending: ${money(grand)}\nStudents: ${rows.length}\nGenerated on ${new Date().toLocaleDateString("en-IN")}`} />
      <RptTable
        headers={["Student", "Class", "Paid", "Total", "Pending"]}
        rows={rows.map((r) => [
          r.s.name,
          DB.getClassById(r.s.classId)?.displayName || "—",
          money(r.paid), money(r.total), money(r.pending),
        ])}
      />
    </>
  );
}

function AttendanceReport({ classes, classId, setClassId, month, setMonth, school }) {
  const students = classId ? DB.getStudentsByClass(classId) : [];
  const att      = classId && month ? DB.getAttByClassMonth(classId, month) : [];

  const tableRows = students.map((s) => {
    let p = 0, a = 0, l = 0;
    att.forEach((day) => {
      const r = day.records.find((x) => x.studentId === s.id);
      if (r?.status === "P") p++;
      else if (r?.status === "A") a++;
      else if (r?.status === "L") l++;
    });
    return [s.name, p, a, l, att.length ? Math.round((p / att.length) * 100) + "%" : "—"];
  });

  function downloadPDF() {
    printPage({
      schoolName: school?.name,
      schoolLogo: school?.logo,
      title: "Attendance Report",
      subtitle: `${DB.getClassById(classId)?.displayName || "All"} · ${month}`,
      bodyHtml: tableHtml(["Student", "Present", "Absent", "Late", "%"], tableRows),
    });
  }

  return (
    <>
      <div className="card">
        <Field label="Class">
          <Select value={classId} onChange={setClassId}
            options={optionList(classes, "-- Select Class --")} />
        </Field>
        <Input label="Month" type="month" value={month} onChange={setMonth} />
      </div>
      <ReportActions onPdf={downloadPDF} waText={`Attendance Report — ${school?.name || "School Manager"}\nClass: ${DB.getClassById(classId)?.displayName || "All"} · Month: ${month}\nStudents: ${tableRows.length}\nGenerated on ${new Date().toLocaleDateString("en-IN")}`} />
      <RptTable headers={["Student", "P", "A", "L", "%"]} rows={tableRows} />
    </>
  );
}

function ResultsReport({ classes, classId, setClassId, examId, setExamId, school }) {
  const exams    = classId ? DB.getExamsByClass(classId) : DB.getExams();
  const students = classId ? DB.getStudentsByClass(classId) : DB.getStudents();

  const rows = students
    .map((s) => {
      const allMarks = DB.getMarks().filter(
        (m) => m.studentId === s.id && (!examId || m.examId === examId),
      );
      if (!allMarks.length) return null;
      const exam     = examId ? DB.getExamById(examId) : null;
      const maxMark  = exam?.maxMark  || 100;
      const passMark = exam?.passMark || 35;
      const obtained = allMarks.reduce((t, m) => t + Number(m.obtained || 0), 0);
      const total    = allMarks.length * maxMark;
      const pct      = total ? Math.round((obtained / total) * 100) : 0;
      const passed   = allMarks.every((m) => Number(m.obtained || 0) >= passMark);
      return { s, obtained, total, pct, grade: DB.getGrade(pct), passed };
    })
    .filter(Boolean)
    .sort((a, b) => b.pct - a.pct);

  function printSingleCard(studentId) {
    const s   = DB.getStudentById(studentId);
    if (!s) return;
    const cls  = DB.getClassById(s.classId);
    const exam = examId ? DB.getExamById(examId) : null;
    const marks = DB.getMarks().filter(
      (m) => m.studentId === studentId && (!examId || m.examId === examId),
    );
    const maxMark  = exam?.maxMark  || 100;
    const passMark = exam?.passMark || 35;
    const obtained = marks.reduce((t, m) => t + Number(m.obtained || 0), 0);
    const total    = marks.length * maxMark;
    const pct      = total > 0 ? Math.round((obtained / total) * 100) : 0;
    const grade    = DB.getGrade(pct);
    const passed   = marks.every((m) => Number(m.obtained || 0) >= passMark);
    const parent   = s.fatherName || s.motherName || s.guardianName || "—";

    const subjectRows = marks.map((m) => {
      const mp = maxMark > 0 ? Math.round((Number(m.obtained) / maxMark) * 100) : 0;
      const subPass = Number(m.obtained) >= passMark;
      return `<tr>
        <td>${m.subject}</td>
        <td style="text-align:center;font-weight:700;color:${subPass ? "#2e7d32" : "#c62828"}">${m.obtained}</td>
        <td style="text-align:center">${maxMark}</td>
        <td style="text-align:center">${mp}%</td>
        <td style="text-align:center"><span style="padding:2px 8px;border-radius:12px;font-size:11px;font-weight:700;background:${subPass ? "#e8f5e9" : "#ffebee"};color:${subPass ? "#2e7d32" : "#c62828"}">${DB.getGrade(mp).g}</span></td>
      </tr>`;
    }).join("");

    const logoHtml = school?.logo
      ? `<img src="${school.logo}" style="height:50px;width:50px;object-fit:cover;border-radius:8px;margin-right:12px;vertical-align:middle;" />`
      : "";

    printPage({
      schoolName: school?.name,
      schoolLogo: school?.logo,
      title: exam ? `${exam.name} — ${exam.type}` : "Result Card",
      subtitle: cls?.displayName,
      bodyHtml: `
        <div class="result-card-header">
          <div style="display:table;width:100%;">
            <div style="display:table-cell;vertical-align:middle;width:64px;padding-right:14px;">
              <div style="width:56px;height:56px;border-radius:50%;background:#1565c0;color:#fff;display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:700;overflow:hidden;">
                ${s.photo ? `<img src="${s.photo}" style="width:56px;height:56px;border-radius:50%;object-fit:cover;display:block;" />` : s.name.charAt(0)}
              </div>
            </div>
            <div style="display:table-cell;vertical-align:middle;">
              <div style="font-size:17px;font-weight:700;">${s.name}</div>
              <div style="font-size:12px;color:#555;margin-top:3px;">Class: ${cls?.displayName || "—"} &nbsp;|&nbsp; Roll: ${s.rollNo || "—"} &nbsp;|&nbsp; Parent: ${parent}</div>
            </div>
          </div>
        </div>

        <table class="print-table">
          <thead><tr>
            <th>Subject</th>
            <th style="text-align:center;">Marks</th>
            <th style="text-align:center;">Max</th>
            <th style="text-align:center;">%</th>
            <th style="text-align:center;">Grade</th>
          </tr></thead>
          <tbody>${subjectRows}</tbody>
        </table>

        <div class="result-stats-row">
          <div class="result-stat">
            <div class="result-stat-label">Total</div>
            <div class="result-stat-value">${obtained}/${total}</div>
          </div>
          <div class="result-stat">
            <div class="result-stat-label">Percentage</div>
            <div class="result-stat-value">${pct}%</div>
          </div>
          <div class="result-stat">
            <div class="result-stat-label">Grade</div>
            <div class="result-stat-value">${grade.g}</div>
          </div>
          <div class="result-stat ${passed ? "pass" : "fail"}">
            <div class="result-stat-label">Result</div>
            <div class="result-stat-value" style="color:${passed ? "#2e7d32" : "#c62828"};">${passed ? "PASS" : "FAIL"}</div>
          </div>
        </div>

        <div style="margin-top:28px;border-top:1px dashed #ccc;padding-top:12px;font-size:11px;color:#888;text-align:center;">
          Signature: _________________________ &nbsp;&nbsp;&nbsp;&nbsp; Date: _________________________
        </div>`,
    });
  }

  function downloadAllPDF() {
    printPage({
      schoolName: school?.name,
      schoolLogo: school?.logo,
      title: "Results Report",
      subtitle: examId ? DB.getExamById(examId)?.name : "All Exams",
      bodyHtml: tableHtml(
        ["Rank", "Student", "Class", "Marks", "%", "Grade", "Result"],
        rows.map((r, i) => [
          i + 1, r.s.name,
          DB.getClassById(r.s.classId)?.displayName || "—",
          `${r.obtained}/${r.total}`,
          r.pct + "%",
          r.grade.g,
          r.passed ? "Pass" : "Fail",
        ]),
      ),
    });
  }

  return (
    <>
      <div className="card">
        <Field label="Class">
          <Select
            value={classId}
            onChange={(v) => { setClassId(v); setExamId(""); }}
            options={optionList(classes, "All Classes")}
          />
        </Field>
        <Field label="Exam">
          <Select
            value={examId}
            onChange={setExamId}
            options={[
              { value: "", label: "-- All Exams --" },
              ...exams.map((e) => ({ value: e.id, label: `${e.name} (${e.type})` })),
            ]}
          />
        </Field>
      </div>

      {rows.length > 0 && <PdfBtn onClick={downloadAllPDF} />}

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
                  <td><b>{i + 1}</b></td>
                  <td>{r.s.name}</td>
                  <td>{r.obtained}/{r.total}</td>
                  <td><b>{r.pct}%</b></td>
                  <td><span className={`badge ${r.grade.cls}`}>{r.grade.g}</span></td>
                  <td>
                    <span className={`badge ${r.passed ? "badge-green" : "badge-red"}`}>
                      {r.passed ? "Pass" : "Fail"}
                    </span>
                  </td>
                  <td>
                    <button
                      className="btn btn-outline btn-xs"
                      style={{ display: "inline-flex", gap: 4, alignItems: "center" }}
                      onClick={() => printSingleCard(r.s.id)}
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none"
                        stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
                        <path d="M14 2v6h6M12 18v-6M9 15l3 3 3-3"/>
                      </svg>
                      PDF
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

/* ═══════════════════════════════ PAGE ═══════════════════════════════ */

export function ReportsPage({ tick, toast, school }) {
  const [tab, setTab]             = useState("students");
  const [studentClass, setStudentClass] = useState("");
  const [feeFrom, setFeeFrom]     = useState(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      .toISOString().split("T")[0],
  );
  const [feeTo,   setFeeTo]       = useState(DB.today());
  const [expMonth, setExpMonth]   = useState(DB.thisMonth());
  const [attClass, setAttClass]   = useState("");
  const [attMonth, setAttMonth]   = useState(DB.thisMonth());
  const [resClass, setResClass]   = useState("");
  const [resExam,  setResExam]    = useState("");
  const classes = DB.getClasses();

  const { handlers, containerStyle, contentStyle, contentKey } = useSwipeTabs(REPORT_TABS, tab, setTab);
  const tabIdx = REPORT_TABS.indexOf(tab);

  return (
    <>
      <Section title="Reports" />
      <div className="tab-row">
        {REPORT_TABS.map((t) => (
          <button key={t}
            className={`tab-btn ${tab === t ? "active" : ""}`}
            onClick={() => setTab(t)}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {/* Swipe hint */}
      <div className="swipe-hint" style={{ justifyContent: "space-between", marginBottom: 4 }}>
        {tabIdx > 0 && <span>‹ {REPORT_TABS[tabIdx - 1].charAt(0).toUpperCase() + REPORT_TABS[tabIdx - 1].slice(1)}</span>}
        <span style={{ flex: 1 }} />
        {tabIdx < REPORT_TABS.length - 1 && <span>{REPORT_TABS[tabIdx + 1].charAt(0).toUpperCase() + REPORT_TABS[tabIdx + 1].slice(1)} ›</span>}
      </div>

      <div {...handlers} style={containerStyle}>
        <div key={contentKey} style={contentStyle}>
          {tab === "students"   && <StudentsReport   classes={classes} classId={studentClass} setClassId={setStudentClass} school={school} />}
          {tab === "staff"      && <StaffReport      school={school} />}
          {tab === "fees"       && <FeesReport       from={feeFrom} to={feeTo} setFrom={setFeeFrom} setTo={setFeeTo} school={school} />}
          {tab === "expenses"   && <ExpensesReport   month={expMonth} setMonth={setExpMonth} school={school} />}
          {tab === "pending"    && <PendingReport    school={school} />}
          {tab === "attendance" && <AttendanceReport classes={classes} classId={attClass} setClassId={setAttClass} month={attMonth} setMonth={setAttMonth} school={school} />}
          {tab === "results"    && <ResultsReport    classes={classes} classId={resClass} setClassId={setResClass} examId={resExam} setExamId={setResExam} school={school} />}
        </div>
      </div>
    </>
  );
}
