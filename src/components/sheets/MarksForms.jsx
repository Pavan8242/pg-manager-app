import React, { useState } from "react";
import { DB } from "../../db.js";
import { haptic } from "../../utils/haptics.js";
import { Input, Empty } from "../UI.jsx";

/* ── MARKS ENTRY FORM ── */
export function MarksForm({ sheet, close, refresh, toast }) {
  const exam = sheet.item;
  const students = DB.getStudentsByClass(exam.classId);
  const [expandedId, setExpandedId] = useState(students.length > 0 ? students[0].id : null);
  const [marks, setMarks] = useState(() => {
    const next = {};
    students.forEach((s) =>
      exam.subjects.forEach((sub) => {
        next[`${s.id}_${sub}`] =
          DB.getMarksByStudentExam(s.id, exam.id).find((m) => m.subject === sub)?.obtained ?? "";
      }),
    );
    return next;
  });

  function save() {
    for (const s of students)
      for (const sub of exam.subjects) {
        const val = marks[`${s.id}_${sub}`];
        if (val === "") continue;
        const obtained = Number(val);
        if (!Number.isFinite(obtained) || obtained < 0 || obtained > exam.maxMark)
          return toast("Marks must be between 0 and max marks");
        DB.saveMark({ studentId: s.id, examId: exam.id, subject: sub, obtained });
      }
    toast("Marks saved");
    haptic("light");
    refresh();
    close();
  }

  function studentSummary(s) {
    const entered = exam.subjects.filter((sub) => marks[`${s.id}_${sub}`] !== "");
    if (!entered.length) return "No marks entered";
    const total = entered.reduce((sum, sub) => sum + Number(marks[`${s.id}_${sub}`] || 0), 0);
    return `${entered.length}/${exam.subjects.length} subjects · ${total} marks`;
  }

  return (
    <>
      <div className="text-sm text-muted mb-8">
        {exam.name} · Max: {exam.maxMark} · Pass: {exam.passMark}
      </div>
      {!students.length ? (
        <Empty title="No students in this class" />
      ) : (
        students.map((s) => {
          const isOpen = expandedId === s.id;
          return (
            <div key={s.id} className="card" style={{ marginBottom: 8, padding: 0, overflow: "hidden" }}>
              <div
                style={{
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  padding: "12px 14px", cursor: "pointer",
                  background: isOpen ? "var(--primary-light)" : "var(--surface)",
                  borderBottom: isOpen ? "1px solid var(--border)" : "none",
                }}
                onClick={() => setExpandedId(isOpen ? null : s.id)}
              >
                <div>
                  <div className="font-bold" style={{ fontSize: 14, color: isOpen ? "var(--primary)" : "var(--text)" }}>
                    {s.name}
                    {s.rollNo && (
                      <span className="text-muted" style={{ fontWeight: 400, marginLeft: 5, fontSize: 12 }}>
                        Roll {s.rollNo}
                      </span>
                    )}
                  </div>
                  {!isOpen && (
                    <div className="text-xs text-muted" style={{ marginTop: 2 }}>{studentSummary(s)}</div>
                  )}
                </div>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
                  stroke={isOpen ? "var(--primary)" : "var(--text-3)"} strokeWidth="2.5"
                  strokeLinecap="round" strokeLinejoin="round"
                  style={{ flexShrink: 0, transition: "transform 0.2s", transform: isOpen ? "rotate(180deg)" : "rotate(0deg)" }}>
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </div>
              {isOpen && (
                <div style={{ padding: "12px 14px" }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    {exam.subjects.map((sub) => (
                      <Input key={sub} label={`${sub} (/${exam.maxMark})`} type="number"
                        value={marks[`${s.id}_${sub}`]}
                        onChange={(v) => setMarks({ ...marks, [`${s.id}_${sub}`]: v })} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })
      )}
      <button className="btn btn-primary" onClick={save}>Save Marks</button>
    </>
  );
}

/* ── VIEW MARKS FORM — class-wise results table ── */
export function ViewMarksForm({ sheet }) {
  const exam = sheet.item;
  const students = DB.getStudentsByClass(exam.classId);

  const matrix = students.map((s) => {
    const subMarks = {};
    exam.subjects.forEach((sub) => {
      const m = DB.getMarksByStudentExam(s.id, exam.id).find((x) => x.subject === sub);
      subMarks[sub] = m ? m.obtained : null;
    });
    const entered = Object.values(subMarks).filter((v) => v !== null);
    const total = entered.reduce((a, b) => a + b, 0);
    const max = entered.length * exam.maxMark;
    const pass = entered.length === exam.subjects.length &&
      exam.subjects.every((sub) => subMarks[sub] >= exam.passMark);
    const pct = max > 0 ? Math.round((total / max) * 100) : null;
    return { student: s, subMarks, total, max, pass, pct, entered: entered.length };
  });

  if (!students.length) return <Empty title="No students in this class" />;

  const allEntered = matrix.every((r) => r.entered === exam.subjects.length);

  return (
    <>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
        <span className="badge badge-blue">{exam.name}</span>
        <span className="badge badge-gray">{DB.getClassById(exam.classId)?.displayName}</span>
        <span className="badge badge-gray">Max {exam.maxMark} · Pass {exam.passMark}</span>
        {allEntered && (
          <>
            <span className="badge badge-green">✓ {matrix.filter((r) => r.pass).length} Pass</span>
            <span className="badge badge-red">✗ {matrix.filter((r) => !r.pass).length} Fail</span>
          </>
        )}
      </div>

      <div className="marks-table-wrap">
        <table className="marks-table">
          <thead>
            <tr>
              <th>Student</th>
              {exam.subjects.map((sub) => <th key={sub}>{sub}</th>)}
              <th>Total</th>
              <th>%</th>
              <th>Result</th>
            </tr>
          </thead>
          <tbody>
            {matrix.map(({ student, subMarks, total, max, pass, pct, entered }) => (
              <tr key={student.id}>
                <td>
                  <div style={{ fontWeight: 600 }}>{student.name}</div>
                  {student.rollNo && (
                    <div style={{ fontSize: 11, color: "var(--text-2)" }}>Roll {student.rollNo}</div>
                  )}
                </td>
                {exam.subjects.map((sub) => {
                  const v = subMarks[sub];
                  const passed = v !== null && v >= exam.passMark;
                  return <td key={sub} className={v === null ? "" : passed ? "pass" : "fail"}>{v !== null ? v : "—"}</td>;
                })}
                <td style={{ fontWeight: 700 }}>{entered > 0 ? `${total}/${max}` : "—"}</td>
                <td style={{ fontWeight: 700, color: pct !== null ? (pct >= 50 ? "var(--success)" : "var(--danger)") : "var(--text-3)" }}>
                  {pct !== null ? `${pct}%` : "—"}
                </td>
                <td>
                  {entered === exam.subjects.length ? (
                    <span className={`badge ${pass ? "badge-green" : "badge-red"}`}>{pass ? "Pass" : "Fail"}</span>
                  ) : entered > 0 ? (
                    <span className="badge badge-gray">Partial</span>
                  ) : (
                    <span style={{ color: "var(--text-3)", fontSize: 12 }}>—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {allEntered && matrix.length > 0 && (() => {
        const avgPct = Math.round(matrix.reduce((s, r) => s + (r.pct || 0), 0) / matrix.length);
        return (
          <div className="card" style={{ padding: "10px 14px", marginBottom: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontWeight: 600, fontSize: 13 }}>Class Average</span>
              <span style={{ fontWeight: 800, fontSize: 16, color: avgPct >= 50 ? "var(--success)" : "var(--danger)" }}>
                {avgPct}%
              </span>
            </div>
          </div>
        );
      })()}
    </>
  );
}
