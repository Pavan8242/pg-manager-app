import React, { useMemo, useState } from "react";
import { DB } from "../db.js";
import { money } from "../utils.js";
import { haptic } from "../utils/haptics.js";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "../constants.js";
import {
  Section,
  Empty,
  Input,
  Field,
  Select,
  StatCard,
} from "../components/UI.jsx";

export function ExpensesPage({ tick, refresh, toast, openSheet, askConfirm }) {
  const [month, setMonth] = useState(DB.thisMonth());
  const [category, setCategory] = useState("");

  const allCategories = useMemo(
    () => [...new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES])].sort(),
    [],
  );

  const rows = useMemo(
    () =>
      DB.getExpenses()
        .filter(
          (i) =>
            i.type !== "budget" &&
            (!month || i.date.startsWith(month)) &&
            (!category || i.category === category),
        )
        .sort((a, b) => b.date.localeCompare(a.date)),
    [tick, month, category],
  );

  const income = rows
    .filter((i) => i.type === "income")
    .reduce((s, i) => s + Number(i.amount || 0), 0);
  const expense = rows
    .filter((i) => i.type === "expense")
    .reduce((s, i) => s + Number(i.amount || 0), 0);

  function remove(id) {
    askConfirm("Delete Entry", "Delete this entry?", () => {
      DB.deleteExpense(id);
      toast("Entry deleted");
      haptic("medium");
      refresh();
    });
  }

  return (
    <>
      <Section title="Expenses / Income" />

      {/* Stat cards */}
      <div className="stat-grid">
        <StatCard label="Income"  value={money(income)}           cls="green" />
        <StatCard label="Expense" value={money(expense)}          cls="red" />
        <StatCard
          label="Balance"
          value={money(income - expense)}
          cls={income - expense < 0 ? "red" : ""}
        />
      </div>

      {/* ── Income / Expense buttons ── */}
      <div className="exp-toggle-row">
        <button
          className="exp-toggle-btn income"
          onClick={() => openSheet({ type: "expense", entryType: "income" })}
        >
          <span className="exp-toggle-icon">＋</span>
          Income
        </button>
        <button
          className="exp-toggle-btn expense"
          onClick={() => openSheet({ type: "expense", entryType: "expense" })}
        >
          <span className="exp-toggle-icon">－</span>
          Expense
        </button>
      </div>

      {/* Filters */}
      <div className="card">
        <Input label="Month" type="month" value={month} onChange={setMonth} />
        <Field label="Category">
          <Select
            value={category}
            onChange={setCategory}
            options={[
              { value: "", label: "All Categories" },
              ...allCategories.map((v) => ({ value: v, label: v })),
            ]}
          />
        </Field>
      </div>

      {/* Entry list */}
      {!rows.length ? (
        <Empty
          title="No entries this month"
          sub="Use the buttons above to add income or expenses"
          icon="M12 1v22M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"
        />
      ) : (
        rows.map((item) => (
          <div key={item.id} className="card fade-in">
            <div className="flex-between mb-8">
              <div>
                <div className="font-bold">{item.title}</div>
                <div className="text-sm text-muted">
                  {item.category} · {DB.fmtDate(item.date)} · {item.paymentMode}
                </div>
              </div>
              <span
                className={`badge ${item.type === "income" ? "badge-green" : "badge-red"}`}
              >
                {item.type === "income" ? "+" : "-"}
                {money(item.amount)}
              </span>
            </div>
            {item.vendor && (
              <div className="text-sm text-muted mb-8">
                {item.type === "income" ? "Source" : "Party"}: {item.vendor}
              </div>
            )}
            <div className="flex-between">
              <span className="text-xs text-muted">
                {item.receiptNo ? "Receipt: " + item.receiptNo : ""}
              </span>
              <div className="flex gap-8">
                <button
                  className="btn btn-ghost btn-xs"
                  onClick={() => openSheet({ type: "expense", item })}
                >
                  Edit
                </button>
                <button
                  className="btn btn-danger btn-xs"
                  onClick={() => remove(item.id)}
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))
      )}
    </>
  );
}
