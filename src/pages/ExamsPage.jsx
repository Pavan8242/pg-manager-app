import React, { useMemo } from "react";
import { DB } from "../db.js";
import { Section, ListItem, Empty, PrereqBanner } from "../components/UI.jsx";

export function ExamsPage({ tick, refresh, toast, openSheet, askConfirm }) {
  const exams   = useMemo(() => DB.getExams(),   [tick]);
  const classes = useMemo(() => DB.getClasses(), [tick]);

  function remove(id) {
    askConfirm("Delete Exam", "Delete this exam and all its marks?", () => {
      DB.deleteExam(id);
      toast("Exam deleted");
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

      {!classes.length && (
        <PrereqBanner
          message="Add classes and students before creating exams."
          action="Add Class"
          onAction={() => openSheet({ type: "class" })}
        />
      )}

      {!exams.length ? (
        <Empty
          title="No exams yet"
          sub="Tap + Create Exam to start"
          icon="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9h6m-6 4h6"
        />
      ) : (
        exams.map((exam) => {
          const cls = DB.getClassById(exam.classId);
          return (
            <ListItem
              key={exam.id}
              avatar="📝"
              title={exam.name}
              sub={`${cls?.displayName || "—"} · ${exam.type}`}
              extra={`${exam.subjects.length} subject(s) · Max: ${exam.maxMark} · Pass: ${exam.passMark}`}
              actions={
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  <button
                    className="btn btn-primary btn-xs"
                    onClick={() => openSheet({ type: "marks", item: exam })}
                  >
                    Enter Marks
                  </button>
                  <button
                    className="btn btn-outline btn-xs"
                    onClick={() => openSheet({ type: "viewMarks", item: exam })}
                  >
                    View Marks
                  </button>
                  <button
                    className="btn btn-ghost btn-xs"
                    onClick={() => openSheet({ type: "examCopy", item: exam })}
                  >
                    Copy
                  </button>
                  <button
                    className="btn btn-danger btn-xs"
                    onClick={() => remove(exam.id)}
                  >
                    ✕
                  </button>
                </div>
              }
            />
          );
        })
      )}
    </>
  );
}
