import React, { useState } from "react";
import { DB } from "../../db.js";
import { haptic } from "../../utils/haptics.js";
import { CLASS_NAME_SUGGESTIONS, SECTION_SUGGESTIONS } from "../../constants.js";
import { SuggestInput } from "../UI.jsx";

export function ClassForm({ sheet, close, refresh, toast, askConfirm }) {
  const [name, setName] = useState(sheet.item?.name || "");
  const [section, setSection] = useState(sheet.item?.section || "");

  function save() {
    if (name.trim().length < 2) return toast("Enter a valid class name");
    const displayName = section.trim()
      ? `${name.trim()} - ${section.trim()}`
      : name.trim();
    if (
      DB.getClasses().some(
        (c) =>
          c.displayName.toLowerCase() === displayName.toLowerCase() &&
          c.id !== sheet.item?.id,
      )
    )
      return toast("This class already exists");
    sheet.item
      ? DB.updateClass(sheet.item.id, { name: name.trim(), section: section.trim(), displayName })
      : DB.addClass({ name: name.trim(), section: section.trim(), displayName });
    toast(sheet.item ? "Class updated" : "Class added");
    haptic("light");
    refresh();
    close();
  }

  function remove() {
    askConfirm(
      "Delete Class",
      `Delete "${sheet.item.displayName}"? All students, fees and exams in this class will also be removed.`,
      () => {
        DB.deleteClass(sheet.item.id);
        toast("Class deleted");
        haptic("medium");
        refresh();
        close();
      },
    );
  }

  return (
    <>
      <SuggestInput
        label="Class Name *"
        value={name}
        onChange={setName}
        suggestions={CLASS_NAME_SUGGESTIONS}
        placeholder="e.g. Class 8"
      />
      <SuggestInput
        label="Section (optional)"
        value={section}
        onChange={setSection}
        suggestions={SECTION_SUGGESTIONS}
        placeholder="e.g. A"
      />
      <button className="btn btn-primary" onClick={save}>
        Save Class
      </button>
      {sheet.item && (
        <button className="btn btn-danger" style={{ marginTop: 8 }} onClick={remove}>
          Delete Class
        </button>
      )}
    </>
  );
}
