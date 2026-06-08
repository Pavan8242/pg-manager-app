import React, { useMemo, useState } from "react";
import { DB } from "../db.js";
import { money } from "../utils.js";
import {
  Section,
  Empty,
  Search,
  StatCard,
  PrereqBanner,
} from "../components/UI.jsx";

export function FeesPage({ tick, refresh, toast, openSheet, askConfirm }) {
  const [search, setSearch] = useState("");
  const allFees = useMemo(() => DB.getFees(), [tick]);
  const fees = useMemo(
    () =>
      allFees.filter((fee) => {
        const s = DB.getStudentById(fee.studentId);
        return !search || s?.name.toLowerCase().includes(search.toLowerCase());
      }),
    [allFees, search],
  );

  const paid = allFees.reduce((s, f) => s + Number(f.paidAmount || 0), 0);
  const total = allFees.reduce((s, f) => s + Number(f.totalAmount || 0), 0);
  const hasClasses = DB.getClasses().length > 0;
  const hasStudents = DB.getStudents().length > 0;

  function remove(id) {
    askConfirm("Delete Fee Record", "Delete this fee record?", () => {
      DB.deleteFee(id);
      toast("Deleted");
      refresh();
    });
  }

  function openCollect() {
    if (!hasClasses) return toast("Add a class first, then add students");
    if (!hasStudents) return toast("Add students before collecting fees");
    openSheet({ type: "feeCollect" });
  }

  function openStructure() {
    if (!hasClasses)
      return toast("Add a class first before setting up fee structure");
    openSheet({ type: "feeStructure" });
  }

  return (
    <>
      <Section title="Fees">
        <div className="flex gap-8">
          <button className="btn btn-outline btn-sm" onClick={openStructure}>
            Structure
          </button>
          <button className="btn btn-primary btn-sm" onClick={openCollect}>
            + Collect
          </button>
        </div>
      </Section>
      {!hasClasses && (
        <PrereqBanner
          message="Add classes and students before managing fees."
          action="Add Class"
          onAction={() => openSheet({ type: "class" })}
        />
      )}
      {hasClasses && !hasStudents && (
        <PrereqBanner
          message="Add students to a class before collecting fees."
          action="Add Student"
          onAction={() => openSheet({ type: "student" })}
        />
      )}
      <div className="stat-grid">
        <StatCard label="Collected" value={money(paid)} cls="green" />
        <StatCard
          label="Pending"
          value={money(Math.max(0, total - paid))}
          cls="orange"
        />
      </div>
      <Search
        value={search}
        onChange={setSearch}
        placeholder="Search student..."
      />
      {!fees.length ? (
        <Empty
          title="No fee records"
          sub="Tap + Collect Fee to add"
          icon="M12 1v22M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"
        />
      ) : (
        fees.map((fee) => {
          const student = DB.getStudentById(fee.studentId);
          const pending = Math.max(
            0,
            Number(fee.totalAmount) - Number(fee.paidAmount),
          );
          const pct =
            fee.totalAmount > 0
              ? Math.min(
                  100,
                  Math.round((fee.paidAmount / fee.totalAmount) * 100),
                )
              : 0;
          return (
            <div key={fee.id} className="card fade-in">
              <div className="flex-between mb-8">
                <div>
                  <div className="font-bold">
                    {student?.name || "Deleted Student"}
                  </div>
                  <div className="text-sm text-muted">
                    {fee.label || fee.feeType} · {DB.fmtDate(fee.date)}
                  </div>
                </div>
                <span
                  className={`badge ${pending ? "badge-orange" : "badge-green"}`}
                >
                  {pending ? money(pending) + " due" : "Paid ✓"}
                </span>
              </div>
              <div className="text-sm text-muted mb-8">
                Paid:{" "}
                <b style={{ color: "var(--success)" }}>
                  {money(fee.paidAmount)}
                </b>{" "}
                / Total: <b>{money(fee.totalAmount)}</b>
                {fee.receiptNo && (
                  <span className="text-muted"> · #{fee.receiptNo}</span>
                )}
              </div>
              <div className="progress-track mb-8">
                <div
                  className={`progress-fill ${pending ? "" : "green"}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="text-right">
                <button
                  className="btn btn-danger btn-xs"
                  onClick={() => remove(fee.id)}
                >
                  Delete
                </button>
              </div>
            </div>
          );
        })
      )}
    </>
  );
}
