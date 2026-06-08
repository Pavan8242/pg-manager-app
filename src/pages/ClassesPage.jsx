import React, { useMemo } from "react";
import { DB } from "../db.js";
import { Section, ListItem, Empty } from "../components/UI.jsx";

export function ClassesPage({ tick, refresh, toast, openSheet, askConfirm }) {
  const classes = useMemo(() => DB.getClasses(), [tick]);

  function remove(id) {
    const cls = DB.getClassById(id);
    askConfirm(
      "Delete Class",
      `Delete "${cls.displayName}"? All students, fees and exams in this class will also be removed.`,
      () => {
        DB.deleteClass(id);
        toast("Class deleted");
        refresh();
      },
    );
  }

  return (
    <>
      <Section title="Classes">
        <button
          className="btn btn-primary btn-sm"
          onClick={() => openSheet({ type: "class" })}
        >
          + Add Class
        </button>
      </Section>
      {!classes.length ? (
        <Empty
          title="No classes yet"
          sub="Tap + Add Class to get started"
          icon="M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2zM22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z"
        />
      ) : (
        classes.map((cls) => (
          <ListItem
            key={cls.id}
            avatar={cls.name.charAt(0).toUpperCase()}
            title={cls.displayName}
            sub={`${DB.getStudentsByClass(cls.id).length} student(s)`}
            actions={
              <>
                <button
                  className="btn btn-outline btn-xs"
                  onClick={() => openSheet({ type: "class", item: cls })}
                >
                  Edit
                </button>
                <button
                  className="btn btn-danger  btn-xs"
                  onClick={() => remove(cls.id)}
                >
                  Delete
                </button>
              </>
            }
          />
        ))
      )}
    </>
  );
}
