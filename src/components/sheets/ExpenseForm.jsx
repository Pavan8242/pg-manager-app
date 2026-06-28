import React, { useState } from "react";
import { DB } from "../../db.js";
import { haptic } from "../../utils/haptics.js";
import {
  RUPEE, EXPENSE_CATEGORIES, INCOME_CATEGORIES, PAYMENT_MODES,
  VENDOR_SUGGESTIONS, EXPENSE_TITLE_SUGGESTIONS, INCOME_TITLE_SUGGESTIONS,
} from "../../constants.js";
import { Input, SuggestInput, Field, Select } from "../UI.jsx";

export function ExpenseForm({ sheet, close, refresh, toast }) {
  const item = sheet.item || {};
  const initialType = item.type === "budget" ? "expense" : item.type || sheet.entryType || "expense";

  const [form, setForm] = useState({
    type: initialType,
    title: item.title || "",
    category: item.category || (initialType === "income" ? "Tuition Fee" : "Miscellaneous"),
    amount: item.amount || "",
    date: item.date || DB.today(),
    paymentMode: item.paymentMode || "Cash",
    vendor: item.vendor || "",
    receiptNo: item.receiptNo || "",
    note: item.note || "",
  });
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const isIncome = form.type === "income";

  function switchType(v) {
    setForm((f) => ({ ...f, type: v, category: v === "income" ? "Tuition Fee" : "Miscellaneous" }));
  }

  const categories = isIncome ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const titleSuggestions = isIncome ? INCOME_TITLE_SUGGESTIONS : EXPENSE_TITLE_SUGGESTIONS;

  function save() {
    if (!form.title.trim()) return toast("Enter title");
    if (!Number(form.amount) || Number(form.amount) <= 0) return toast("Enter valid amount");
    sheet.item
      ? DB.updateExpense(sheet.item.id, { ...form, amount: Number(form.amount) })
      : DB.addExpense({ ...form, amount: Number(form.amount) });
    toast(sheet.item ? "Entry updated" : "Entry saved");
    haptic("light");
    refresh();
    close();
  }

  return (
    <>
      <Field label="Type">
        <Select value={form.type} onChange={switchType}
          options={[{ value: "expense", label: "Expense" }, { value: "income", label: "Income" }]} />
      </Field>
      <SuggestInput label="Title *" value={form.title} onChange={(v) => set("title", v)}
        suggestions={titleSuggestions}
        placeholder={isIncome ? "e.g. Tuition Fee Collection" : "e.g. Teacher Salary"} />
      <Field label="Category">
        <Select value={form.category} onChange={(v) => set("category", v)}
          options={categories.map((v) => ({ value: v, label: v }))} />
      </Field>
      <Input label={`Amount (${RUPEE})`} type="number" value={form.amount} onChange={(v) => set("amount", v)} />
      <Input label="Date" type="date" value={form.date} onChange={(v) => set("date", v)} />
      <Field label="Payment Mode">
        <Select value={form.paymentMode} onChange={(v) => set("paymentMode", v)}
          options={PAYMENT_MODES.map((v) => ({ value: v, label: v }))} />
      </Field>
      <SuggestInput label={isIncome ? "Source / Party" : "Vendor / Party"} value={form.vendor}
        onChange={(v) => set("vendor", v)}
        suggestions={isIncome ? [] : VENDOR_SUGGESTIONS}
        placeholder={isIncome ? "e.g. Parent name or batch" : "e.g. Book Store"} />
      <Input label="Receipt No." value={form.receiptNo} onChange={(v) => set("receiptNo", v)} />
      <Field label="Note">
        <textarea className="form-control" value={form.note} onChange={(e) => set("note", e.target.value)} />
      </Field>
      <button className="btn btn-primary" onClick={save}>Save Entry</button>
    </>
  );
}
