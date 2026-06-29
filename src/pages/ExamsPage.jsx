import React, { useMemo, useState } from "react";
import { DB } from "../db.js";
import { haptic } from "../utils/haptics.js";
import { Section, ListItem, Empty, PrereqBanner } from "../components/UI.jsx";

export function ExamsPage({ tick, refresh, toast, openSheet, askConfirm }) {
  const classes = useMemo(() => DB.getClasses(), [tick]);
  const [selectedClassId, setSelectedClassId] = useState("");

  const exams = useMemo(
    () => (selectedClassId ? DB.getExamsByClass(selectedClassId) : []),
    [tick, selectedClassId],
  );

  function remove(id) {
    askConfirm("Delete Exam", "Delete this exam and all its marks?", () => {
      DB.deleteExam(id);
      toast("Exam deleted");
      haptic("medium");
      refresh();
    });
  }

  function openCreate() {
    if (!classes.length)
      return toast("Add a class first before creating an exam");
    openSheet({ type: "examCreate" });
  }

  return (
    <>
      <Section title="Exams & Marks">
        <button className="btn btn-primary btn-sm" onClick={openCreate}>
          + Create Exam
        </button>
      </Section>

      {!classes.length ? (
        <PrereqBanner
          message="Add classes and students before creating exams."
          action="Add Class"
          onAction={() => openSheet({ type: "class" })}
        />
      ) : (
        <div style={{ padding: "0 16px 12px" }}>
          <select
            className="form-control"
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
          >
            <option value="">— Select a class —</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.displayName}
              </option>
            ))}
          </select>
        </div>
      )}

      {selectedClassId && (
        <>
          {!exams.length ? (
            <Empty
              title="No exams for this class"
              sub="Tap + Create Exam to add one"
              icon="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9h6m-6 4h6"
            />
          ) : (
            exams.map((exam) => (
              <ListItem
                key={exam.id}
                onClick={() => openSheet({ type: "viewMarks", item: exam })}
                avatar="📝"
                title={exam.name}
                sub={exam.type}
                extra={`${exam.subjects.length} subject(s) · Max: ${exam.maxMark} · Pass: ${exam.passMark}`}
                actions={
                  <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    <button
                      className="btn btn-primary btn-xs"
                      onClick={() => openSheet({ type: "marks", item: exam })}
                    >
                      Enter Marks
                    </button>
                    <div style={{ display: "flex", gap: 4 }}>
                      <button
                        className="btn btn-ghost btn-xs"
                        style={{ flex: 1 }}
                        onClick={() => openSheet({ type: "examCopy", item: exam })}
                      >
                        Copy
                      </button>
                      <button
                        className="icon-btn icon-btn-danger"
                        title="Delete exam"
                        onClick={() => remove(exam.id)}
                      >
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="3 6 5 6 21 6" />
                          <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
                          <path d="M10 11v6M14 11v6" />
                          <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" />
                        </svg>
                      </button>
                    </div>
                  </div>
                }
              />
            ))
          )}
        </>
      )}
    </>
  );
}
