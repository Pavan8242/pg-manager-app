import React, { useState } from "react";
import { DB } from "../../db.js";
import { optionList, money } from "../../utils.js";
import { haptic } from "../../utils/haptics.js";
import { RUPEE, FEE_TYPES, FEE_LABEL_SUGGESTIONS } from "../../constants.js";
import { Input, SuggestInput, Field, Select } from "../UI.jsx";

export function FeeStructureForm({ refresh, toast }) {
  const [classId, setClassId] = useState("");
  const [feeType, setFeeType] = useState(FEE_TYPES[0]);
  const [label, setLabel] = useState("");
  const [amount, setAmount] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editFeeType, setEditFeeType] = useState("");
  const [editLabel, setEditLabel] = useState("");
  const [editAmount, setEditAmount] = useState("");
  const [showCopy, setShowCopy] = useState(false);
  const [copyTargetId, setCopyTargetId] = useState("");

  const list = classId ? DB.getFeeStructureByClass(classId) : [];
  const allClasses = DB.getClasses();
  const otherClasses = allClasses.filter((c) => c.id !== classId);

  function startEdit(item) {
    setEditingId(item.id);
    setEditFeeType(item.feeType);
    setEditLabel(item.label);
    setEditAmount(String(item.amount));
  }

  function cancelEdit() { setEditingId(null); }

  function saveEdit() {
    if (!Number(editAmount) || Number(editAmount) <= 0) return toast("Enter a valid amount");
    DB.updateFeeStructure(editingId, {
      feeType: editFeeType,
      label: editLabel.trim() || editFeeType,
      amount: Number(editAmount),
    });
    setEditingId(null);
    refresh();
    toast("Fee item updated");
    haptic("light");
  }

  function add() {
    if (!classId) return toast("Select a class first");
    if (!Number(amount) || Number(amount) <= 0) return toast("Enter a valid amount");
    DB.addFeeStructure({ classId, label: label.trim() || feeType, feeType, amount: Number(amount) });
    setLabel("");
    setAmount("");
    refresh();
    toast("Fee item added");
    haptic("light");
  }

  function copyStructure() {
    if (!copyTargetId) return toast("Select a target class");
    if (!list.length) return toast("Nothing to copy — this class has no fee structure");
    list.forEach((item) => {
      DB.addFeeStructure({ classId: copyTargetId, label: item.label, feeType: item.feeType, amount: item.amount });
    });
    toast(`Fee structure copied to ${allClasses.find((c) => c.id === copyTargetId)?.displayName}`);
    haptic("light");
    setShowCopy(false);
    setCopyTargetId("");
    refresh();
  }

  return (
    <>
      <Field label="Class">
        <Select value={classId}
          onChange={(v) => { setClassId(v); setEditingId(null); setShowCopy(false); }}
          options={optionList(DB.getClasses(), "-- Select Class --")} />
      </Field>

      {!classId ? (
        <div className="text-muted text-sm text-center" style={{ padding: 16 }}>
          Select a class to view its fee structure
        </div>
      ) : list.length === 0 ? (
        <div className="text-muted text-sm" style={{ padding: "8px 0" }}>
          No fee structure yet for this class.
        </div>
      ) : (
        <>
          {list.map((item) =>
            editingId === item.id ? (
              <div key={item.id} className="card card-flat" style={{ marginBottom: 8 }}>
                <div className="font-bold text-sm mb-8" style={{ color: "var(--primary)" }}>
                  Editing: {item.label}
                </div>
                <Field label="Fee Type">
                  <Select value={editFeeType} onChange={setEditFeeType}
                    options={FEE_TYPES.map((v) => ({ value: v, label: v }))} />
                </Field>
                <SuggestInput label="Custom Label (optional)" value={editLabel} onChange={setEditLabel}
                  suggestions={FEE_LABEL_SUGGESTIONS} placeholder="Leave blank to use type" />
                <Input label={`Amount (${RUPEE})`} type="number" value={editAmount} onChange={setEditAmount} />
                <div className="flex gap-8" style={{ marginTop: 8 }}>
                  <button className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={saveEdit}>Save</button>
                  <button className="btn btn-ghost btn-sm" style={{ flex: 1 }} onClick={cancelEdit}>Cancel</button>
                </div>
              </div>
            ) : (
              <div key={item.id} className="card" style={{ marginBottom: 8, padding: "10px 12px" }}>
                <div className="flex-between">
                  <div>
                    <span className="font-bold text-sm">{item.label}</span>
                    <span className="text-muted text-xs" style={{ marginLeft: 6 }}>{item.feeType}</span>
                  </div>
                  <span className="font-bold" style={{ color: "var(--primary)" }}>{money(item.amount)}</span>
                </div>
                <div className="flex gap-8" style={{ marginTop: 8 }}>
                  <button className="btn btn-outline btn-xs" style={{ flex: 1 }} onClick={() => startEdit(item)}>Edit</button>
                  <button className="btn btn-danger btn-xs" style={{ flex: 1 }}
                    onClick={() => { DB.deleteFeeStructure(item.id); refresh(); toast("Fee item deleted"); haptic("medium"); }}>
                    Delete
                  </button>
                </div>
              </div>
            )
          )}

          {otherClasses.length > 0 && (
            showCopy ? (
              <div className="card card-flat" style={{ marginBottom: 8 }}>
                <div className="font-bold text-sm mb-8" style={{ color: "var(--primary)" }}>Copy Structure To</div>
                <Field label="Target Class">
                  <Select value={copyTargetId} onChange={setCopyTargetId}
                    options={optionList(otherClasses, "-- Select Class --")} />
                </Field>
                <div className="text-xs text-muted mb-8">
                  This will append {list.length} fee item{list.length !== 1 ? "s" : ""} to the target class structure.
                </div>
                <div className="flex gap-8">
                  <button className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={copyStructure}>Copy</button>
                  <button className="btn btn-ghost btn-sm" style={{ flex: 1 }}
                    onClick={() => { setShowCopy(false); setCopyTargetId(""); }}>Cancel</button>
                </div>
              </div>
            ) : (
              <button className="btn btn-outline btn-sm" style={{ marginBottom: 12 }} onClick={() => setShowCopy(true)}>
                Copy Structure to Another Class
              </button>
            )
          )}
        </>
      )}

      <div className="card card-flat" style={{ marginTop: 4 }}>
        <div className="font-bold text-sm mb-8">Add Fee Item</div>
        <Field label="Fee Type">
          <Select value={feeType} onChange={setFeeType}
            options={FEE_TYPES.map((v) => ({ value: v, label: v }))} />
        </Field>
        <SuggestInput label="Custom Label (optional)" value={label} onChange={setLabel}
          suggestions={FEE_LABEL_SUGGESTIONS} placeholder="Leave blank to use type" />
        <Input label={`Amount (${RUPEE})`} type="number" value={amount} onChange={setAmount} />
        <button className="btn btn-primary mt-12" onClick={add}>Add to Structure</button>
      </div>
    </>
  );
}
