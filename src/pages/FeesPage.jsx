import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { DB } from "../db.js";
import { money, printPage, sharePDF, buildHtmlDocument } from "../utils.js";
import { haptic } from "../utils/haptics.js";
import {
  Section,
  Empty,
  StatCard,
  PrereqBanner,
} from "../components/UI.jsx";
import { useSwipeTabs } from "../hooks/useSwipeTabs.js";

/** Wraps receipt body HTML in a full print-page layout for sharing. */
function buildReceiptPageHtml({ school, title, subtitle, bodyHtml }) {
  const logoHtml = school?.logo
    ? `<img src="${school.logo}" style="height:52px;width:52px;object-fit:cover;border-radius:8px;margin-right:10px;vertical-align:middle;flex-shrink:0;" />`
    : "";
  const now = new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  const schoolName = school?.name || "School Manager";
  return buildHtmlDocument(`
    <div class="print-page">
      <div class="print-header">
        <div class="print-school">
          ${logoHtml}
          <div>
            <div class="print-school-name">${schoolName}</div>
            ${subtitle ? `<div class="print-school-sub">${subtitle}</div>` : ""}
          </div>
        </div>
        <div class="print-title-block">
          <div class="print-doc-title">${title}</div>
          <div class="print-date">Printed: ${now}</div>
        </div>
      </div>
      <div class="print-body">${bodyHtml}</div>
      <div class="print-footer">${schoolName} &nbsp;·&nbsp; Generated on ${now}</div>
    </div>`);
}

/* ── STUDENT FEE ROW ── */
function StudentFeeRow({ student, classId, onSelect }) {
  const structure = DB.getFeeStructureByClass(classId);
  const concessions = DB.getConcessionsByStudent(student.id);
  const { totalOwed, totalPaid, pending, advance } = DB.getStudentFeeSummary(student.id, structure, concessions);
  const fullyPaid = totalOwed > 0 && pending === 0; // includes overpaid

  return (
    <div
      className="list-item"
      style={{ cursor: "pointer" }}
      onClick={() => onSelect(student)}
    >
      <div
        className="avatar"
        style={fullyPaid ? { background: "var(--success-light)", color: "var(--success)" } : {}}
      >
        {student.photo
          ? <img src={student.photo} alt={student.name} />
          : student.name.charAt(0)}
      </div>
      <div className="item-info">
        <div className="item-name">{student.name}</div>
        <div className="item-sub">
          {student.rollNo ? `Roll ${student.rollNo} · ` : ""}
          {fullyPaid
            ? advance > 0
              ? `Paid · ${money(advance)} advance`
              : "All fees paid"
            : totalOwed > 0
              ? `Pending: ${money(pending)}`
              : "No fee structure"}
        </div>
      </div>
      <div style={{ flexShrink: 0 }}>
        {fullyPaid ? (
          <span
            title={advance > 0 ? `Fully paid · ${money(advance)} advance` : "Fully Paid"}
            style={{
              fontSize: 20,
              color: "var(--success)",
              fontWeight: 700,
              letterSpacing: -2,
            }}
          >
            ✓✓
          </span>
        ) : totalOwed > 0 ? (
          <span className="badge badge-orange">{money(pending)}</span>
        ) : (
          <span className="badge badge-gray">—</span>
        )}
      </div>
    </div>
  );
}

const CONCESSION_LABELS = [
  "Sibling Discount", "Merit Scholarship", "Need-Based Concession",
  "Staff Ward Discount", "Early Admission Discount", "RTE Concession",
  "Management Quota Discount", "Sports Quota", "Cultural/Arts Scholarship", "Other",
];

function InlineConcessionSection({ student, concessions, askConfirm, refresh, toast, deleteConcessionRecord }) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [label, setLabel] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [structureId, setStructureId] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);

  const structure = DB.getFeeStructureByClass(student.classId) || [];

  function openAdd() {
    setEditingId(null);
    setLabel(""); setAmount(""); setNote(""); setStructureId("");
    setShowForm(true);
    setShowSuggestions(false);
  }

  function openEdit(c) {
    setEditingId(c.id);
    setLabel(c.label); setAmount(String(c.amount)); setNote(c.note || ""); setStructureId(c.structureId || "");
    setShowForm(true);
    setShowSuggestions(false);
  }

  function cancel() {
    setShowForm(false);
    setEditingId(null);
  }

  function save() {
    if (!label.trim()) return toast("Enter a label for this concession");
    if (!Number(amount) || Number(amount) <= 0) return toast("Enter a valid discount amount");
    const data = {
      studentId: student.id,
      label: label.trim(),
      amount: Number(amount),
      note: note.trim(),
      structureId: structureId || null,
    };
    if (editingId) {
      DB.updateConcession(editingId, data);
      toast("Concession updated");
    } else {
      DB.addConcession(data);
      toast("Concession added");
    }
    haptic("light");
    refresh();
    cancel();
  }

  const filtered = CONCESSION_LABELS.filter(s => s.toLowerCase().includes(label.toLowerCase()));

  return (
    <div style={{ marginBottom: 12 }}>
      <div className="flex-between mb-8">
        <div className="font-bold text-sm">Concessions / Discounts</div>
        {!showForm && (
          <button className="btn btn-outline btn-xs" onClick={openAdd}>+ Add</button>
        )}
      </div>

      {/* Inline add/edit form */}
      {showForm && (
        <div className="card card-flat" style={{ marginBottom: 10, padding: "12px 14px" }}>
          <div className="font-bold text-sm" style={{ marginBottom: 10 }}>
            {editingId ? "Edit Concession" : "Add Concession"}
          </div>

          {/* Label with suggestions */}
          <div style={{ marginBottom: 10, position: "relative" }}>
            <div className="text-xs text-muted" style={{ marginBottom: 4 }}>Concession Label *</div>
            <input
              className="form-control"
              placeholder="e.g. Sibling Discount"
              value={label}
              onChange={e => { setLabel(e.target.value); setShowSuggestions(true); }}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
              style={{ width: "100%" }}
            />
            {showSuggestions && filtered.length > 0 && (
              <div style={{
                position: "absolute", top: "100%", left: 0, right: 0, zIndex: 10,
                background: "var(--white)", border: "1px solid var(--border)",
                borderRadius: "var(--radius-sm)", boxShadow: "var(--shadow)",
                maxHeight: 160, overflowY: "auto",
              }}>
                {filtered.map(s => (
                  <div
                    key={s}
                    onMouseDown={() => { setLabel(s); setShowSuggestions(false); }}
                    style={{ padding: "8px 12px", cursor: "pointer", fontSize: 14 }}
                  >
                    {s}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Fee Item */}
          {structure.length > 0 && (
            <div style={{ marginBottom: 10 }}>
              <div className="text-xs text-muted" style={{ marginBottom: 4 }}>Apply to Fee Item</div>
              <select
                className="form-control"
                value={structureId}
                onChange={e => setStructureId(e.target.value)}
                style={{ width: "100%" }}
              >
                <option value="">— General / All items —</option>
                {structure.map(item => (
                  <option key={item.id} value={item.id}>{item.label} ({money(item.amount)})</option>
                ))}
              </select>
            </div>
          )}

          {/* Amount */}
          <div style={{ marginBottom: 10 }}>
            <div className="text-xs text-muted" style={{ marginBottom: 4 }}>Discount Amount (₹) *</div>
            <input
              className="form-control"
              type="number"
              placeholder="e.g. 500"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              style={{ width: "100%" }}
            />
          </div>

          {/* Note */}
          <div style={{ marginBottom: 12 }}>
            <div className="text-xs text-muted" style={{ marginBottom: 4 }}>Note (optional)</div>
            <textarea
              className="form-control"
              placeholder="Reason or reference"
              rows={2}
              value={note}
              onChange={e => setNote(e.target.value)}
              style={{ width: "100%", resize: "none" }}
            />
          </div>

          <div className="flex gap-8">
            <button className="btn btn-primary" style={{ flex: 1 }} onClick={save}>
              {editingId ? "Update" : "Add Concession"}
            </button>
            <button className="btn btn-outline" style={{ flex: 1 }} onClick={cancel}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* List */}
      {concessions.length === 0 && !showForm ? (
        <div className="text-muted text-sm" style={{ padding: "4px 0", marginBottom: 4 }}>
          No concessions applied.
        </div>
      ) : (
        concessions.map(c => (
          <div key={c.id} className="card" style={{ marginBottom: 8 }}>
            <div className="flex-between mb-8">
              <div>
                <div className="font-bold text-sm">{c.label}</div>
                {c.structureId && structure.find(i => i.id === c.structureId) && (
                  <div className="text-xs" style={{ color: "var(--primary)", marginTop: 2 }}>
                    → {structure.find(i => i.id === c.structureId).label}
                  </div>
                )}
                {c.note && <div className="text-xs text-muted">{c.note}</div>}
              </div>
              <span className="badge badge-green">− {money(c.amount)}</span>
            </div>
            <div className="flex gap-8">
              <button className="btn btn-outline btn-xs" style={{ flex: 1 }} onClick={() => openEdit(c)}>
                Edit
              </button>
              <button className="btn btn-danger btn-xs" style={{ flex: 1 }} onClick={() => deleteConcessionRecord(c.id)}>
                Delete
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

/* ── PAYMENT HISTORY DOWNLOAD MODAL ── */
function DownloadHistoryModal({ student, fees, structure, concessions, itemSummary, grossOwed, totalDiscount, totalOwed, totalPaid, school, onClose }) {
  const today = new Date().toISOString().split("T")[0];
  const [filter, setFilter] = useState("all");
  const [fromDate, setFromDate] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() - 30);
    return d.toISOString().split("T")[0];
  });
  const [toDate, setToDate] = useState(today);

  function getDateRange() {
    const now = new Date();
    if (filter === "7days") {
      const from = new Date(); from.setDate(from.getDate() - 6);
      return { from: from.toISOString().split("T")[0], to: today };
    }
    if (filter === "month") {
      const from = new Date(); from.setDate(from.getDate() - 29);
      return { from: from.toISOString().split("T")[0], to: today };
    }
    if (filter === "custom") {
      return { from: fromDate, to: toDate };
    }
    return { from: null, to: null }; // all
  }

  function getFilteredFees() {
    const { from, to } = getDateRange();
    if (!from) return [...fees].sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
    return [...fees]
      .filter(f => f.date >= from && f.date <= to)
      .sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  }

  function buildHistoryPrintHtml(filteredFees) {
    const cls = DB.getClassById(student.classId);
    const { from, to } = getDateRange();
    const periodLabel = filter === "all"
      ? "All Time"
      : filter === "7days"
        ? "Last 7 Days"
        : filter === "month"
          ? "Last 30 Days"
          : `${DB.fmtDate(from)} – ${DB.fmtDate(to)}`;

    const sortedAll = [...fees].sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);

    // Build running balance map across all fees (for accurate balance column)
    let runningPaid = 0;
    const balanceMap = {};
    for (const f of sortedAll) {
      runningPaid += Number(f.paidAmount || 0);
      balanceMap[f.id] = totalOwed - runningPaid;
    }

    const filteredTotal = filteredFees.reduce((s, f) => s + Number(f.paidAmount || 0), 0);
    const balance = totalOwed - totalPaid;

    // Transaction rows — clean, no extra clutter
    const rowsHtml = filteredFees.length === 0
      ? `<tr><td colspan="5" style="text-align:center;padding:16px;color:#888;">No payments in this period.</td></tr>`
      : filteredFees.map((f, idx) => {
          const bal = balanceMap[f.id];
          const balText = bal > 0 ? `${money(bal)} due` : bal < 0 ? `${money(-bal)} adv.` : "Cleared";
          const balColor = bal > 0 ? "#e65100" : bal < 0 ? "#1565c0" : "#2e7d32";
          const rowBg = idx % 2 !== 0 ? "background:#f5f7ff;" : "";
          return `<tr style="${rowBg}">
            <td style="padding:7px 8px;border-bottom:1px solid #e8eaf0;color:#888;">${idx + 1}</td>
            <td style="padding:7px 8px;border-bottom:1px solid #e8eaf0;">${DB.fmtDate(f.date)}</td>
            <td style="padding:7px 8px;border-bottom:1px solid #e8eaf0;">${f.label || f.feeType || "—"}${f.receiptNo ? `<br><span style="font-size:10px;color:#999;">#${f.receiptNo} · ${f.paymentMode || ""}</span>` : (f.paymentMode ? `<br><span style="font-size:10px;color:#999;">${f.paymentMode}</span>` : "")}</td>
            <td style="padding:7px 8px;border-bottom:1px solid #e8eaf0;text-align:right;font-weight:700;color:#1565c0;">${money(f.paidAmount)}</td>
            <td style="padding:7px 8px;border-bottom:1px solid #e8eaf0;text-align:right;color:${balColor};font-size:11px;">${balText}</td>
          </tr>`;
        }).join("");

    return `
      <!-- Student details strip -->
      <table style="width:100%;border-collapse:collapse;font-size:12px;margin-bottom:16px;background:#f8faff;border-radius:6px;">
        <tr>
          <td style="padding:8px 10px;color:#555;width:110px;">Student</td>
          <td style="padding:8px 10px;font-weight:700;">${student.name}</td>
          <td style="padding:8px 10px;color:#555;width:90px;">Class</td>
          <td style="padding:8px 10px;font-weight:700;">${cls?.displayName || "—"}</td>
        </tr>
        <tr>
          <td style="padding:4px 10px 8px;color:#555;">Roll No.</td>
          <td style="padding:4px 10px 8px;font-weight:700;">${student.rollNo || "—"}</td>
          <td style="padding:4px 10px 8px;color:#555;">Period</td>
          <td style="padding:4px 10px 8px;font-weight:700;">${periodLabel}</td>
        </tr>
      </table>

      <!-- 3-box summary: Net Payable | Paid | Balance -->
      <div class="summary-row" style="margin-bottom:18px;">
        <div class="summary-cell">
          <div class="summary-label">Net Payable</div>
          <div class="summary-value blue">${money(totalOwed)}</div>
          ${totalDiscount > 0 ? `<div style="font-size:10px;color:#2e7d32;margin-top:3px;">${money(totalDiscount)} off</div>` : ""}
        </div>
        <div class="summary-cell">
          <div class="summary-label">Total Paid</div>
          <div class="summary-value green">${money(totalPaid)}</div>
        </div>
        <div class="summary-cell">
          <div class="summary-label">${balance > 0 ? "Balance Due" : balance < 0 ? "Advance" : "Status"}</div>
          <div class="summary-value ${balance > 0 ? "orange" : "green"}">${balance === 0 ? "Cleared" : money(Math.abs(balance))}</div>
        </div>
      </div>

      <!-- Transactions table -->
      <div style="font-size:12px;font-weight:700;color:#555;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px;">
        Payment Transactions
        <span style="font-size:11px;font-weight:400;color:#aaa;margin-left:6px;text-transform:none;">${periodLabel}${filteredFees.length > 0 ? ` · ${filteredFees.length} record${filteredFees.length > 1 ? "s" : ""}` : ""}</span>
      </div>
      <table class="print-table" style="margin-bottom:20px;">
        <thead>
          <tr>
            <th style="width:28px;">#</th>
            <th>Date</th>
            <th>Fee Item</th>
            <th style="text-align:right;">Paid</th>
            <th style="text-align:right;">Balance</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
        <tfoot>
          <tr style="background:#e8edf5;">
            <td colspan="3" style="padding:8px 8px;font-weight:700;color:#333;">Period Total</td>
            <td style="padding:8px;text-align:right;font-weight:800;font-size:14px;color:#1565c0;">${money(filteredTotal)}</td>
            <td></td>
          </tr>
        </tfoot>
      </table>

      <!-- Signature line -->
      <div style="display:table;width:100%;margin-top:16px;border-top:1px dashed #dde;padding-top:10px;">
        <div style="display:table-cell;font-size:11px;color:#aaa;">Authorised Signature: _________________</div>
        <div style="display:table-cell;text-align:right;font-size:11px;color:#aaa;">Seal</div>
      </div>`;
  }

  function handleDownload() {
    const filteredFees = getFilteredFees();
    const { from, to } = getDateRange();
    const cls = DB.getClassById(student.classId);
    const periodLabel = filter === "all" ? "All_Time"
      : filter === "7days" ? "Last_7_Days"
      : filter === "month" ? "Last_30_Days"
      : `${from}_to_${to}`;
    const safeName = student.name.replace(/[^a-zA-Z0-9]/g, "_");
    const bodyHtml = buildHistoryPrintHtml(filteredFees);
    const { from: f, to: t } = getDateRange();
    const subtitle = filter === "custom" && f && t
      ? `${DB.fmtDate(f)} – ${DB.fmtDate(t)}`
      : filter === "7days" ? "Last 7 Days"
      : filter === "month" ? "Last 30 Days"
      : cls?.displayName || "";
    printPage({
      schoolName: school?.name,
      schoolLogo: school?.logo,
      title: `Payment History — ${student.name}`,
      subtitle,
      fileName: `Payment_History_${safeName}_${periodLabel}`,
      displayName: `${student.name} · Payment History`,
      bodyHtml,
    });
  }

  function handleShare() {
    const filteredFees = getFilteredFees();
    const { from, to } = getDateRange();
    const cls = DB.getClassById(student.classId);
    const bodyHtml = buildHistoryPrintHtml(filteredFees);
    const subtitle = filter === "custom" && from && to
      ? `${DB.fmtDate(from)} – ${DB.fmtDate(to)}`
      : filter === "7days" ? "Last 7 Days"
      : filter === "month" ? "Last 30 Days"
      : cls?.displayName || "";
    const title = `Payment History — ${student.name}`;
    sharePDF(buildReceiptPageHtml({ school, title, subtitle, bodyHtml }), title);
  }

  const filteredCount = getFilteredFees().length;

  return createPortal(
    <div
      className="overlay active"
      style={{ zIndex: 1100 }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="sheet" style={{ maxHeight: "85vh" }}>
        <div className="sheet-handle" />
        <div className="sheet-header">
          <div className="sheet-title">Download Payment History</div>
          <button className="sheet-close" onClick={onClose}>
            <svg viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12" /></svg>
          </button>
        </div>
        <div className="sheet-body">
          <div className="text-sm text-muted" style={{ marginBottom: 14 }}>
            Select a period to include in the receipts list.
          </div>

          {/* Filter buttons */}
          <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
            {[
              { key: "all", label: "All Time" },
              { key: "7days", label: "Last 7 Days" },
              { key: "month", label: "Last 30 Days" },
              { key: "custom", label: "Custom Range" },
            ].map(opt => (
              <button
                key={opt.key}
                onClick={() => setFilter(opt.key)}
                style={{
                  padding: "7px 14px",
                  borderRadius: "var(--radius-sm)",
                  border: filter === opt.key ? "2px solid var(--primary)" : "1.5px solid var(--border)",
                  background: filter === opt.key ? "var(--primary-light)" : "var(--white)",
                  color: filter === opt.key ? "var(--primary)" : "var(--text)",
                  fontWeight: filter === opt.key ? 700 : 400,
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Custom date inputs */}
          {filter === "custom" && (
            <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
              <div style={{ flex: 1 }}>
                <div className="text-xs text-muted" style={{ marginBottom: 4 }}>From</div>
                <input
                  type="date"
                  className="form-control"
                  value={fromDate}
                  max={toDate}
                  onChange={e => setFromDate(e.target.value)}
                  style={{ width: "100%" }}
                />
              </div>
              <div style={{ flex: 1 }}>
                <div className="text-xs text-muted" style={{ marginBottom: 4 }}>To</div>
                <input
                  type="date"
                  className="form-control"
                  value={toDate}
                  min={fromDate}
                  max={today}
                  onChange={e => setToDate(e.target.value)}
                  style={{ width: "100%" }}
                />
              </div>
            </div>
          )}

          {/* Preview count */}
          <div
            className="prereq-banner"
            style={{
              background: filteredCount > 0 ? "var(--primary-light)" : "var(--bg)",
              border: `1px solid ${filteredCount > 0 ? "rgba(21,101,192,0.2)" : "var(--border)"}`,
              marginBottom: 16,
            }}
          >
            <div style={{ flex: 1 }}>
              <div
                className="prereq-text"
                style={{ color: filteredCount > 0 ? "var(--primary)" : "var(--muted)" }}
              >
                {filteredCount > 0
                  ? `${filteredCount} payment record${filteredCount > 1 ? "s" : ""} will be included`
                  : "No payments in this period"}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 10 }}>
            <button
              className="btn btn-primary"
              style={{ flex: 1 }}
              disabled={filteredCount === 0}
              onClick={handleDownload}
            >
              ↓ Download / Print
            </button>
            <button
              className="btn btn-outline"
              style={{ flex: 1 }}
              disabled={filteredCount === 0}
              onClick={handleShare}
            >
              ↑ Share PDF
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

/* ── FEE BREAKUP SHEET (inline modal inside page) ── */
function StudentFeeDetail({ student, classId, onClose, onCollect, askConfirm, refresh, toast, school }) {
  const fees = DB.getFeesByStudent(student.id);
  const structure = DB.getFeeStructureByClass(classId);
  const concessions = DB.getConcessionsByStudent(student.id);
  const [showDownloadModal, setShowDownloadModal] = useState(false);

  const { grossOwed, totalDiscount, totalOwed, totalPaid, pending, advance } =
    DB.getStudentFeeSummary(student.id, structure, concessions);
  const itemSummary = DB.getStudentFeeItemSummary(student.id, structure, concessions);

  function deleteRecord(id) {
    askConfirm("Delete Record", "Delete this fee record?", () => {
      DB.deleteFee(id);
      toast("Deleted");
      haptic("medium");
      refresh();
    });
  }

  function deleteConcessionRecord(id) {
    askConfirm("Delete Concession", "Remove this concession/discount?", () => {
      DB.deleteConcession(id);
      toast("Concession removed");
      haptic("medium");
      refresh();
    });
  }

  function printReceipt(fee) {
    const cls = DB.getClassById(student.classId);
    const today = new Date().toISOString().split("T")[0];
    const safeName = student.name.replace(/[^a-zA-Z0-9]/g, "_");
    const receiptNo = fee.receiptNo ? `_${fee.receiptNo}` : "";
    const bodyHtml = buildReceiptHtml(fee, cls);
    const feeLabel = fee.label || fee.feeType || "Fee";
    const feeDate = DB.fmtDate(fee.date);
    printPage({
      schoolName: school?.name,
      schoolLogo: school?.logo,
      title: "Fee Receipt",
      subtitle: cls?.displayName,
      fileName: `Fee_Receipt_${safeName}${receiptNo}_${today}`,
      displayName: `${student.name} · Fee Receipt · ${feeDate}`,
      bodyHtml,
    });
  }

  function shareReceipt(fee) {
    const cls = DB.getClassById(student.classId);
    const bodyHtml = buildReceiptHtml(fee, cls);
    const title = `Fee Receipt — ${student.name}`;
    sharePDF(buildReceiptPageHtml({ school, title, subtitle: cls?.displayName, bodyHtml }), title);
  }

  function buildReceiptHtml(fee, cls) {
    // Group all fees collected in one sitting via receiptGroupId (reliable),
    // fall back to receiptNo match for older records, then just this fee.
    const receiptFees = fee.receiptGroupId
      ? fees.filter(f => f.receiptGroupId === fee.receiptGroupId)
      : fee.receiptNo
        ? fees.filter(f => f.receiptNo === fee.receiptNo)
        : [fee];

    // Sorted timeline of ALL fees for this student
    const sortedFees = [...fees].sort((a, b) =>
      a.date < b.date ? -1 : a.date > b.date ? 1 : (a.id < b.id ? -1 : 1)
    );
    // Find the last fee in this receipt group (chronologically) to set the cutoff
    const lastFeeInReceipt = receiptFees.reduce((latest, f) => {
      return sortedFees.findIndex(x => x.id === f.id) >
             sortedFees.findIndex(x => x.id === latest.id) ? f : latest;
    }, receiptFees[0]);
    const lastIndex = sortedFees.findIndex(f => f.id === lastFeeInReceipt.id);

    // Cumulative paid up to and including this receipt
    const paidUpToNow = sortedFees.slice(0, lastIndex + 1)
      .reduce((s, f) => s + Number(f.paidAmount || 0), 0);
    const balanceAfterThis = totalOwed - paidUpToNow;
    const isAdvance = balanceAfterThis < 0;

    // Total paid in this receipt
    const receiptTotal = receiptFees.reduce((s, f) => s + Number(f.paidAmount || 0), 0);

    // Build line items using itemSummary (pre-computed per-item breakdown from DB helper)
    const grossTotal = structure.reduce((s, item) => s + Number(item.amount || 0), 0);
    const generalDiscount = concessions.filter(c => !c.structureId)
      .reduce((s, c) => s + Number(c.amount || 0), 0);

    const lineItemRows = receiptFees.map(f => {
      // Find matching itemSummary entry for accurate concession/netDue values
      const summary = itemSummary.find(s => s.structureId === f.structureId);
      const grossAmt  = Number(f.totalAmount || 0);
      const concAmt   = summary ? summary.concessionAmt : 0;
      const netDue    = summary ? summary.netDue : grossAmt;
      const paid      = Number(f.paidAmount || 0);
      // Outstanding for this item BEFORE this receipt (all earlier payments on same structureId)
      const prevPaid = sortedFees
        .slice(0, lastIndex + 1)
        .filter(x => x.id !== f.id && x.structureId === f.structureId)
        .reduce((s, x) => s + Number(x.paidAmount || 0), 0);
      const outstanding = Math.max(0, netDue - prevPaid);

      return `
        <tr>
          <td style="padding:6px 4px;border-bottom:1px solid #e8edf5;">${f.label || f.feeType || "Fee"}</td>
          <td style="padding:6px 4px;border-bottom:1px solid #e8edf5;text-align:right;color:#555;">${money(grossAmt)}</td>
          ${concAmt > 0
            ? `<td style="padding:6px 4px;border-bottom:1px solid #e8edf5;text-align:right;color:#2e7d32;">− ${money(concAmt)}</td>`
            : `<td style="padding:6px 4px;border-bottom:1px solid #e8edf5;text-align:right;color:#aaa;">—</td>`
          }
          <td style="padding:6px 4px;border-bottom:1px solid #e8edf5;text-align:right;color:#333;">${money(outstanding)}</td>
          <td style="padding:6px 4px;border-bottom:1px solid #e8edf5;text-align:right;font-weight:700;color:#1565c0;">${money(paid)}</td>
        </tr>`;
    }).join("");

    // Net due total for items in this receipt
    const receiptNetDue = receiptFees.reduce((s, f) => {
      const sum = itemSummary.find(x => x.structureId === f.structureId);
      return s + (sum ? sum.netDue : Number(f.totalAmount || 0));
    }, 0);

    return `
      <div class="receipt-box">
        <div class="receipt-meta">
          <div class="receipt-meta-l"><b>Receipt #:</b> ${fee.receiptNo || "—"}</div>
          <div class="receipt-meta-r"><b>Date:</b> ${DB.fmtDate(fee.date)}</div>
        </div>
        <table class="receipt-detail">
          <tr><td>Student</td><td style="font-weight:700;">${student.name}</td></tr>
          <tr><td>Class</td><td style="font-weight:700;">${cls?.displayName || "—"}</td></tr>
          <tr><td>Roll No.</td><td style="font-weight:700;">${student.rollNo || "—"}</td></tr>
          <tr><td>Parent</td><td style="font-weight:700;">${student.fatherName || student.motherName || student.guardianName || "—"}</td></tr>
          <tr><td>Payment Mode</td><td style="font-weight:700;">${fee.paymentMode || "—"}</td></tr>
        </table>

        <!-- Line items table -->
        <table style="width:100%;border-collapse:collapse;font-size:12px;margin-bottom:12px;">
          <thead>
            <tr style="background:#e8edf5;">
              <th style="padding:6px 4px;text-align:left;font-weight:600;color:#333;">Fee Item</th>
              <th style="padding:6px 4px;text-align:right;font-weight:600;color:#333;">Gross</th>
              <th style="padding:6px 4px;text-align:right;font-weight:600;color:#2e7d32;">Concession</th>
              <th style="padding:6px 4px;text-align:right;font-weight:600;color:#333;">Outstanding</th>
              <th style="padding:6px 4px;text-align:right;font-weight:600;color:#1565c0;">Paid</th>
            </tr>
          </thead>
          <tbody>${lineItemRows}</tbody>
          <tfoot>
            <tr style="background:#f0f4ff;">
              <td colspan="3" style="padding:7px 4px;font-weight:700;font-size:13px;">Total This Receipt</td>
              <td style="padding:7px 4px;text-align:right;font-weight:600;color:#555;font-size:12px;">${money(receiptNetDue)}</td>
              <td style="padding:7px 4px;text-align:right;font-weight:800;font-size:15px;color:#1565c0;">${money(receiptTotal)}</td>
            </tr>
          </tfoot>
        </table>

        <div class="receipt-amount-box" style="padding:10px 12px;">
          <div style="display:table;width:100%;margin-bottom:4px;">
            <div style="display:table-cell;font-size:12px;color:#555;">Total Fees</div>
            <div style="display:table-cell;text-align:right;font-size:12px;color:#555;">${money(grossOwed)}</div>
          </div>
          ${totalDiscount > 0 ? `
          <div style="display:table;width:100%;margin-bottom:4px;">
            <div style="display:table-cell;font-size:12px;color:#2e7d32;">Concession / Discount</div>
            <div style="display:table-cell;text-align:right;font-size:12px;color:#2e7d32;">− ${money(totalDiscount)}</div>
          </div>
          <div style="display:table;width:100%;margin-bottom:8px;padding-bottom:8px;border-bottom:1px solid #c5cae9;">
            <div style="display:table-cell;font-size:12px;color:#333;font-weight:600;">Net Payable</div>
            <div style="display:table-cell;text-align:right;font-size:12px;color:#333;font-weight:600;">${money(totalOwed)}</div>
          </div>` : `<div style="margin-bottom:8px;padding-bottom:8px;border-bottom:1px solid #c5cae9;"></div>`}
          <div style="display:table;width:100%;margin-bottom:4px;">
            <div style="display:table-cell;font-size:12px;color:#555;">Previously Paid</div>
            <div style="display:table-cell;text-align:right;font-size:12px;color:#555;">${money(paidUpToNow - receiptTotal)}</div>
          </div>
          <div style="display:table;width:100%;">
            <div style="display:table-cell;font-size:13px;color:#555;vertical-align:middle;font-weight:600;">Paid This Receipt</div>
            <div style="display:table-cell;text-align:right;font-size:22px;font-weight:800;color:#1565c0;">${money(receiptTotal)}</div>
          </div>
          ${balanceAfterThis > 0
            ? `<div style="margin-top:8px;padding-top:8px;border-top:1px dashed #f0b880;">
                <div style="font-size:12px;font-weight:700;color:#e65100;margin-bottom:6px;">Balance Due: ${money(balanceAfterThis)}</div>
                <table style="width:100%;border-collapse:collapse;font-size:11px;">
                  ${itemSummary.map(s => {
                    // Paid for this item up to and including this receipt
                    const paidForItem = sortedFees
                      .slice(0, lastIndex + 1)
                      .filter(f => f.structureId === s.structureId)
                      .reduce((x, f) => x + Number(f.paidAmount || 0), 0);
                    const itemBalance = s.netDue - paidForItem;
                    if (itemBalance <= 0.005) return "";
                    return `<tr>
                      <td style="padding:3px 4px;color:#333;">${s.label}</td>
                      <td style="padding:3px 4px;text-align:right;color:#888;font-size:10px;">${money(s.netDue)} due · ${money(paidForItem)} paid</td>
                      <td style="padding:3px 4px;text-align:right;font-weight:600;color:#e65100;">${money(itemBalance)}</td>
                    </tr>`;
                  }).join("")}
                </table>
              </div>`
            : isAdvance
              ? `<div style="font-size:11px;color:#1565c0;margin-top:6px;">&#10003; Fully paid · ${money(-balanceAfterThis)} advance</div>`
              : `<div style="font-size:11px;color:#2e7d32;margin-top:6px;">&#10003; All fees paid</div>`
          }
        </div>
        <div class="receipt-footer">
          <div class="receipt-footer-l">Authorised Signature: _________________</div>
          <div class="receipt-footer-r">Seal</div>
        </div>
      </div>`;
  }

  return (
    <>
    <div
      className="overlay active"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="sheet">
        <div className="sheet-handle" />
        <div className="sheet-header">
          <div className="sheet-title">Fee Details</div>
          <button className="sheet-close" onClick={onClose}>
            <svg viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12" /></svg>
          </button>
        </div>
        <div className="sheet-body">

        {/* Student info */}
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
          <div className="avatar" style={{ width: 48, height: 48, fontSize: 20, flexShrink: 0 }}>
            {student.photo ? <img src={student.photo} alt={student.name} /> : student.name.charAt(0)}
          </div>
          <div>
            <div className="font-bold" style={{ fontSize: 16 }}>{student.name}</div>
            {student.rollNo && (
              <div className="text-sm text-muted">Roll {student.rollNo}</div>
            )}
          </div>
        </div>

        {/* Summary stats */}
        <div className="stat-grid" style={{ marginBottom: 14 }}>
          <StatCard label="Paid" value={money(totalPaid)} cls="green" />
          {advance > 0 ? (
            <StatCard label="Advance" value={money(advance)} cls="" />
          ) : (
            <StatCard label="Pending" value={money(pending)} cls={pending > 0 ? "orange" : ""} />
          )}
        </div>
        {totalDiscount > 0 && (
          <div
            className="prereq-banner"
            style={{
              background: "var(--success-light)",
              border: "1px solid rgba(46,125,50,0.2)",
              marginBottom: 12,
            }}
          >
            <div style={{ flex: 1 }}>
              <div className="prereq-text" style={{ color: "var(--success)" }}>
                {money(totalDiscount)} concession/discount applied — net fee: {money(totalOwed)}
              </div>
            </div>
          </div>
        )}
        {advance > 0 && (
          <div
            className="prereq-banner"
            style={{
              background: "var(--primary-light)",
              border: "1px solid rgba(21,101,192,0.2)",
              marginBottom: 12,
            }}
          >
            <div style={{ flex: 1 }}>
              <div className="prereq-text" style={{ color: "var(--primary)" }}>
                {money(advance)} advance balance — student has paid more than the fee structure total.
              </div>
            </div>
          </div>
        )}

        {/* Fee structure overview */}
        {structure.length > 0 && (
          <div className="card card-flat" style={{ marginBottom: 12 }}>
            <div className="font-bold text-sm mb-8">Fee Structure</div>
            {itemSummary.map((s) => (
              <div key={s.structureId} className="flex-between" style={{ padding: "5px 0", borderBottom: "1px solid var(--border)" }}>
                <div>
                  <span className="text-sm">{s.label}</span>
                  {s.concessionAmt > 0 && (
                    <span className="text-xs" style={{ color: "var(--success)", marginLeft: 6 }}>
                      − {money(s.concessionAmt)} off
                    </span>
                  )}
                </div>
                <span className="text-sm">
                  <span style={{ color: "var(--success)", fontWeight: 600 }}>{money(s.totalPaid)}</span>
                  <span className="text-muted"> / {money(s.netDue)}</span>
                  {s.balance > 0 && (
                    <span style={{ color: "var(--warning)", marginLeft: 4, fontSize: 11 }}>
                      ({money(s.balance)} due)
                    </span>
                  )}
                  {s.balance < 0 && (
                    <span style={{ color: "var(--primary)", marginLeft: 4, fontSize: 11 }}>
                      (+{money(-s.balance)} advance)
                    </span>
                  )}
                </span>
              </div>
            ))}
            {totalDiscount > 0 && (
              <div className="flex-between" style={{ padding: "5px 0", borderTop: "1px solid var(--border)", marginTop: 4 }}>
                <span className="text-sm font-bold">Gross Total</span>
                <span className="text-sm font-bold">{money(grossOwed)}</span>
              </div>
            )}
            {totalDiscount > 0 && (
              <div className="flex-between" style={{ padding: "4px 0" }}>
                <span className="text-sm" style={{ color: "var(--success)" }}>Concession / Discount</span>
                <span className="text-sm" style={{ color: "var(--success)", fontWeight: 600 }}>− {money(totalDiscount)}</span>
              </div>
            )}
            {totalDiscount > 0 && (
              <div className="flex-between" style={{ padding: "4px 0", borderTop: "1px solid var(--border)" }}>
                <span className="text-sm font-bold">Net Payable</span>
                <span className="text-sm font-bold" style={{ color: "var(--primary)" }}>{money(totalOwed)}</span>
              </div>
            )}
          </div>
        )}

        {/* Concessions section */}
        <InlineConcessionSection
          student={student}
          concessions={concessions}
          askConfirm={askConfirm}
          refresh={refresh}
          toast={toast}
          deleteConcessionRecord={deleteConcessionRecord}
        />

        {/* Payment history */}
        <div className="flex-between mb-8">
          <div className="font-bold text-sm">Payment History</div>
          {fees.length > 0 && (
            <button
              className="btn btn-outline btn-xs"
              style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
              onClick={() => setShowDownloadModal(true)}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              Download
            </button>
          )}
        </div>
        {fees.length === 0 ? (
          <div className="text-muted text-sm" style={{ padding: "8px 0", marginBottom: 12 }}>
            No payments recorded yet.
          </div>
        ) : (() => {
          // Build a running balance map keyed by fee id
          const sortedFees = [...fees].sort((a, b) =>
            a.date < b.date ? -1 : a.date > b.date ? 1 : (a.id < b.id ? -1 : 1)
          );
          let runningPaid = 0;
          const balanceMap = {};
          for (const f of sortedFees) {
            runningPaid += Number(f.paidAmount || 0);
            balanceMap[f.id] = totalOwed - runningPaid; // positive = still due, negative = advance
          }
          return [...fees].reverse().map((fee) => {
            const bal = balanceMap[fee.id];
            return (
              <div key={fee.id} className="card" style={{ marginBottom: 8 }}>
                <div className="flex-between mb-8">
                  <div>
                    <div className="font-bold text-sm">{fee.label || fee.feeType}</div>
                    <div className="text-xs text-muted">
                      {DB.fmtDate(fee.date)}
                      {fee.receiptNo && ` · #${fee.receiptNo}`}
                      {fee.paymentMode && ` · ${fee.paymentMode}`}
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div className="text-xs text-muted">
                      Total: <span style={{ fontWeight: 600, color: "var(--text)" }}>{money(fee.totalAmount)}</span>
                    </div>
                    <div className="text-xs" style={{ marginTop: 2 }}>
                      Paid: <span style={{ fontWeight: 700, color: "var(--success)" }}>{money(fee.paidAmount)}</span>
                    </div>
                  </div>
                </div>
                <div className="flex-between">
                  <span className="text-xs text-muted">
                    {bal > 0
                      ? `Balance after: ${money(bal)}`
                      : bal < 0
                        ? `Advance: ${money(-bal)}`
                        : "Fully paid"}
                  </span>
                  <div className="flex gap-8">
                    <button
                      className="btn btn-outline btn-xs"
                      onClick={() => printReceipt(fee)}
                    >
                      Receipt
                    </button>
                    <button
                      className="btn btn-outline btn-xs"
                      style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
                      onClick={() => shareReceipt(fee)}
                    >
                      Share
                    </button>
                    <button
                      className="btn btn-danger btn-xs"
                      onClick={() => deleteRecord(fee.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          });
        })()}

        <button className="btn btn-primary mt-12" onClick={onCollect}>
          + Collect Fee
        </button>
        </div>{/* end sheet-body */}
      </div>
    </div>

    {/* Download history modal */}
    {showDownloadModal && (
      <DownloadHistoryModal
        student={student}
        fees={fees}
        structure={structure}
        concessions={concessions}
        itemSummary={itemSummary}
        grossOwed={grossOwed}
        totalDiscount={totalDiscount}
        totalOwed={totalOwed}
        totalPaid={totalPaid}
        school={school}
        onClose={() => setShowDownloadModal(false)}
      />
    )}
    </>
  );
}

/* ── FEES PAGE ── */
export function FeesPage({ tick, refresh, toast, openSheet, askConfirm, school }) {
  const classes = useMemo(() => DB.getClasses(), [tick]);
  const [selectedClassId, setSelectedClassId] = useState(() => {
    const cls = DB.getClasses();
    return cls.length > 0 ? cls[0].id : "";
  });
  const [selectedStudent, setSelectedStudent] = useState(null);

  // ── Fee → Income toggle ────────────────────────────────────
  const [feeAutoIncome, setFeeAutoIncome] = useState(
    () => DB.getSetting("feeAutoIncome", false)
  );
  function toggleFeeAutoIncome() {
    const next = !feeAutoIncome;
    DB.setSetting("feeAutoIncome", next);
    setFeeAutoIncome(next);
    toast(next ? "Fee collections will auto-add to income" : "Auto income sync disabled");
    haptic("light");
  }

  const classId = selectedClassId || (classes.length > 0 ? classes[0].id : "");
  const classIds = classes.map((c) => c.id);
  const classIdx = classIds.indexOf(classId);

  // Swipe between classes
  const { handlers: swipeHandlers, containerStyle: swipeContainerStyle, contentStyle: swipeContentStyle, contentKey: swipeContentKey } = useSwipeTabs(classIds, classId, setSelectedClassId);

  const students = useMemo(
    () => (classId ? DB.getStudentsByClass(classId) : []),
    [tick, classId],
  );

  const allFees = useMemo(() => DB.getFees(), [tick]);
  const hasClasses = classes.length > 0;
  const hasStudents = DB.getStudents().length > 0;
  const hasStructure = classId ? DB.getFeeStructureByClass(classId).length > 0 : false;

  const paid = allFees.reduce((s, f) => s + Number(f.paidAmount || 0), 0);
  const totalOwedAll = useMemo(() => {
    return DB.getStudents().reduce((sum, s) => {
      const struct = DB.getFeeStructureByClass(s.classId);
      const discount = DB.getConcessionsByStudent(s.id).reduce((d, c) => d + Number(c.amount || 0), 0);
      const gross = struct.reduce((ss, item) => ss + Number(item.amount || 0), 0);
      return sum + Math.max(0, gross - discount);
    }, 0);
  }, [tick]);
  const pending = Math.max(0, totalOwedAll - paid);

  function openCollect(preStudentId) {
    if (!hasClasses) return toast("Add a class first, then add students");
    if (!hasStudents) return toast("Add students before collecting fees");
    if (!hasStructure) return toast("Set up a fee structure for this class first");
    openSheet({ type: "feeCollect", prefill: { classId, studentId: preStudentId || "" } });
  }

  const openCollectNew = useCallback(() => openCollect(), [classId, hasClasses, hasStudents, hasStructure]); // eslint-disable-line react-hooks/exhaustive-deps

  function openStructure() {
    if (!hasClasses) return toast("Add a class first before setting up fee structure");
    openSheet({ type: "feeStructure" });
  }

  // Header rendered via portal — sits above page-content so it doesn't scroll.
  // Use state so we re-render once the slot div is in the DOM.
  const [headerSlot, setHeaderSlot] = useState(null);
  useEffect(() => {
    const el = document.getElementById("fee-header-slot");
    if (el) setHeaderSlot(el);
  }, []);

  const headerContent = (
    <div className="fee-sticky-header">
      <Section title="Fees">
        <div className="flex gap-8">
          <button className="btn btn-outline btn-sm" onClick={openStructure}>Structure</button>
          <button className="btn btn-primary btn-sm" onClick={openCollectNew}>+ Collect</button>
        </div>
      </Section>

      {!hasClasses && (
        <PrereqBanner message="Add classes and students before managing fees."
          action="Add Class" onAction={() => openSheet({ type: "class" })} />
      )}
      {hasClasses && !hasStudents && (
        <PrereqBanner message="Add students to a class before collecting fees."
          action="Add Student" onAction={() => openSheet({ type: "student" })} />
      )}
      {hasClasses && hasStudents && !hasStructure && classId && (
        <PrereqBanner message="No fee structure set for this class. Set it up before collecting fees."
          action="Set Up Structure" onAction={openStructure} />
      )}

      <div className="stat-grid" style={{ marginBottom: 10 }}>
        <StatCard label="Collected" value={money(paid)} cls="green" />
        <StatCard label="Pending" value={money(pending)} cls="orange" />
      </div>

      {/* ── Auto-add fee to income toggle ── */}
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        background: "var(--card-bg, #fff)", border: "1px solid var(--border)",
        borderRadius: "var(--radius)", padding: "10px 14px", marginBottom: 8,
      }}>
        <div>
          <div className="font-bold text-sm">Add Fee to Income</div>
          <div className="text-xs text-muted" style={{ marginTop: 2 }}>
            Each fee collection auto-appears in Expenses → Income
          </div>
        </div>
        <button
          onClick={toggleFeeAutoIncome}
          style={{
            position: "relative", width: 44, height: 24, borderRadius: 12,
            border: "none", cursor: "pointer", padding: 0, flexShrink: 0,
            background: feeAutoIncome ? "var(--primary, #1976d2)" : "var(--border, #ccc)",
            transition: "background 0.2s",
          }}
          aria-label="Toggle auto-add fee to income"
        >
          <span style={{
            position: "absolute", top: 3,
            left: feeAutoIncome ? 23 : 3,
            width: 18, height: 18, borderRadius: "50%",
            background: "#fff", transition: "left 0.2s",
            boxShadow: "0 1px 3px rgba(0,0,0,0.3)",
          }} />
        </button>
      </div>

      {hasClasses && (
        <div className="chip-row" style={{ marginBottom: 6 }}>
          {classes.map((cls) => (
            <button key={cls.id}
              className={`chip${classId === cls.id ? " active" : ""}`}
              onClick={() => setSelectedClassId(cls.id)}>
              {cls.displayName}
            </button>
          ))}
        </div>
      )}

      {classes.length > 1 && classId && (
        <div className="swipe-hint" style={{ justifyContent: "space-between", marginBottom: 0 }}>
          {classIdx > 0 && <span>‹ {classes[classIdx - 1].displayName}</span>}
          <span style={{ flex: 1 }} />
          {classIdx < classes.length - 1 && <span>{classes[classIdx + 1].displayName} ›</span>}
        </div>
      )}
    </div>
  );

  return (
    <>
      {headerSlot && createPortal(headerContent, headerSlot)}

      {/* Student list — this is all that scrolls */}
      {hasClasses && hasStudents && classId && (
        <div {...swipeHandlers} style={swipeContainerStyle}>
          <div key={swipeContentKey} style={swipeContentStyle}>
            {students.length === 0 ? (
              <Empty title="No students in this class" sub="Add students to see fee status"
                icon="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
            ) : (
              students.map((student) => (
                <StudentFeeRow key={student.id} student={student} classId={classId} onSelect={setSelectedStudent} />
              ))
            )}
          </div>
        </div>
      )}

      {!hasClasses && !hasStudents && (
        <Empty title="No fee records" sub="Add classes and students to get started"
          icon="M12 1v22M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
      )}

      {selectedStudent && createPortal(
        <StudentFeeDetail
          key={selectedStudent.id + tick}
          student={selectedStudent}
          classId={classId}
          school={school}
          onClose={() => setSelectedStudent(null)}
          onCollect={() => { setSelectedStudent(null); openCollect(selectedStudent.id); }}
          askConfirm={askConfirm}
          refresh={refresh}
          toast={toast}
          openSheet={openSheet}
        />,
        document.body
      )}
    </>
  );
}
