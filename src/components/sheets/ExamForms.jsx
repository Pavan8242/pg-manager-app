import React, { useState } from "react";
import { DB } from "../../db.js";
import { optionList } from "../../utils.js";
import { haptic } from "../../utils/haptics.js";
import { SUBJECT_SUGGESTIONS, EXAM_NAME_SUGGESTIONS } from "../../constants.js";
import { Input, SuggestInput, Field, Select, PrereqBanner } from "../UI.jsx";

/* ── Inline subject input with suggestions ── */
function SubjectInput({ value, onChange, onAdd, suggestions }) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef(null);

  const filtered = React.useMemo(() => {
    if (!value.trim()) return suggestions.slice(0, 8);
    const q = value.toLowerCase();
    return suggestions.filter((s) => s.toLowerCase().includes(q) && s.toLowerCase() !== q).slice(0, 8);
  }, [value, suggestions]);

  React.useEffect(() => {
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);

  return (
    <div className="suggest-wrap" ref={ref} style={{ flex: 1 }}>
      <div className="flex gap-8">
        <input
          className="form-control"
          value={value}
          placeholder="e.g. Mathematics"
          onChange={(e) => { onChange(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => { if (e.key === "Enter") { onAdd(); setOpen(false); } }}
          style={{ flex: 1 }}
        />
        <button className="btn btn-outline btn-sm" style={{ flexShrink: 0 }}
          onClick={() => { onAdd(); setOpen(false); }}>
          Add
        </button>
      </div>
      {open && filtered.length > 0 && (
        <div className="suggest-dropdown">
          {filtered.map((s) => (
            <button key={s} type="button" className="suggest-option"
              onPointerDown={(e) => {
                e.preventDefault();
                setOpen(false);
                // Pass the selected suggestion directly to onAdd to avoid
                // stale state — don't rely on onChange + setTimeout
                onAdd(s);
              }}>
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── EXAM CREATE FORM ── */
export function ExamCreateForm({ close, refresh, toast }) {
  const [form, setForm] = useState({ classId: "", name: "", type: "Unit Test", maxMark: 100, passMark: 35 });
  const [subject, setSubject] = useState("");
  const [subjects, setSubjects] = useState([]);

  function addSubject(directValue) {
    const n = (directValue ?? subject).trim();
    if (!n) return;
    if (n.length < 5) return toast("Subject name must be at least 5 characters");
    if (subjects.some((s) => s.toLowerCase() === n.toLowerCase())) return toast("Subject already added");
    setSubjects([...subjects, n]);
    setSubject("");
  }

  function save() {
    if (!form.classId || !form.name.trim()) return toast("Fill class and exam name");
    if (!subjects.length) return toast("Add at least one subject");
    if (Number(form.passMark) >= Number(form.maxMark)) return toast("Pass mark must be less than max mark");
    DB.addExam({ ...form, name: form.name.trim(), maxMark: Number(form.maxMark), passMark: Number(form.passMark), subjects });
    toast("Exam created");
    haptic("light");
    refresh();
    close();
  }

  return (
    <>
      <Field label="Class *">
        <Select value={form.classId} onChange={(v) => setForm({ ...form, classId: v })}
          options={optionList(DB.getClasses(), "-- Select Class --")} />
      </Field>
      <SuggestInput label="Exam Name *" value={form.name} onChange={(v) => setForm({ ...form, name: v })}
        suggestions={EXAM_NAME_SUGGESTIONS} placeholder="e.g. Unit Test 1" />
      <Field label="Exam Type">
        <Select value={form.type} onChange={(v) => setForm({ ...form, type: v })}
          options={["Unit Test", "Half Yearly", "Annual"].map((v) => ({ value: v, label: v }))} />
      </Field>
      <Input label="Max Marks per Subject" type="number" value={form.maxMark}
        onChange={(v) => setForm({ ...form, maxMark: v })} />
      <Input label="Pass Marks per Subject" type="number" value={form.passMark}
        onChange={(v) => setForm({ ...form, passMark: v })} />
      <Field label="Subjects">
        <SubjectInput value={subject} onChange={setSubject} onAdd={addSubject} suggestions={SUBJECT_SUGGESTIONS} />
        <div style={{ marginTop: 8 }}>
          {subjects.map((s) => (
            <div key={s} className="fee-tag">
              {s}
              <span className="fee-tag-remove" onClick={() => setSubjects(subjects.filter((x) => x !== s))}>×</span>
            </div>
          ))}
        </div>
      </Field>
      <button className="btn btn-primary" onClick={save}>Create Exam</button>
    </>
  );
}

/* ── EXAM COPY FORM ── */
export function ExamCopyForm({ sheet, close, refresh, toast }) {
  const [targetClass, setTargetClass] = useState("");
  const classes = DB.getClasses().filter((c) => c.id !== sheet.item.classId);

  function save() {
    if (!targetClass) return toast("Select a target class");
    DB.copyExam(sheet.item.id, targetClass);
    toast("Exam copied");
    haptic("light");
    refresh();
    close();
  }

  if (!classes.length)
    return <PrereqBanner message="No other classes available to copy to. Add another class first." />;

  return (
    <>
      <Field label="Target Class *">
        <Select value={targetClass} onChange={setTargetClass}
          options={optionList(classes, "-- Select Target Class --")} />
      </Field>
      <button className="btn btn-primary" onClick={save}>Copy Exam</button>
    </>
  );
}
