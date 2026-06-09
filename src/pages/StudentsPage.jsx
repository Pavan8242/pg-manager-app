import React, { useMemo, useState } from "react";
import { DB } from "../db.js";
import {
  Section,
  ListItem,
  Empty,
  Search,
  PrereqBanner,
} from "../components/UI.jsx";

export function StudentsPage({ tick, refresh, toast, openSheet, askConfirm }) {
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const classes = useMemo(() => DB.getClasses(), [tick]);
  const students = useMemo(
    () =>
      DB.getStudents().filter(
        (s) =>
          (!classFilter || s.classId === classFilter) &&
          (!search ||
            s.name.toLowerCase().includes(search.toLowerCase()) ||
            (s.rollNo || "").includes(search) ||
            (s.pen || "").includes(search)),
      ),
    [tick, search, classFilter],
  );

  function remove(id) {
    const s = DB.getStudentById(id);
    askConfirm(
      "Delete Student",
      `Delete ${s.name}? All their fees and marks will also be removed.`,
      () => {
        DB.deleteStudent(id);
        toast("Student deleted");
        refresh();
      },
    );
  }

  if (!classes.length) {
    return (
      <>
        <Section title="Students" />
        <PrereqBanner
          message="You need to create a class before adding students."
          action="Go to Classes"
          onAction={() => openSheet({ type: "class" })}
        />
      </>
    );
  }

  return (
    <>
      <Section title={`Students (${students.length})`}>
        <button
          className="btn btn-primary btn-sm"
          onClick={() => openSheet({ type: "student" })}
        >
          + Add
        </button>
      </Section>
      <Search
        value={search}
        onChange={setSearch}
        placeholder="Search name, roll or PEN..."
      />
      <div className="chip-row">
        <button
          className={`chip ${!classFilter ? "active" : ""}`}
          onClick={() => setClassFilter("")}
        >
          All
        </button>
        {classes.map((cls) => (
          <button
            key={cls.id}
            className={`chip ${classFilter === cls.id ? "active" : ""}`}
            onClick={() => setClassFilter(cls.id)}
          >
            {cls.displayName}
          </button>
        ))}
      </div>
      {!students.length ? (
        <Empty
          title="No students found"
          sub="Tap + Add to begin"
          icon="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"
        />
      ) : (
        students.map((s) => {
          const cls = classes.find((c) => c.id === s.classId);
          return (
            <ListItem
              key={s.id}
              avatar={
                s.photo ? <img src={s.photo} /> : s.name.charAt(0).toUpperCase()
              }
              title={s.name}
              sub={`${cls?.displayName || "—"}${s.rollNo ? " · Roll " + s.rollNo : ""}`}
              extra={`📱 ${s.fatherMobile || s.motherMobile || s.guardianMobile || "—"}${s.fatherName ? " · " + s.fatherName : s.motherName ? " · " + s.motherName : s.guardianName ? " · " + s.guardianName : ""}`}
              actions={
                <>
                  <button
                    className="btn btn-outline btn-xs"
                    onClick={() =>
                      openSheet({ type: "studentProfile", item: s })
                    }
                  >
                    View
                  </button>
                  <button
                    className="btn btn-ghost   btn-xs"
                    onClick={() => openSheet({ type: "student", item: s })}
                  >
                    Edit
                  </button>
                  <button
                    className="btn btn-danger  btn-xs"
                    onClick={() => remove(s.id)}
                  >
                    ✕
                  </button>
                </>
              }
            />
          );
        })
      )}
    </>
  );
}
