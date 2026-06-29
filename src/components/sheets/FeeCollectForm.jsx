import React, { useState } from "react";
import { DB } from "../../db.js";
import { optionList, money } from "../../utils.js";
import { haptic } from "../../utils/haptics.js";
import { RUPEE, PAYMENT_MODES } from "../../constants.js";
import { Input, Field, Select } from "../UI.jsx";

export function FeeCollectForm({ sheet, close, refresh, toast }) {
  const prefill = sheet?.prefill || {};
  const [classId, setClassId] = useState(prefill.classId || "");
  const [studentId, setStudentId] = useState(prefill.studentId || "");
  const [date, setDate] = useState(DB.today());
  const [receiptNo, setReceiptNo] = useState("");
  const [paymentMode, setPaymentMode] = useState("Cash");
  const [amounts, setAmounts] = useState({});

  const students = classId ? DB.getStudentsByClass(classId) : [];
  const structure = classId ? DB.getFeeStructureByClass(classId) : [];
  const hasStructure = structure.length > 0;

  // Concession-aware effective amount per structure item
  const concessions = studentId ? DB.getConcessionsByStudent(studentId) : [];
  const totalDiscount = concessions.reduce((s, c) => s + Number(c.amount || 0), 0);
  const grossTotal = structure.reduce((s, item) => s + Number(item.amount || 0), 0);
  // Apply concession to its specific item, or distribute general ones proportionally
  function effectiveAmount(item) {
    if (!concessions.length) return Number(item.amount);
    // Item-specific concessions
    const specificDiscount = concessions
      .filter(c => c.structureId === item.id)
      .reduce((s, c) => s + Number(c.amount || 0), 0);
    // General concessions (no structureId) distributed proportionally
    const generalDiscount = concessions
      .filter(c => !c.structureId)
      .reduce((s, c) => s + Number(c.amount || 0), 0);
    const proportionalShare = grossTotal > 0 ? (Number(item.amount) / grossTotal) * generalDiscount : 0;
    return Math.max(0, Number(item.amount) - specificDiscount - proportionalShare);
  }

  function save() {
    if (!classId || !studentId || !date) return toast("Select class, student and date");
    if (!hasStructure) return toast("No fee structure for this class. Set it up first.");
    // All items saved in one sitting share a receiptGroupId
    const receiptGroupId = DB.uid();
    let saved = 0;
    let totalSaved = 0;
    for (const item of structure) {
      const amt = Number(amounts[item.id] || 0);
      if (amt > 0) {
        DB.addFee({
          studentId, structureId: item.id, label: item.label, feeType: item.feeType,
          totalAmount: item.amount, paidAmount: amt, date, receiptNo, paymentMode,
          receiptGroupId,
        });
        saved++;
        totalSaved += amt;
      }
    }
    if (!saved) return toast("Enter at least one amount");

    // Auto-add to income if the setting is enabled
    if (DB.getSetting("feeAutoIncome", false) && totalSaved > 0) {
      const student = DB.getStudentById(studentId);
      const cls = DB.getClasses().find((c) => c.id === classId);
      const labels = structure
        .filter((item) => Number(amounts[item.id] || 0) > 0)
        .map((item) => item.label)
        .join(", ");
      DB.addExpense({
        type:              "income",
        title:             labels || "Fee Collection",
        category:          "Tuition Fee",
        amount:            totalSaved,
        date,
        paymentMode,
        vendor:            student ? student.name + (cls ? ` (${cls.displayName})` : "") : "",
        receiptNo:         receiptNo || receiptGroupId.slice(0, 8),
        note:              "Auto-added from fee collection",
        feeReceiptGroupId: receiptGroupId,
      });
    }

    toast(saved + " fee record(s) saved");
    haptic("light");
    refresh();
    close();
  }

  return (
    <>
      <Field label="Class *">
        <Select value={classId}
          onChange={(v) => { setClassId(v); setStudentId(""); setAmounts({}); }}
          options={optionList(DB.getClasses(), "-- Select Class --")} />
      </Field>

      {/* Block if class chosen but no fee structure */}
      {classId && !hasStructure && (
        <div className="prereq-banner" style={{ marginBottom: 12 }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#E65100" strokeWidth="2"
            strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
            <circle cx="12" cy="12" r="10" />
            <path d="M12 8v4M12 16h.01" />
          </svg>
          <div style={{ flex: 1 }}>
            <div className="prereq-text">No fee structure for this class.</div>
            <div className="prereq-text" style={{ marginTop: 4, fontSize: 12 }}>
              Set up a fee structure first before collecting fees.
            </div>
          </div>
        </div>
      )}

      {classId && hasStructure && (
        <>
          <Field label="Student *">
            <Select value={studentId} onChange={(v) => { setStudentId(v); setAmounts({}); }}
              options={optionList(students, "-- Select Student --").map((o) => {
                if (!o.value) return o;
                const s = students.find((x) => x.id === o.value);
                return { ...o, label: s ? s.name + (s.rollNo ? ` (Roll ${s.rollNo})` : "") : o.label };
              })} />
          </Field>

          {studentId && structure.map((item) => {
            const effAmt = effectiveAmount(item);
            const alreadyPaid = DB.getFeesByStudent(studentId)
              .filter((f) => f.structureId === item.id)
              .reduce((s, f) => s + Number(f.paidAmount || 0), 0);
            const remaining = Math.max(0, effAmt - alreadyPaid);
            const discountOnItem = Number(item.amount) - effAmt;
            return (
              <div key={item.id} className="card card-flat">
                <div className="flex-between mb-8">
                  <div className="font-bold text-sm">{item.label}</div>
                  <div className="text-muted text-sm" style={{ textAlign: "right" }}>
                    {discountOnItem > 0 ? (
                      <>
                        <span style={{ textDecoration: "line-through", color: "var(--muted)" }}>{money(item.amount)}</span>
                        {" "}
                        <span style={{ color: "var(--success)" }}>{money(effAmt)}</span>
                      </>
                    ) : (
                      alreadyPaid > 0 ? (
                        <>
                          <span style={{ color: "var(--success)" }}>{money(alreadyPaid)} paid</span>
                          {" · "}
                          <span style={{ color: remaining > 0 ? "var(--warning)" : "var(--success)" }}>
                            {remaining > 0 ? `${money(remaining)} left` : "Cleared"}
                          </span>
                        </>
                      ) : (
                        <>Total: {money(item.amount)}</>
                      )
                    )}
                  </div>
                </div>
                {discountOnItem > 0 && alreadyPaid > 0 && (
                  <div className="text-xs text-muted" style={{ marginBottom: 6 }}>
                    <span style={{ color: "var(--success)" }}>{money(alreadyPaid)} paid</span>
                    {" · "}
                    <span style={{ color: remaining > 0 ? "var(--warning)" : "var(--success)" }}>
                      {remaining > 0 ? `${money(remaining)} left` : "Cleared"}
                    </span>
                  </div>
                )}
                {discountOnItem > 0 && (
                  <div className="text-xs" style={{ color: "var(--success)", marginBottom: 6 }}>
                    − {money(discountOnItem)} concession applied
                  </div>
                )}
                <Input
                  label={remaining > 0 ? `Amount Paying (${RUPEE})` : `Advance / Extra Amount (${RUPEE})`}
                  type="number"
                  value={amounts[item.id] || ""}
                  onChange={(v) => setAmounts({ ...amounts, [item.id]: v })}
                  placeholder={remaining > 0 ? `Remaining: ${money(remaining)}` : "Optional advance"}
                />
                {(() => {
                  const entered = Number(amounts[item.id] || 0);
                  if (entered > 0 && remaining >= 0 && entered > remaining) {
                    return (
                      <div className="text-xs" style={{ color: "var(--primary)", marginTop: -6, marginBottom: 4 }}>
                        ↑ {money(entered - remaining)} advance included
                      </div>
                    );
                  }
                  return null;
                })()}
              </div>
            );
          })}

          <Input label="Date *" type="date" value={date} onChange={setDate} />
          <Field label="Payment Mode">
            <Select value={paymentMode} onChange={setPaymentMode}
              options={PAYMENT_MODES.map((v) => ({ value: v, label: v }))} />
          </Field>
          <Input label="Receipt No. (optional)" value={receiptNo} onChange={setReceiptNo} />
          <button className="btn btn-primary" onClick={save}>Save Fee Collection</button>
        </>
      )}
    </>
  );
}
