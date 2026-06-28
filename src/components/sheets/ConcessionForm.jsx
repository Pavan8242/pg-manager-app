import React, { useState } from "react";
import { DB } from "../../db.js";
import { haptic } from "../../utils/haptics.js";
import { RUPEE } from "../../constants.js";
import { Input, SuggestInput, Field } from "../UI.jsx";

const CONCESSION_LABELS = [
  "Sibling Discount",
  "Merit Scholarship",
  "Need-Based Concession",
  "Staff Ward Discount",
  "Early Admission Discount",
  "RTE Concession",
  "Management Quota Discount",
  "Sports Quota",
  "Cultural/Arts Scholarship",
  "Other",
];

export function ConcessionForm({ sheet, close, refresh, toast }) {
  const existing = sheet.item || null;
  const studentId = sheet.prefill?.studentId || existing?.studentId || "";
  const studentName = sheet.prefill?.studentName || "";

  const [label, setLabel] = useState(existing?.label || "");
  const [amount, setAmount] = useState(existing ? String(existing.amount) : "");
  const [note, setNote] = useState(existing?.note || "");

  function save() {
    if (!label.trim()) return toast("Enter a label for this concession");
    if (!Number(amount) || Number(amount) <= 0) return toast("Enter a valid discount amount");
    const data = { studentId, label: label.trim(), amount: Number(amount), note: note.trim() };
    if (existing) {
      DB.updateConcession(existing.id, data);
      toast("Concession updated");
    } else {
      DB.addConcession(data);
      toast("Concession added");
    }
    haptic("light");
    refresh();
    close();
  }

  return (
    <>
      {studentName && (
        <div className="card card-flat" style={{ marginBottom: 12, padding: "10px 12px" }}>
          <div className="text-sm text-muted">Student</div>
          <div className="font-bold">{studentName}</div>
        </div>
      )}
      <SuggestInput label="Concession Label *" value={label} onChange={setLabel}
        suggestions={CONCESSION_LABELS} placeholder="e.g. Sibling Discount" />
      <Input label={`Discount Amount (${RUPEE}) *`} type="number" value={amount}
        onChange={setAmount} placeholder="e.g. 500" />
      <Field label="Note (optional)">
        <textarea className="form-control" value={note}
          onChange={(e) => setNote(e.target.value)} placeholder="Reason or reference" rows={2} />
      </Field>
      <button className="btn btn-primary" onClick={save}>
        {existing ? "Update Concession" : "Add Concession"}
      </button>
    </>
  );
}
