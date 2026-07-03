import React, { useState } from "react";
import { DB } from "../db.js";
import { money, optionList, printPage, sharePDF } from "../utils.js";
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

/* ── shared PDF + share buttons ── */
function ReportActions({ onPdf, getPdfHtml, reportTitle, school }) {
  async function handleShare() {
    try {
      await sharePDF(getPdfHtml(), reportTitle || `Report — ${school?.name || "School Manager"}`);
    } catch (err) {
      if (err?.name !== "AbortError") {
        console.error("Share failed:", err);
        onPdf();
      }
    }
  }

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
      {getPdfHtml && (
        <button
          className="btn btn-outline btn-sm"
          style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
          onClick={handleShare}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="18" cy="5" r="3" />
            <circle cx="6" cy="12" r="3" />
            <circle cx="18" cy="19" r="3" />
            <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
            <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
          </svg>
          Share
        </button>
      )}
    </div>
  );
}

function PdfBtn({ onClick }) {
  // Kept for backwards-compat but prefer <ReportActions> for new usage.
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

/* ── HTML escape helper (mirrors utils.js) ── */
function escHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/* ── builds the inner print-page HTML string for sharing ── */
function buildPageHtml({ schoolName, schoolLogo, title, subtitle, bodyHtml }) {
  const safeName     = escHtml(schoolName || "School Manager");
  const safeTitle    = escHtml(title || "");
  const safeSubtitle = subtitle ? escHtml(subtitle) : "";
  const logoHtml = schoolLogo
    ? `<img src="${escHtml(schoolLogo)}" style="height:52px;width:52px;object-fit:cover;border-radius:8px;margin-right:10px;vertical-align:middle;flex-shrink:0;" />`
    : "";
  const now = new Date().toLocaleString("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit", hour12: true,
  });
  return `
    <div class="print-page">
      <div class="print-header">
        <div class="print-school">
          ${logoHtml}
          <div>
            <div class="print-school-name">${safeName}</div>
            ${safeSubtitle ? `<div class="print-school-sub">${safeSubtitle}</div>` : ""}
          </div>
        </div>
        <div class="print-title-block">
          <div class="print-doc-title">${safeTitle}</div>
          <div class="print-date">Printed: ${now}</div>
        </div>
      </div>
      <div class="print-body">
        ${bodyHtml}
      </div>
      <div class="print-footer">
        ${safeName} &nbsp;·&nbsp; Generated on ${now}
      </div>
    </div>
  `;
}

/* ═══════════════════════════════ REPORT TABS ═══════════════════════════════ */

function StudentsReport({ classes, classId, setClassId, school }) {
  const rows = DB.getStudents().filter((s) => !classId || s.classId === classId);

  function buildBodyHtml() {
    const tableRows = rows.map((s, i) => [
      i + 1,
      s.name,
      DB.getClassById(s.classId)?.displayName || "—",
      s.rollNo || "—",
      s.fatherName || s.motherName || s.guardianName || "—",
      s.fatherMobile || s.motherMobile || s.guardianMobile || "—",
    ]);
    return tableHtml(["#", "Name", "Class", "Roll", "Parent", "Mobile"], tableRows);
  }

  function downloadPDF() {
    const today = new Date().toISOString().split("T")[0];
    const cls = classId ? DB.getClassById(classId)?.displayName : "All_Classes";
    printPage({
      schoolName: school?.name,
      schoolLogo: school?.logo,
      title: "Students Report",
      subtitle: classId ? DB.getClassById(classId)?.displayName : "All Classes",
      bodyHtml: buildBodyHtml(),
      fileName: `Students_Report_${(cls || "").replace(/[^a-zA-Z0-9]/g, "_")}_${today}`,
    });
  }

  function getPdfHtml() {
    const subtitle = classId ? DB.getClassById(classId)?.displayName : "All Classes";
    return buildPageHtml({ schoolName: school?.name, schoolLogo: school?.logo, title: "Students Report", subtitle, bodyHtml: buildBodyHtml() });
  }

  return (
    <>
      <Field label="Class">
        <Select value={classId} onChange={setClassId}
          options={optionList(classes, "All Classes")} />
      </Field>
      <ReportActions onPdf={downloadPDF} getPdfHtml={getPdfHtml}
        reportTitle={`Students Report — ${school?.name || "School Manager"}`} school={school} />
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

  function buildBodyHtml() {
    return tableHtml(
      ["Name", "Type", "Designation", "Salary", "Mobile"],
      rows.map((s) => [s.name, s.staffType, s.designation, money(s.salary), s.mobile || "—"]),
    );
  }

  function downloadPDF() {
    const today = new Date().toISOString().split("T")[0];
    printPage({
      schoolName: school?.name,
      schoolLogo: school?.logo,
      title: "Staff Report",
      bodyHtml: buildBodyHtml(),
      fileName: `Staff_Report_${today}`,
    });
  }

  function getPdfHtml() {
    return buildPageHtml({ schoolName: school?.name, schoolLogo: school?.logo, title: "Staff Report", bodyHtml: buildBodyHtml() });
  }

  return (
    <>
      <ReportActions onPdf={downloadPDF} getPdfHtml={getPdfHtml}
        reportTitle={`Staff Report — ${school?.name || "School Manager"}`} school={school} />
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

  function buildBodyHtml() {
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
    return summary + tableHtml(["Student", "Fee", "Paid", "Total", "Date", "Receipt #"], tRows);
  }

  function downloadPDF() {
    const today = new Date().toISOString().split("T")[0];
    printPage({
      schoolName: school?.name,
      schoolLogo: school?.logo,
      title: "Fee Collection Report",
      subtitle: from && to ? `${DB.fmtDate(from)} to ${DB.fmtDate(to)}` : "",
      bodyHtml: buildBodyHtml(),
      fileName: `Fee_Collection_${from || today}_to_${to || today}`,
    });
  }

  function getPdfHtml() {
    const subtitle = from && to ? `${DB.fmtDate(from)} to ${DB.fmtDate(to)}` : "";
    return buildPageHtml({ schoolName: school?.name, schoolLogo: school?.logo, title: "Fee Collection Report", subtitle, bodyHtml: buildBodyHtml() });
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
      <ReportActions onPdf={downloadPDF} getPdfHtml={getPdfHtml}
        reportTitle={`Fee Collection Report — ${school?.name || "School Manager"}`} school={school} />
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

  function buildBodyHtml() {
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
    return summary + tableHtml(
      ["Date", "Type", "Title", "Category", "Amount"],
      rows.map((e) => [DB.fmtDate(e.date), e.type, e.title, e.category, money(e.amount)]),
    );
  }

  function downloadPDF() {
    printPage({
      schoolName: school?.name,
      schoolLogo: school?.logo,
      title: "Expenses & Income Report",
      subtitle: month,
      bodyHtml: buildBodyHtml(),
      fileName: `Expenses_Income_${month}`,
    });
  }

  function getPdfHtml() {
    return buildPageHtml({ schoolName: school?.name, schoolLogo: school?.logo, title: "Expenses & Income Report", subtitle: month, bodyHtml: buildBodyHtml() });
  }

  return (
    <>
      <div className="card">
        <Input label="Month" type="month" value={month} onChange={setMonth} />
      </div>
      <ReportActions onPdf={downloadPDF} getPdfHtml={getPdfHtml}
        reportTitle={`Expenses Report — ${school?.name || "School Manager"}`} school={school} />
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
      const structure   = DB.getFeeStructureByClass(s.classId);
      const concessions = DB.getConcessionsByStudent(s.id);
      const { totalOwed, totalPaid, pending } = DB.getStudentFeeSummary(s.id, structure, concessions);
      return { s, paid: totalPaid, total: totalOwed, pending };
    })
    .filter((r) => r.pending > 0)
    .sort((a, b) => b.pending - a.pending);
  const grand = rows.reduce((t, r) => t + r.pending, 0);

  function buildBodyHtml() {
    const summary = `<div style="margin-bottom:12px;font-weight:700;font-size:14px;">
      Total Pending: <span style="color:#c62828">${money(grand)}</span>
    </div>`;
    return summary + tableHtml(
      ["Student", "Class", "Paid", "Total", "Pending"],
      rows.map((r) => [
        r.s.name,
        DB.getClassById(r.s.classId)?.displayName || "—",
        money(r.paid), money(r.total), money(r.pending),
      ]),
    );
  }

  function downloadPDF() {
    const today = new Date().toISOString().split("T")[0];
    printPage({
      schoolName: school?.name,
      schoolLogo: school?.logo,
      title: "Pending Fees Report",
      bodyHtml: buildBodyHtml(),
      fileName: `Pending_Fees_${today}`,
    });
  }

  function getPdfHtml() {
    return buildPageHtml({ schoolName: school?.name, schoolLogo: school?.logo, title: "Pending Fees Report", bodyHtml: buildBodyHtml() });
  }

  return (
    <>
      {rows.length > 0 && (
        <div className="stat-grid">
          <StatCard label="Total Pending" value={money(grand)} cls="red" />
        </div>
      )}
      <ReportActions onPdf={downloadPDF} getPdfHtml={getPdfHtml}
        reportTitle={`Pending Fees — ${school?.name || "School Manager"}`} school={school} />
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

  function buildBodyHtml() {
    return tableHtml(["Student", "Present", "Absent", "Late", "%"], tableRows);
  }

  function downloadPDF() {
    const clsName = classId ? (DB.getClassById(classId)?.displayName || "").replace(/[^a-zA-Z0-9]/g, "_") : "All";
    printPage({
      schoolName: school?.name,
      schoolLogo: school?.logo,
      title: "Attendance Report",
      subtitle: `${DB.getClassById(classId)?.displayName || "All"} · ${month}`,
      bodyHtml: buildBodyHtml(),
      fileName: `Attendance_${clsName}_${month}`,
    });
  }

  function getPdfHtml() {
    const subtitle = `${DB.getClassById(classId)?.displayName || "All"} · ${month}`;
    return buildPageHtml({ schoolName: school?.name, schoolLogo: school?.logo, title: "Attendance Report", subtitle, bodyHtml: buildBodyHtml() });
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
      <ReportActions onPdf={downloadPDF} getPdfHtml={getPdfHtml}
        reportTitle={`Attendance Report — ${school?.name || "School Manager"}`} school={school} />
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

    const today = new Date().toISOString().split("T")[0];
    const safeName = s.name.replace(/[^a-zA-Z0-9]/g, "_");
    const examName = exam ? exam.name.replace(/[^a-zA-Z0-9]/g, "_") : "All_Exams";
    printPage({
      schoolName: school?.name,
      schoolLogo: school?.logo,
      title: exam ? `${exam.name} — ${exam.type}` : "Result Card",
      subtitle: cls?.displayName,
      fileName: `Result_${safeName}_${examName}_${today}`,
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
    const today = new Date().toISOString().split("T")[0];
    const examName = examId ? (DB.getExamById(examId)?.name || "").replace(/[^a-zA-Z0-9]/g, "_") : "All_Exams";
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
      fileName: `Results_${examName}_${today}`,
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

      {rows.length > 0 && <ReportActions onPdf={downloadAllPDF} getPdfHtml={null}
        reportTitle={`Results Report — ${school?.name || "School Manager"}`} school={school} />}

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
