import React, { useCallback, useMemo, useRef, useState } from "react";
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
  const fees = DB.getFeesByStudent(student.id);
  const structure = DB.getFeeStructureByClass(classId);
  const concessions = DB.getConcessionsByStudent(student.id);

  const totalDiscount = concessions.reduce((s, c) => s + Number(c.amount || 0), 0);
  const totalOwed = Math.max(0, structure.reduce((s, item) => s + Number(item.amount || 0), 0) - totalDiscount);
  const totalPaid = fees.reduce((s, f) => s + Number(f.paidAmount || 0), 0);
  const pending = Math.max(0, totalOwed - totalPaid);
  const advance = Math.max(0, totalPaid - totalOwed);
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

/* ── FEE BREAKUP SHEET (inline modal inside page) ── */
function StudentFeeDetail({ student, classId, onClose, onCollect, askConfirm, refresh, toast, school, openSheet }) {
  const fees = DB.getFeesByStudent(student.id);
  const structure = DB.getFeeStructureByClass(classId);
  const concessions = DB.getConcessionsByStudent(student.id);

  const totalDiscount = concessions.reduce((s, c) => s + Number(c.amount || 0), 0);
  const grossOwed = structure.reduce((s, item) => s + Number(item.amount || 0), 0);
  const totalOwed = Math.max(0, grossOwed - totalDiscount);
  const totalPaid = fees.reduce((s, f) => s + Number(f.paidAmount || 0), 0);
  const pending = Math.max(0, totalOwed - totalPaid);
  const advance = Math.max(0, totalPaid - totalOwed);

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
    printPage({
      schoolName: school?.name,
      schoolLogo: school?.logo,
      title: "Fee Receipt",
      subtitle: cls?.displayName,
      fileName: `Fee_Receipt_${safeName}${receiptNo}_${today}`,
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
        </table>
        <div class="receipt-amount-box">
          <div style="display:table;width:100%;margin-bottom:6px;">
            <div style="display:table-cell;font-weight:600;">${fee.label || fee.feeType}</div>
            <div style="display:table-cell;text-align:right;font-size:11px;color:#555;">${fee.paymentMode || ""}</div>
          </div>
          <div style="display:table;width:100%;">
            <div style="display:table-cell;font-size:13px;color:#555;vertical-align:middle;">Amount Paid</div>
            <div style="display:table-cell;text-align:right;font-size:22px;font-weight:800;color:#1565c0;">${money(fee.paidAmount)}</div>
          </div>
          ${Number(fee.paidAmount) < Number(fee.totalAmount)
            ? `<div style="font-size:11px;color:#e65100;margin-top:4px;">Balance due: ${money(Number(fee.totalAmount) - Number(fee.paidAmount))}</div>`
            : `<div style="font-size:11px;color:#2e7d32;margin-top:4px;">&#10003; Fully paid</div>`
          }
        </div>
        <div class="receipt-footer">
          <div class="receipt-footer-l">Authorised Signature: _________________</div>
          <div class="receipt-footer-r">Seal</div>
        </div>
      </div>`;
  }

  return (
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
            {structure.map((item) => {
              const itemPaid = fees
                .filter((f) => f.structureId === item.id)
                .reduce((s, f) => s + Number(f.paidAmount || 0), 0);
              const itemPending = Math.max(0, Number(item.amount) - itemPaid);
              const itemAdvance = Math.max(0, itemPaid - Number(item.amount));
              return (
                <div key={item.id} className="flex-between" style={{ padding: "5px 0", borderBottom: "1px solid var(--border)" }}>
                  <span className="text-sm">{item.label}</span>
                  <span className="text-sm">
                    <span style={{ color: "var(--success)", fontWeight: 600 }}>{money(itemPaid)}</span>
                    <span className="text-muted"> / {money(item.amount)}</span>
                    {itemPending > 0 && (
                      <span style={{ color: "var(--warning)", marginLeft: 4, fontSize: 11 }}>
                        ({money(itemPending)} due)
                      </span>
                    )}
                    {itemAdvance > 0 && (
                      <span style={{ color: "var(--primary)", marginLeft: 4, fontSize: 11 }}>
                        (+{money(itemAdvance)} advance)
                      </span>
                    )}
                  </span>
                </div>
              );
            })}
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
        <div className="flex-between mb-8">
          <div className="font-bold text-sm">Concessions / Discounts</div>
          <button
            className="btn btn-outline btn-xs"
            onClick={() => openSheet({ type: "concession", prefill: { studentId: student.id, studentName: student.name } })}
          >
            + Add
          </button>
        </div>
        {concessions.length === 0 ? (
          <div className="text-muted text-sm" style={{ padding: "4px 0", marginBottom: 12 }}>
            No concessions applied.
          </div>
        ) : (
          <div style={{ marginBottom: 12 }}>
            {concessions.map((c) => (
              <div key={c.id} className="card" style={{ marginBottom: 8 }}>
                <div className="flex-between mb-8">
                  <div>
                    <div className="font-bold text-sm">{c.label}</div>
                    {c.note && <div className="text-xs text-muted">{c.note}</div>}
                  </div>
                  <span className="badge badge-green">− {money(c.amount)}</span>
                </div>
                <div className="flex gap-8">
                  <button
                    className="btn btn-outline btn-xs"
                    style={{ flex: 1 }}
                    onClick={() => openSheet({ type: "concession", item: c, prefill: { studentId: student.id, studentName: student.name } })}
                  >
                    Edit
                  </button>
                  <button
                    className="btn btn-danger btn-xs"
                    style={{ flex: 1 }}
                    onClick={() => deleteConcessionRecord(c.id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Payment history */}
        <div className="font-bold text-sm mb-8">Payment History</div>
        {fees.length === 0 ? (
          <div className="text-muted text-sm" style={{ padding: "8px 0", marginBottom: 12 }}>
            No payments recorded yet.
          </div>
        ) : (
          fees.map((fee) => (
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
                <span className={`badge ${Number(fee.paidAmount) < Number(fee.totalAmount) ? "badge-orange" : "badge-green"}`}>
                  {money(fee.paidAmount)}
                </span>
              </div>
              <div className="flex-between">
                <span className="text-xs text-muted">
                  of {money(fee.totalAmount)}
                </span>
                <div className="flex gap-8">
                  <button
                    className="btn btn-outline btn-xs"
                    onClick={() => printReceipt(fee)}
                  >
                    Receipt
                  </button>
                  <a
                    className="btn btn-outline btn-xs"
                    style={{ display: "inline-flex", alignItems: "center", gap: 4, color: "#25D366", borderColor: "#25D366" }}
                    href={`https://wa.me/?text=${encodeURIComponent(`Fee Receipt — ${student.name}\nFee: ${fee.label || fee.feeType}\nPaid: ${money(fee.paidAmount)}\nDate: ${DB.fmtDate(fee.date)}\nReceipt #: ${fee.receiptNo || "—"}`)}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Share
                  </a>
                  <button
                    className="btn btn-danger btn-xs"
                    onClick={() => deleteRecord(fee.id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))
        )}

        <button className="btn btn-primary mt-12" onClick={onCollect}>
          + Collect Fee
        </button>
      </div>
    </div>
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

  // Overall stats across all classes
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
    if (!hasStructure)
      return toast("Set up a fee structure for this class first");
    openSheet({ type: "feeCollect", prefill: { classId, studentId: preStudentId || "" } });
  }

  const openCollectNew = useCallback(() => openCollect(), [classId, hasClasses, hasStudents, hasStructure]); // eslint-disable-line react-hooks/exhaustive-deps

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
          <button
            className="btn btn-primary btn-sm"
            onClick={openCollectNew}
          >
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
      {hasClasses && hasStudents && !hasStructure && classId && (
        <PrereqBanner
          message="No fee structure set for this class. Set it up before collecting fees."
          action="Set Up Structure"
          onAction={openStructure}
        />
      )}

      {/* Summary stats */}
      <div className="stat-grid">
        <StatCard label="Collected" value={money(paid)} cls="green" />
        <StatCard label="Pending" value={money(pending)} cls="orange" />
      </div>

      {/* Class chips */}
      {hasClasses && (
        <div className="chip-row">
          {classes.map((cls) => (
            <button
              key={cls.id}
              className={`chip${classId === cls.id ? " active" : ""}`}
              onClick={() => setSelectedClassId(cls.id)}
            >
              {cls.displayName}
            </button>
          ))}
        </div>
      )}

      {/* Swipe between classes */}
      {classes.length > 1 && classId && (
        <div className="swipe-hint" style={{ justifyContent: "space-between", marginBottom: 4 }}>
          {classIdx > 0 && <span>‹ {classes[classIdx - 1].displayName}</span>}
          <span style={{ flex: 1 }} />
          {classIdx < classes.length - 1 && <span>{classes[classIdx + 1].displayName} ›</span>}
        </div>
      )}

      {/* Student list for selected class */}
      {hasClasses && hasStudents && classId && (
        <div {...swipeHandlers} style={swipeContainerStyle}>
          <div key={swipeContentKey} style={swipeContentStyle}>
          {students.length === 0 ? (
            <Empty
              title="No students in this class"
              sub="Add students to see fee status"
              icon="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"
            />
          ) : (
            students.map((student) => (
              <StudentFeeRow
                key={student.id}
                student={student}
                classId={classId}
                onSelect={setSelectedStudent}
              />
            ))
          )}
          </div>
        </div>
      )}

      {!hasClasses && !hasStudents && (
        <Empty
          title="No fee records"
          sub="Add classes and students to get started"
          icon="M12 1v22M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"
        />
      )}

      {/* Student fee detail overlay */}
      {selectedStudent && (
        <StudentFeeDetail
          key={selectedStudent.id + tick}
          student={selectedStudent}
          classId={classId}
          school={school}
          onClose={() => setSelectedStudent(null)}
          onCollect={() => {
            setSelectedStudent(null);
            openCollect(selectedStudent.id);
          }}
          askConfirm={askConfirm}
          refresh={refresh}
          toast={toast}
          openSheet={openSheet}
        />
      )}
    </>
  );
}
