import React, { useRef, useState } from "react";
import { DB } from "../db.js";
import { money, optionList } from "../utils.js";
import { haptic } from "../utils/haptics.js";
import {
  RUPEE,
  FEE_TYPES,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_MODES,
  CLASS_NAME_SUGGESTIONS,
  SECTION_SUGGESTIONS,
  SUBJECT_SUGGESTIONS,
  EXAM_NAME_SUGGESTIONS,
  FEE_LABEL_SUGGESTIONS,
  DESIGNATION_SUGGESTIONS,
  QUALIFICATION_SUGGESTIONS,
  MEDIUM_SUGGESTIONS,
  VENDOR_SUGGESTIONS,
  EXPENSE_TITLE_SUGGESTIONS,
  INCOME_TITLE_SUGGESTIONS,
} from "../constants.js";
import { CloseIcon } from "./Icons.jsx";
import {
  Input,
  SuggestInput,
  Field,
  Select,
  TwoSelects,
  StatCard,
  Empty,
  DetailCell,
  PrereqBanner,
} from "./UI.jsx";

/* ── CLASS FORM ── */
function ClassForm({ sheet, close, refresh, toast, askConfirm }) {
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
      ? DB.updateClass(sheet.item.id, {
          name: name.trim(),
          section: section.trim(),
          displayName,
        })
      : DB.addClass({
          name: name.trim(),
          section: section.trim(),
          displayName,
        });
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
        <button
          className="btn btn-danger"
          style={{ marginTop: 8 }}
          onClick={remove}
        >
          Delete Class
        </button>
      )}
    </>
  );
}

/* ── STUDENT PHOTO UPLOAD — camera + gallery, auto-compress ── */
// Unique ID counter so multiple instances on the same page never share DOM ids
let _photoUploadCount = 0;

// Compress a dataURL (any format) to max 300×300 JPEG and return new dataURL
function compressDataUrl(dataUrl, callback) {
  const img = new Image();
  img.onload = () => {
    const MAX = 300;
    const scale = Math.min(1, MAX / Math.max(img.width, img.height));
    const w = Math.round(img.width  * scale);
    const h = Math.round(img.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width  = w;
    canvas.height = h;
    canvas.getContext("2d").drawImage(img, 0, 0, w, h);
    callback(canvas.toDataURL("image/jpeg", 0.75));
  };
  img.onerror = () => {};
  img.src = dataUrl;
}

function StudentPhotoUpload({ photo, onChange, showCamera = false }) {
  const idRef = useRef(null);
  if (idRef.current === null) idRef.current = ++_photoUploadCount;

  const processingRef = useRef(false);

  function handleFile(e) {
    const file = e.target.files?.[0];
    if (!file || processingRef.current) return;
    processingRef.current = true;
    e.target.value = "";

    const reader = new FileReader();
    reader.onload = (ev) => {
      compressDataUrl(ev.target.result, (dataUrl) => {
        processingRef.current = false;
        onChange(dataUrl);
        haptic("light");
      });
    };
    reader.onerror = () => { processingRef.current = false; };
    reader.readAsDataURL(file);
  }

  const overlayInputStyle = {
    position: "absolute",
    inset: 0,
    width: "100%",
    height: "100%",
    opacity: 0,
    cursor: "pointer",
    fontSize: 0,
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginBottom: 18 }}>
      {/* Preview circle — tap to open gallery */}
      <div
        style={{
          position: "relative",
          width: 90, height: 90, borderRadius: "50%",
          border: "2px dashed var(--border)", background: "var(--bg)",
          overflow: "hidden", marginBottom: 10, cursor: "pointer",
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
        {photo
          ? <img src={photo} alt="photo" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          : <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--text-3)" strokeWidth="1.5" strokeLinecap="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 7a4 4 0 100 8 4 4 0 000-8z"/></svg>
        }
        <input type="file" accept="image/*"
          style={{ ...overlayInputStyle, borderRadius: "50%" }}
          onChange={handleFile} />
      </div>

      {/* Buttons */}
      <div style={{ display: "flex", gap: 8 }}>
        <button type="button" className="btn btn-outline btn-sm"
          style={{ position: "relative", display: "flex", alignItems: "center", gap: 5, overflow: "hidden" }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>
          Gallery
          <input type="file" accept="image/*"
            style={overlayInputStyle}
            onChange={handleFile} />
        </button>
        {showCamera && (
          <button type="button" className="btn btn-outline btn-sm"
            style={{ position: "relative", display: "flex", alignItems: "center", gap: 5, overflow: "hidden" }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/></svg>
            Camera
            <input type="file" accept="image/*" capture="environment"
              style={overlayInputStyle}
              onChange={handleFile} />
          </button>
        )}
      </div>
      {photo && (
        <div className="text-xs text-muted" style={{ marginTop: 6 }}>
          Tap photo or buttons above to replace
        </div>
      )}
    </div>
  );
}

/* ── STUDENT FORM ── */
function StudentForm({ sheet, close, refresh, toast, askConfirm }) {
  const s = sheet.item || {};
  // Support prefill.classId when opened from inside a class detail view
  const prefillClassId = sheet.prefill?.classId || "";
  const [form, setForm] = useState({
    name: s.name || "",
    classId: s.classId || prefillClassId,
    rollNo: s.rollNo || "",
    pen: s.pen || "",
    gender: s.gender || "",
    bloodGroup: s.bloodGroup || "",
    dob: s.dob || "",
    admissionDate: s.admissionDate || DB.today(),
    aadhaar: s.aadhaar || "",
    fatherName: s.fatherName || "",
    fatherMobile: s.fatherMobile || "",
    motherName: s.motherName || "",
    motherMobile: s.motherMobile || "",
    guardianName: s.guardianName || "",
    guardianMobile: s.guardianMobile || "",
    socialCategory: s.socialCategory || "",
    minority: s.minority || "",
    disability: s.disability || "",
    bpl: s.bpl || "No",
    scholarship: s.scholarship || "No",
    medium: s.medium || "",
    address: s.address || "",
    photo: s.photo || "",
  });
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  function onPhoto(dataUrl) {
    set("photo", dataUrl);
    // If editing an existing student, persist the photo immediately
    // so closing the sheet without saving doesn't lose it
    if (sheet.item?.id) {
      DB.updateStudent(sheet.item.id, { photo: dataUrl });
      refresh();
    }
  }

  function save() {
    if (form.name.trim().length < 3) return toast("Enter student full name");
    if (!form.classId) return toast("Select a class");
    const hasFather = form.fatherName.trim().length >= 2;
    const hasMother = form.motherName.trim().length >= 2;
    const hasGuardian = form.guardianName.trim().length >= 2;
    if (!hasFather && !hasMother && !hasGuardian)
      return toast("Enter at least one: father, mother or guardian name");
    const primaryMobile =
      (hasFather && form.fatherMobile) ||
      (hasMother && form.motherMobile) ||
      form.guardianMobile || "";
    if (primaryMobile && !/^\d{10}$/.test(primaryMobile.trim()))
      return toast("Mobile numbers must be 10 digits");
    const data = {
      ...form,
      name: form.name.trim(),
      fatherName: form.fatherName.trim(),
      motherName: form.motherName.trim(),
      guardianName: form.guardianName.trim(),
    };
    sheet.item ? DB.updateStudent(sheet.item.id, data) : DB.addStudent(data);
    toast(sheet.item ? "Student updated" : "Student added");
    haptic("light");
    refresh();
    close();
  }

  return (
    <>
      <StudentPhotoUpload photo={form.photo} onChange={onPhoto} showCamera={!!sheet.item} />
      <Input
        label="Full Name *"
        value={form.name}
        onChange={(v) => set("name", v)}
      />
      <Field label="Class *">
        <Select
          value={form.classId}
          onChange={(v) => set("classId", v)}
          options={optionList(DB.getClasses(), "-- Select Class --")}
        />
      </Field>
      <Input
        label="Roll Number"
        value={form.rollNo}
        onChange={(v) => set("rollNo", v)}
      />
      <Input
        label="PEN / Student ID"
        value={form.pen}
        onChange={(v) => set("pen", v)}
      />
      <TwoSelects
        aLabel="Gender"
        aValue={form.gender}
        aSet={(v) => set("gender", v)}
        aOptions={["", "Male", "Female", "Other"]}
        bLabel="Blood Group"
        bValue={form.bloodGroup}
        bSet={(v) => set("bloodGroup", v)}
        bOptions={["", "A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"]}
      />
      <Input
        label="Date of Birth"
        type="date"
        value={form.dob}
        onChange={(v) => set("dob", v)}
      />
      <Input
        label="Admission Date"
        type="date"
        value={form.admissionDate}
        onChange={(v) => set("admissionDate", v)}
      />
      <Input
        label="Aadhaar Number"
        value={form.aadhaar}
        onChange={(v) => set("aadhaar", v)}
      />
      <Input
        label="Father Name *"
        value={form.fatherName}
        onChange={(v) => set("fatherName", v)}
      />
      <Input
        label="Father Mobile"
        type="tel"
        value={form.fatherMobile}
        onChange={(v) => set("fatherMobile", v)}
        maxLength={10}
      />
      <Input
        label="Mother Name *"
        value={form.motherName}
        onChange={(v) => set("motherName", v)}
      />
      <Input
        label="Mother Mobile"
        type="tel"
        value={form.motherMobile}
        onChange={(v) => set("motherMobile", v)}
        maxLength={10}
      />
      <Input
        label="Guardian Name"
        value={form.guardianName}
        onChange={(v) => set("guardianName", v)}
      />
      <Input
        label="Guardian Mobile"
        type="tel"
        value={form.guardianMobile}
        onChange={(v) => set("guardianMobile", v)}
        maxLength={10}
      />
      <Field label="Social Category">
        <Select
          value={form.socialCategory}
          onChange={(v) => set("socialCategory", v)}
          options={["", "General", "SC", "ST", "OBC"].map((v) => ({
            value: v,
            label: v || "-- Select --",
          }))}
        />
      </Field>
      <Field label="Minority">
        <Select
          value={form.minority}
          onChange={(v) => set("minority", v)}
          options={[
            "",
            "Muslim",
            "Christian",
            "Sikh",
            "Buddhist",
            "Parsi",
            "Jain",
          ].map((v) => ({ value: v, label: v || "Not Applicable" }))}
        />
      </Field>
      <Field label="Disability">
        <Select
          value={form.disability}
          onChange={(v) => set("disability", v)}
          options={[
            "",
            "Visual Impairment",
            "Hearing Impairment",
            "Locomotor Disability",
            "Intellectual Disability",
            "Multiple Disabilities",
          ].map((v) => ({ value: v, label: v || "None" }))}
        />
      </Field>
      <TwoSelects
        aLabel="BPL"
        aValue={form.bpl}
        aSet={(v) => set("bpl", v)}
        aOptions={["No", "Yes"]}
        bLabel="Scholarship"
        bValue={form.scholarship}
        bSet={(v) => set("scholarship", v)}
        bOptions={["No", "Yes"]}
      />
      <SuggestInput
        label="Mother Tounge"
        value={form.medium}
        onChange={(v) => set("medium", v)}
        suggestions={MEDIUM_SUGGESTIONS}
        placeholder="e.g. English"
      />
      <Field label="Address">
        <textarea
          className="form-control"
          value={form.address}
          onChange={(e) => set("address", e.target.value)}
        />
      </Field>
      <button className="btn btn-primary" onClick={save}>
        Save Student
      </button>
      {sheet.item && (
        <button
          className="btn btn-danger"
          style={{ marginTop: 8 }}
          onClick={() =>
            askConfirm(
              "Delete Student",
              `Delete ${sheet.item.name}? All their fees and marks will also be removed.`,
              () => {
                DB.deleteStudent(sheet.item.id);
                toast("Student deleted");
                haptic("medium");
                refresh();
                close();
              },
            )
          }
        >
          Delete Student
        </button>
      )}
    </>
  );
}

/* ── STAFF FORM ── */
function StaffForm({ sheet, close, refresh, toast, askConfirm }) {
  const item = sheet.item || {};
  const [form, setForm] = useState({
    name: item.name || "",
    staffType: item.staffType || "Teaching",
    designation: item.designation || "",
    salary: item.salary || "",
    mobile: item.mobile || "",
    email: item.email || "",
    qualification: item.qualification || "",
    joinDate: item.joinDate || DB.today(),
    aadhaar: item.aadhaar || "",
    bankAccount: item.bankAccount || "",
    address: item.address || "",
    photo: item.photo || "",
  });
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  function onPhoto(dataUrl) {
    set("photo", dataUrl);
    // If editing an existing staff member, persist the photo immediately
    if (sheet.item?.id) {
      DB.updateStaff(sheet.item.id, { photo: dataUrl });
      refresh();
    }
  }

  function save() {
    if (form.name.trim().length < 3) return toast("Enter staff full name");
    if (!form.designation.trim()) return toast("Enter designation");
    if (form.mobile && !/^\d{10}$/.test(form.mobile.trim()))
      return toast("Mobile must be 10 digits");
    const data = { ...form, salary: Number(form.salary || 0) };
    sheet.item ? DB.updateStaff(sheet.item.id, data) : DB.addStaff(data);
    toast(sheet.item ? "Staff updated" : "Staff added");
    haptic("light");
    refresh();
    close();
  }

  return (
    <>
      <StudentPhotoUpload photo={form.photo} onChange={onPhoto} showCamera={!!sheet.item} />
      <Input
        label="Full Name *"
        value={form.name}
        onChange={(v) => set("name", v)}
      />
      <Field label="Staff Type">
        <Select
          value={form.staffType}
          onChange={(v) => set("staffType", v)}
          options={["Teaching", "Non-Teaching"].map((v) => ({
            value: v,
            label: v,
          }))}
        />
      </Field>
      <SuggestInput
        label="Designation *"
        value={form.designation}
        onChange={(v) => set("designation", v)}
        suggestions={DESIGNATION_SUGGESTIONS}
        placeholder="e.g. Teacher"
      />
      <Input
        label={`Monthly Salary (${RUPEE})`}
        type="number"
        value={form.salary}
        onChange={(v) => set("salary", v)}
      />
      <Input
        label="Mobile"
        type="tel"
        value={form.mobile}
        onChange={(v) => set("mobile", v)}
        maxLength={10}
      />
      <Input
        label="Email"
        type="email"
        value={form.email}
        onChange={(v) => set("email", v)}
      />
      <SuggestInput
        label="Qualification"
        value={form.qualification}
        onChange={(v) => set("qualification", v)}
        suggestions={QUALIFICATION_SUGGESTIONS}
        placeholder="e.g. B.Ed"
      />
      <Input
        label="Joining Date"
        type="date"
        value={form.joinDate}
        onChange={(v) => set("joinDate", v)}
      />
      <Input
        label="Aadhaar Number"
        value={form.aadhaar}
        onChange={(v) => set("aadhaar", v)}
      />
      <Input
        label="Bank Account"
        value={form.bankAccount}
        onChange={(v) => set("bankAccount", v)}
      />
      <Field label="Address">
        <textarea
          className="form-control"
          value={form.address}
          onChange={(e) => set("address", e.target.value)}
        />
      </Field>
      <button className="btn btn-primary" onClick={save}>
        Save Staff
      </button>
      {sheet.item && (
        <button
          className="btn btn-danger"
          style={{ marginTop: 8 }}
          onClick={() =>
            askConfirm("Delete Staff", `Delete ${sheet.item.name}?`, () => {
              DB.deleteStaff(sheet.item.id);
              toast("Staff deleted");
              haptic("medium");
              refresh();
              close();
            })
          }
        >
          Delete Staff
        </button>
      )}
    </>
  );
}

/* ── FEE STRUCTURE FORM ── */
function FeeStructureForm({ refresh, toast }) {
  const [classId, setClassId] = useState("");
  const [feeType, setFeeType] = useState(FEE_TYPES[0]);
  const [label, setLabel] = useState("");
  const [amount, setAmount] = useState("");
  // editingId: id of the item currently being edited inline, null = add mode
  const [editingId, setEditingId] = useState(null);
  const [editFeeType, setEditFeeType] = useState("");
  const [editLabel, setEditLabel] = useState("");
  const [editAmount, setEditAmount] = useState("");
  // Copy structure state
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

  function cancelEdit() {
    setEditingId(null);
  }

  function saveEdit() {
    if (!Number(editAmount) || Number(editAmount) <= 0)
      return toast("Enter a valid amount");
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
    if (!Number(amount) || Number(amount) <= 0)
      return toast("Enter a valid amount");
    DB.addFeeStructure({
      classId,
      label: label.trim() || feeType,
      feeType,
      amount: Number(amount),
    });
    setLabel("");
    setAmount("");
    refresh();
    toast("Fee item added");
    haptic("light");
  }

  function copyStructure() {
    if (!copyTargetId) return toast("Select a target class");
    if (!list.length) return toast("Nothing to copy — this class has no fee structure");
    // copy each item to target class
    list.forEach((item) => {
      DB.addFeeStructure({
        classId: copyTargetId,
        label: item.label,
        feeType: item.feeType,
        amount: item.amount,
      });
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
        <Select
          value={classId}
          onChange={(v) => { setClassId(v); setEditingId(null); setShowCopy(false); }}
          options={optionList(DB.getClasses(), "-- Select Class --")}
        />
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
              /* ── Inline edit row ── */
              <div key={item.id} className="card card-flat" style={{ marginBottom: 8 }}>
                <div className="font-bold text-sm mb-8" style={{ color: "var(--primary)" }}>
                  Editing: {item.label}
                </div>
                <Field label="Fee Type">
                  <Select
                    value={editFeeType}
                    onChange={setEditFeeType}
                    options={FEE_TYPES.map((v) => ({ value: v, label: v }))}
                  />
                </Field>
                <SuggestInput
                  label="Custom Label (optional)"
                  value={editLabel}
                  onChange={setEditLabel}
                  suggestions={FEE_LABEL_SUGGESTIONS}
                  placeholder="Leave blank to use type"
                />
                <Input
                  label={`Amount (${RUPEE})`}
                  type="number"
                  value={editAmount}
                  onChange={setEditAmount}
                />
                <div className="flex gap-8" style={{ marginTop: 8 }}>
                  <button className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={saveEdit}>
                    Save
                  </button>
                  <button className="btn btn-ghost btn-sm" style={{ flex: 1 }} onClick={cancelEdit}>
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              /* ── Normal display row ── */
              <div
                key={item.id}
                className="card"
                style={{ marginBottom: 8, padding: "10px 12px" }}
              >
                <div className="flex-between">
                  <div>
                    <span className="font-bold text-sm">{item.label}</span>
                    <span className="text-muted text-xs" style={{ marginLeft: 6 }}>
                      {item.feeType}
                    </span>
                  </div>
                  <span className="font-bold" style={{ color: "var(--primary)" }}>
                    {money(item.amount)}
                  </span>
                </div>
                <div className="flex gap-8" style={{ marginTop: 8 }}>
                  <button
                    className="btn btn-outline btn-xs"
                    style={{ flex: 1 }}
                    onClick={() => startEdit(item)}
                  >
                    Edit
                  </button>
                  <button
                    className="btn btn-danger btn-xs"
                    style={{ flex: 1 }}
                    onClick={() => {
                      DB.deleteFeeStructure(item.id);
                      refresh();
                      toast("Fee item deleted");
                      haptic("medium");
                    }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            )
          )}

          {/* Copy structure to another class */}
          {otherClasses.length > 0 && (
            showCopy ? (
              <div className="card card-flat" style={{ marginBottom: 8 }}>
                <div className="font-bold text-sm mb-8" style={{ color: "var(--primary)" }}>
                  Copy Structure To
                </div>
                <Field label="Target Class">
                  <Select
                    value={copyTargetId}
                    onChange={setCopyTargetId}
                    options={optionList(otherClasses, "-- Select Class --")}
                  />
                </Field>
                <div className="text-xs text-muted mb-8">
                  This will append {list.length} fee item{list.length !== 1 ? "s" : ""} to the target class structure.
                </div>
                <div className="flex gap-8">
                  <button className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={copyStructure}>
                    Copy
                  </button>
                  <button className="btn btn-ghost btn-sm" style={{ flex: 1 }} onClick={() => { setShowCopy(false); setCopyTargetId(""); }}>
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                className="btn btn-outline btn-sm"
                style={{ marginBottom: 12 }}
                onClick={() => setShowCopy(true)}
              >
                Copy Structure to Another Class
              </button>
            )
          )}
        </>
      )}

      {/* Add new item */}
      <div className="card card-flat" style={{ marginTop: 4 }}>
        <div className="font-bold text-sm mb-8">Add Fee Item</div>
        <Field label="Fee Type">
          <Select
            value={feeType}
            onChange={setFeeType}
            options={FEE_TYPES.map((v) => ({ value: v, label: v }))}
          />
        </Field>
        <SuggestInput
          label="Custom Label (optional)"
          value={label}
          onChange={setLabel}
          suggestions={FEE_LABEL_SUGGESTIONS}
          placeholder="Leave blank to use type"
        />
        <Input
          label={`Amount (${RUPEE})`}
          type="number"
          value={amount}
          onChange={setAmount}
        />
        <button className="btn btn-primary mt-12" onClick={add}>
          Add to Structure
        </button>
      </div>
    </>
  );
}

/* ── FEE COLLECT FORM ── */
function FeeCollectForm({ sheet, close, refresh, toast }) {
  const prefill = sheet?.prefill || {};
  const [classId, setClassId] = useState(prefill.classId || "");
  const [studentId, setStudentId] = useState(prefill.studentId || "");
  const [date, setDate] = useState(DB.today());
  // Auto-generate next receipt number (e.g. REC-0042), user can override
  const [receiptNo, setReceiptNo] = useState(
    () => `REC-${String(DB.getFees().length + 1).padStart(4, "0")}`
  );
  const [paymentMode, setPaymentMode] = useState("Cash");
  const [amounts, setAmounts] = useState({});
  const students = classId ? DB.getStudentsByClass(classId) : [];
  const structure = classId ? DB.getFeeStructureByClass(classId) : [];
  const hasStructure = structure.length > 0;

  function save() {
    if (!classId || !studentId || !date)
      return toast("Select class, student and date");
    if (!hasStructure)
      return toast("No fee structure for this class. Set it up first.");
    let saved = 0;
    for (const item of structure) {
      const amt = Number(amounts[item.id] || 0);
      if (amt > 0) {
        // amt can exceed remaining (advance payment) — no cap, just record it
        DB.addFee({
          studentId,
          structureId: item.id,
          label: item.label,
          feeType: item.feeType,
          totalAmount: item.amount,
          paidAmount: amt,
          date,
          receiptNo,
          paymentMode,
        });
        saved++;
      }
    }
    if (!saved) return toast("Enter at least one amount");
    toast(saved + " fee record(s) saved");
    haptic("light");
    refresh();
    close();
  }

  return (
    <>
      <Field label="Class *">
        <Select
          value={classId}
          onChange={(v) => {
            setClassId(v);
            setStudentId("");
            setAmounts({});
          }}
          options={optionList(DB.getClasses(), "-- Select Class --")}
        />
      </Field>

      {/* Block if class chosen but no fee structure */}
      {classId && !hasStructure && (
        <div className="prereq-banner" style={{ marginBottom: 12 }}>
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#E65100"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ flexShrink: 0 }}
          >
            <circle cx="12" cy="12" r="10" />
            <path d="M12 8v4M12 16h.01" />
          </svg>
          <div style={{ flex: 1 }}>
            <div className="prereq-text">
              No fee structure for this class.
            </div>
            <div className="prereq-text" style={{ marginTop: 4, fontSize: 12 }}>
              Set up a fee structure first before collecting fees.
            </div>
          </div>
        </div>
      )}

      {/* Only show student + fee items if structure exists */}
      {classId && hasStructure && (
        <>
          <Field label="Student *">
            <Select
              value={studentId}
              onChange={setStudentId}
              options={optionList(students, "-- Select Student --").map((o) => {
                if (!o.value) return o;
                const s = students.find((x) => x.id === o.value);
                return {
                  ...o,
                  label: s ? s.name + (s.rollNo ? ` (Roll ${s.rollNo})` : "") : o.label,
                };
              })}
            />
          </Field>

          {studentId &&
            structure.map((item) => {
              // Show already paid amount for context
              const alreadyPaid = DB.getFeesByStudent(studentId)
                .filter((f) => f.structureId === item.id)
                .reduce((s, f) => s + Number(f.paidAmount || 0), 0);
              const remaining = Math.max(0, Number(item.amount) - alreadyPaid);
              return (
                <div key={item.id} className="card card-flat">
                  <div className="flex-between mb-8">
                    <div className="font-bold text-sm">{item.label}</div>
                    <div className="text-muted text-sm">
                      {alreadyPaid > 0 ? (
                        <>
                          <span style={{ color: "var(--success)" }}>{money(alreadyPaid)} paid</span>
                          {" · "}
                          <span style={{ color: remaining > 0 ? "var(--warning)" : "var(--success)" }}>
                            {remaining > 0 ? `${money(remaining)} left` : "Cleared"}
                          </span>
                        </>
                      ) : (
                        <>Total: {money(item.amount)}</>
                      )}
                    </div>
                  </div>
                  <Input
                    label={
                      remaining > 0
                        ? `Amount Paying (${RUPEE})`
                        : `Advance / Extra Amount (${RUPEE})`
                    }
                    type="number"
                    value={amounts[item.id] || ""}
                    onChange={(v) => setAmounts({ ...amounts, [item.id]: v })}
                    placeholder={remaining > 0 ? `Remaining: ${money(remaining)}` : "Optional advance"}
                  />
                  {/* Live feedback if entered amount exceeds remaining */}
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
            <Select
              value={paymentMode}
              onChange={setPaymentMode}
              options={PAYMENT_MODES.map((v) => ({ value: v, label: v }))}
            />
          </Field>
          <Input
            label="Receipt No. (optional)"
            value={receiptNo}
            onChange={setReceiptNo}
          />
          <button className="btn btn-primary" onClick={save}>
            Save Fee Collection
          </button>
        </>
      )}
    </>
  );
}

/* ── CONCESSION FORM ── */
function ConcessionForm({ sheet, close, refresh, toast }) {
  const existing = sheet.item || null;
  const studentId = sheet.prefill?.studentId || existing?.studentId || "";
  const studentName = sheet.prefill?.studentName || "";

  const [label, setLabel] = useState(existing?.label || "");
  const [amount, setAmount] = useState(existing ? String(existing.amount) : "");
  const [note, setNote] = useState(existing?.note || "");

  function save() {
    if (!label.trim()) return toast("Enter a label for this concession");
    if (!Number(amount) || Number(amount) <= 0)
      return toast("Enter a valid discount amount");
    const data = {
      studentId,
      label: label.trim(),
      amount: Number(amount),
      note: note.trim(),
    };
    if (existing) {
      DB.updateConcession(existing.id, data);
      toast("Concession updated");
      haptic("light");
    } else {
      DB.addConcession(data);
      toast("Concession added");
      haptic("light");
    }
    refresh();
    close();
  }

  return (
    <>
      {studentName && (
        <div
          className="card card-flat"
          style={{ marginBottom: 12, padding: "10px 12px" }}
        >
          <div className="text-sm text-muted">Student</div>
          <div className="font-bold">{studentName}</div>
        </div>
      )}
      <SuggestInput
        label="Concession Label *"
        value={label}
        onChange={setLabel}
        suggestions={CONCESSION_LABELS}
        placeholder="e.g. Sibling Discount"
      />
      <Input
        label={`Discount Amount (${RUPEE}) *`}
        type="number"
        value={amount}
        onChange={setAmount}
        placeholder="e.g. 500"
      />
      <Field label="Note (optional)">
        <textarea
          className="form-control"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Reason or reference"
          rows={2}
        />
      </Field>
      <button className="btn btn-primary" onClick={save}>
        {existing ? "Update Concession" : "Add Concession"}
      </button>
    </>
  );
}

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

/* ── EXPENSE FORM ── */
function ExpenseForm({ sheet, close, refresh, toast }) {
  const item = sheet.item || {};
  // Only allow "expense" or "income" — no budget
  const initialType = item.type === "budget"
    ? "expense"
    : item.type || sheet.entryType || "expense";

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

  // When type switches, reset category to a sensible default
  function switchType(v) {
    setForm((f) => ({
      ...f,
      type: v,
      category: v === "income" ? "Tuition Fee" : "Miscellaneous",
    }));
  }

  const categories = isIncome ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const titleSuggestions = isIncome ? INCOME_TITLE_SUGGESTIONS : EXPENSE_TITLE_SUGGESTIONS;

  function save() {
    if (!form.title.trim()) return toast("Enter title");
    if (!Number(form.amount) || Number(form.amount) <= 0)
      return toast("Enter valid amount");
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
        <Select
          value={form.type}
          onChange={switchType}
          options={[
            { value: "expense", label: "Expense" },
            { value: "income",  label: "Income"  },
          ]}
        />
      </Field>
      <SuggestInput
        label="Title *"
        value={form.title}
        onChange={(v) => set("title", v)}
        suggestions={titleSuggestions}
        placeholder={isIncome ? "e.g. Tuition Fee Collection" : "e.g. Teacher Salary"}
      />
      <Field label="Category">
        <Select
          value={form.category}
          onChange={(v) => set("category", v)}
          options={categories.map((v) => ({ value: v, label: v }))}
        />
      </Field>
      <Input
        label={`Amount (${RUPEE})`}
        type="number"
        value={form.amount}
        onChange={(v) => set("amount", v)}
      />
      <Input
        label="Date"
        type="date"
        value={form.date}
        onChange={(v) => set("date", v)}
      />
      <Field label="Payment Mode">
        <Select
          value={form.paymentMode}
          onChange={(v) => set("paymentMode", v)}
          options={PAYMENT_MODES.map((v) => ({ value: v, label: v }))}
        />
      </Field>
      <SuggestInput
        label={isIncome ? "Source / Party" : "Vendor / Party"}
        value={form.vendor}
        onChange={(v) => set("vendor", v)}
        suggestions={isIncome ? [] : VENDOR_SUGGESTIONS}
        placeholder={isIncome ? "e.g. Parent name or batch" : "e.g. Book Store"}
      />
      <Input
        label="Receipt No."
        value={form.receiptNo}
        onChange={(v) => set("receiptNo", v)}
      />
      <Field label="Note">
        <textarea
          className="form-control"
          value={form.note}
          onChange={(e) => set("note", e.target.value)}
        />
      </Field>
      <button className="btn btn-primary" onClick={save}>
        Save Entry
      </button>
    </>
  );
}

/* ── EXAM CREATE FORM ── */

/* inline subject input with suggestions */
function SubjectInput({ value, onChange, onAdd, suggestions }) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef(null);

  const filtered = React.useMemo(() => {
    if (!value.trim()) return suggestions.slice(0, 8);
    const q = value.toLowerCase();
    return suggestions
      .filter((s) => s.toLowerCase().includes(q) && s.toLowerCase() !== q)
      .slice(0, 8);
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
          onKeyDown={(e) => {
            if (e.key === "Enter") { onAdd(); setOpen(false); }
          }}
          style={{ flex: 1 }}
        />
        <button
          className="btn btn-outline btn-sm"
          style={{ flexShrink: 0 }}
          onClick={() => { onAdd(); setOpen(false); }}
        >
          Add
        </button>
      </div>
      {open && filtered.length > 0 && (
        <div className="suggest-dropdown">
          {filtered.map((s) => (
            <button
              key={s}
              type="button"
              className="suggest-option"
              onPointerDown={(e) => {
                e.preventDefault();
                onChange(s);
                setOpen(false);
                // small delay so onChange settles, then add
                setTimeout(onAdd, 0);
              }}
            >
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function ExamCreateForm({ close, refresh, toast }) {
  const [form, setForm] = useState({
    classId: "",
    name: "",
    type: "Unit Test",
    maxMark: 100,
    passMark: 35,
  });
  const [subject, setSubject] = useState("");
  const [subjects, setSubjects] = useState([]);

  function addSubject() {
    const n = subject.trim();
    if (!n || subjects.some((s) => s.toLowerCase() === n.toLowerCase())) return;
    setSubjects([...subjects, n]);
    setSubject("");
  }

  function save() {
    if (!form.classId || !form.name.trim())
      return toast("Fill class and exam name");
    if (!subjects.length) return toast("Add at least one subject");
    if (Number(form.passMark) >= Number(form.maxMark))
      return toast("Pass mark must be less than max mark");
    DB.addExam({
      ...form,
      name: form.name.trim(),
      maxMark: Number(form.maxMark),
      passMark: Number(form.passMark),
      subjects,
    });
    toast("Exam created");
    haptic("light");
    refresh();
    close();
  }

  return (
    <>
      <Field label="Class *">
        <Select
          value={form.classId}
          onChange={(v) => setForm({ ...form, classId: v })}
          options={optionList(DB.getClasses(), "-- Select Class --")}
        />
      </Field>
      <SuggestInput
        label="Exam Name *"
        value={form.name}
        onChange={(v) => setForm({ ...form, name: v })}
        suggestions={EXAM_NAME_SUGGESTIONS}
        placeholder="e.g. Unit Test 1"
      />
      <Field label="Exam Type">
        <Select
          value={form.type}
          onChange={(v) => setForm({ ...form, type: v })}
          options={["Unit Test", "Half Yearly", "Annual"].map((v) => ({
            value: v,
            label: v,
          }))}
        />
      </Field>
      <Input
        label="Max Marks per Subject"
        type="number"
        value={form.maxMark}
        onChange={(v) => setForm({ ...form, maxMark: v })}
      />
      <Input
        label="Pass Marks per Subject"
        type="number"
        value={form.passMark}
        onChange={(v) => setForm({ ...form, passMark: v })}
      />
      <Field label="Subjects">
        <SubjectInput
          value={subject}
          onChange={setSubject}
          onAdd={addSubject}
          suggestions={SUBJECT_SUGGESTIONS}
        />
        <div style={{ marginTop: 8 }}>
          {subjects.map((s) => (
            <div key={s} className="fee-tag">
              {s}
              <span
                className="fee-tag-remove"
                onClick={() => setSubjects(subjects.filter((x) => x !== s))}
              >
                ×
              </span>
            </div>
          ))}
        </div>
      </Field>
      <button className="btn btn-primary" onClick={save}>
        Create Exam
      </button>
    </>
  );
}

/* ── EXAM COPY FORM ── */
function ExamCopyForm({ sheet, close, refresh, toast }) {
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
    return (
      <PrereqBanner message="No other classes available to copy to. Add another class first." />
    );

  return (
    <>
      <Field label="Target Class *">
        <Select
          value={targetClass}
          onChange={setTargetClass}
          options={optionList(classes, "-- Select Target Class --")}
        />
      </Field>
      <button className="btn btn-primary" onClick={save}>
        Copy Exam
      </button>
    </>
  );
}

/* ── MARKS FORM ── */
function MarksForm({ sheet, close, refresh, toast }) {
  const exam = sheet.item;
  const students = DB.getStudentsByClass(exam.classId);
  // First student expanded by default
  const [expandedId, setExpandedId] = useState(
    students.length > 0 ? students[0].id : null,
  );
  const [marks, setMarks] = useState(() => {
    const next = {};
    students.forEach((s) =>
      exam.subjects.forEach((sub) => {
        next[`${s.id}_${sub}`] =
          DB.getMarksByStudentExam(s.id, exam.id).find((m) => m.subject === sub)
            ?.obtained ?? "";
      }),
    );
    return next;
  });

  function save() {
    for (const s of students)
      for (const sub of exam.subjects) {
        const val = marks[`${s.id}_${sub}`];
        if (val === "") continue;
        const obtained = Number(val);
        if (
          !Number.isFinite(obtained) ||
          obtained < 0 ||
          obtained > exam.maxMark
        )
          return toast("Marks must be between 0 and max marks");
        DB.saveMark({
          studentId: s.id,
          examId: exam.id,
          subject: sub,
          obtained,
        });
      }
    toast("Marks saved");
    haptic("light");
    refresh();
    close();
  }

  // Quick summary for collapsed view: total marks entered / total subjects
  function studentSummary(s) {
    const entered = exam.subjects.filter(
      (sub) => marks[`${s.id}_${sub}`] !== "",
    );
    if (!entered.length) return "No marks entered";
    const total = entered.reduce(
      (sum, sub) => sum + Number(marks[`${s.id}_${sub}`] || 0),
      0,
    );
    return `${entered.length}/${exam.subjects.length} subjects · ${total} marks`;
  }

  return (
    <>
      <div className="text-sm text-muted mb-8">
        {exam.name} · Max: {exam.maxMark} · Pass: {exam.passMark}
      </div>
      {!students.length ? (
        <Empty title="No students in this class" />
      ) : (
        students.map((s) => {
          const isOpen = expandedId === s.id;
          return (
            <div
              key={s.id}
              className="card"
              style={{ marginBottom: 8, padding: 0, overflow: "hidden" }}
            >
              {/* Header row — always visible, tap to expand/collapse */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "12px 14px",
                  cursor: "pointer",
                  background: isOpen ? "var(--primary-light)" : "var(--surface)",
                  borderBottom: isOpen ? "1px solid var(--border)" : "none",
                }}
                onClick={() => setExpandedId(isOpen ? null : s.id)}
              >
                <div>
                  <div
                    className="font-bold"
                    style={{
                      fontSize: 14,
                      color: isOpen ? "var(--primary)" : "var(--text)",
                    }}
                  >
                    {s.name}
                    {s.rollNo ? (
                      <span
                        className="text-muted"
                        style={{ fontWeight: 400, marginLeft: 5, fontSize: 12 }}
                      >
                        Roll {s.rollNo}
                      </span>
                    ) : null}
                  </div>
                  {!isOpen && (
                    <div className="text-xs text-muted" style={{ marginTop: 2 }}>
                      {studentSummary(s)}
                    </div>
                  )}
                </div>
                {/* Chevron */}
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke={isOpen ? "var(--primary)" : "var(--text-3)"}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{
                    flexShrink: 0,
                    transition: "transform 0.2s",
                    transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
                  }}
                >
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </div>

              {/* Expanded input grid */}
              {isOpen && (
                <div style={{ padding: "12px 14px" }}>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: 8,
                    }}
                  >
                    {exam.subjects.map((sub) => (
                      <Input
                        key={sub}
                        label={`${sub} (/${exam.maxMark})`}
                        type="number"
                        value={marks[`${s.id}_${sub}`]}
                        onChange={(v) =>
                          setMarks({ ...marks, [`${s.id}_${sub}`]: v })
                        }
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })
      )}
      <button className="btn btn-primary" onClick={save}>
        Save Marks
      </button>
    </>
  );
}

/* ── VIEW MARKS FORM — class-wise results table ── */
function ViewMarksForm({ sheet }) {
  const exam = sheet.item;
  const students = DB.getStudentsByClass(exam.classId);

  // Build marks matrix: student → subject → obtained
  const matrix = students.map((s) => {
    const subMarks = {};
    exam.subjects.forEach((sub) => {
      const m = DB.getMarksByStudentExam(s.id, exam.id).find((x) => x.subject === sub);
      subMarks[sub] = m ? m.obtained : null;
    });
    const entered = Object.values(subMarks).filter((v) => v !== null);
    const total   = entered.reduce((a, b) => a + b, 0);
    const max     = entered.length * exam.maxMark;
    const pass    = entered.length === exam.subjects.length &&
                    exam.subjects.every((sub) => subMarks[sub] >= exam.passMark);
    const pct     = max > 0 ? Math.round((total / max) * 100) : null;
    return { student: s, subMarks, total, max, pass, pct, entered: entered.length };
  });

  if (!students.length) {
    return <Empty title="No students in this class" />;
  }

  const allEntered = matrix.every((r) => r.entered === exam.subjects.length);

  return (
    <>
      {/* Summary chips */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
        <span className="badge badge-blue">{exam.name}</span>
        <span className="badge badge-gray">{DB.getClassById(exam.classId)?.displayName}</span>
        <span className="badge badge-gray">Max {exam.maxMark} · Pass {exam.passMark}</span>
        {allEntered && (
          <>
            <span className="badge badge-green">
              ✓ {matrix.filter((r) => r.pass).length} Pass
            </span>
            <span className="badge badge-red">
              ✗ {matrix.filter((r) => !r.pass).length} Fail
            </span>
          </>
        )}
      </div>

      <div className="marks-table-wrap">
        <table className="marks-table">
          <thead>
            <tr>
              <th>Student</th>
              {exam.subjects.map((sub) => (
                <th key={sub}>{sub}</th>
              ))}
              <th>Total</th>
              <th>%</th>
              <th>Result</th>
            </tr>
          </thead>
          <tbody>
            {matrix.map(({ student, subMarks, total, max, pass, pct, entered }) => (
              <tr key={student.id}>
                <td>
                  <div style={{ fontWeight: 600 }}>{student.name}</div>
                  {student.rollNo && (
                    <div style={{ fontSize: 11, color: "var(--text-2)" }}>Roll {student.rollNo}</div>
                  )}
                </td>
                {exam.subjects.map((sub) => {
                  const v = subMarks[sub];
                  const passed = v !== null && v >= exam.passMark;
                  return (
                    <td
                      key={sub}
                      className={v === null ? "" : passed ? "pass" : "fail"}
                    >
                      {v !== null ? v : "—"}
                    </td>
                  );
                })}
                <td style={{ fontWeight: 700 }}>
                  {entered > 0 ? `${total}/${max}` : "—"}
                </td>
                <td style={{ fontWeight: 700, color: pct !== null ? (pct >= 50 ? "var(--success)" : "var(--danger)") : "var(--text-3)" }}>
                  {pct !== null ? `${pct}%` : "—"}
                </td>
                <td>
                  {entered === exam.subjects.length ? (
                    <span className={`badge ${pass ? "badge-green" : "badge-red"}`}>
                      {pass ? "Pass" : "Fail"}
                    </span>
                  ) : entered > 0 ? (
                    <span className="badge badge-gray">Partial</span>
                  ) : (
                    <span style={{ color: "var(--text-3)", fontSize: 12 }}>—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Class average row */}
      {allEntered && matrix.length > 0 && (() => {
        const avgPct = Math.round(
          matrix.reduce((s, r) => s + (r.pct || 0), 0) / matrix.length,
        );
        return (
          <div className="card" style={{ padding: "10px 14px", marginBottom: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontWeight: 600, fontSize: 13 }}>Class Average</span>
              <span style={{ fontWeight: 800, fontSize: 16, color: avgPct >= 50 ? "var(--success)" : "var(--danger)" }}>
                {avgPct}%
              </span>
            </div>
          </div>
        );
      })()}
    </>
  );
}

/* ── STUDENT PROFILE ── */
function StudentProfile({ student }) {
  const cls = DB.getClassById(student.classId);
  const fees = DB.getFeesByStudent(student.id);
  const paid = fees.reduce((s, f) => s + Number(f.paidAmount || 0), 0);
  const total = fees.reduce((s, f) => s + Number(f.totalAmount || 0), 0);
  const pending = Math.max(0, total - paid);
  const [fullPhoto, setFullPhoto] = useState(false);
  const FIELDS = [
    "dob",
    "admissionDate",
    "gender",
    "bloodGroup",
    "aadhaar",
    "fatherName",
    "fatherMobile",
    "motherName",
    "motherMobile",
    "guardianName",
    "guardianMobile",
    "socialCategory",
    "minority",
    "disability",
    "bpl",
    "scholarship",
    "medium",
  ];

  return (
    <>
      {/* Fullscreen photo lightbox */}
      {fullPhoto && student.photo && (
        <div
          onClick={() => setFullPhoto(false)}
          onTouchMove={(e) => e.preventDefault()}
          style={{
            position: "fixed", inset: 0, zIndex: 9999,
            background: "rgba(0,0,0,0.45)",
            backdropFilter: "blur(18px)",
            WebkitBackdropFilter: "blur(18px)",
            display: "flex", alignItems: "center", justifyContent: "center",
            overscrollBehavior: "none",
            touchAction: "none",
          }}
        >
          <img
            src={student.photo}
            alt={student.name}
            style={{
              maxWidth: "92vw", maxHeight: "82vh",
              borderRadius: 16, objectFit: "contain",
              boxShadow: "0 8px 40px rgba(0,0,0,0.6)",
            }}
          />
          <div style={{
            position: "absolute", bottom: 32,
            color: "rgba(255,255,255,0.7)", fontSize: 13,
          }}>
            Tap anywhere to close
          </div>
        </div>
      )}

      <div className="text-center" style={{ marginBottom: 16 }}>
        <div
          className="avatar"
          onClick={() => student.photo && setFullPhoto(true)}
          style={{
            width: 70, height: 70, fontSize: 26, margin: "0 auto 10px",
            cursor: student.photo ? "pointer" : "default",
          }}
        >
          {student.photo ? <img src={student.photo} /> : student.name.charAt(0)}
        </div>
        <div className="font-bold" style={{ fontSize: 19 }}>
          {student.name}
        </div>
        <span className="badge badge-blue">{cls?.displayName || "—"}</span>
        {student.rollNo && (
          <span className="badge badge-gray" style={{ marginLeft: 6 }}>
            Roll {student.rollNo}
          </span>
        )}
      </div>
      <div className="detail-grid">
        {FIELDS.map((k) => (
          <DetailCell
            key={k}
            label={k}
            value={
              k.includes("Date") || k === "dob"
                ? DB.fmtDate(student[k])
                : student[k]
            }
          />
        ))}
      </div>
      {student.address && (
        <>
          <div className="divider" />
          <div className="text-muted text-xs mb-8">ADDRESS</div>
          <div className="font-bold mb-8">{student.address}</div>
        </>
      )}
      <div className="stat-grid">
        <StatCard label="Fees Paid" value={money(paid)} cls="green" />
        <StatCard
          label="Pending"
          value={money(pending)}
          cls={pending > 0 ? "orange" : ""}
        />
      </div>
    </>
  );
}

/* ── STAFF PROFILE ── */
function StaffProfile({ staff }) {
  const [fullPhoto, setFullPhoto] = useState(false);
  const FIELDS = [
    "staffType",
    "designation",
    "salary",
    "mobile",
    "email",
    "qualification",
    "joinDate",
    "aadhaar",
    "bankAccount",
  ];
  return (
    <>
      {/* Fullscreen photo lightbox */}
      {fullPhoto && staff.photo && (
        <div
          onClick={() => setFullPhoto(false)}
          onTouchMove={(e) => e.preventDefault()}
          style={{
            position: "fixed", inset: 0, zIndex: 9999,
            background: "rgba(0,0,0,0.45)",
            backdropFilter: "blur(18px)",
            WebkitBackdropFilter: "blur(18px)",
            display: "flex", alignItems: "center", justifyContent: "center",
            overscrollBehavior: "none",
            touchAction: "none",
          }}
        >
          <img
            src={staff.photo}
            alt={staff.name}
            style={{
              maxWidth: "92vw", maxHeight: "82vh",
              borderRadius: 16, objectFit: "contain",
              boxShadow: "0 8px 40px rgba(0,0,0,0.6)",
            }}
          />
          <div style={{
            position: "absolute", bottom: 32,
            color: "rgba(255,255,255,0.7)", fontSize: 13,
          }}>
            Tap anywhere to close
          </div>
        </div>
      )}

      <div className="text-center" style={{ marginBottom: 16 }}>
        <div
          className="avatar"
          onClick={() => staff.photo && setFullPhoto(true)}
          style={{
            width: 70, height: 70, fontSize: 26, margin: "0 auto 10px",
            cursor: staff.photo ? "pointer" : "default",
            overflow: "hidden",
          }}
        >
          {staff.photo
            ? <img src={staff.photo} alt={staff.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            : staff.name.charAt(0).toUpperCase()
          }
        </div>
        <div className="font-bold" style={{ fontSize: 19 }}>
          {staff.name}
        </div>
        <span className="badge badge-blue">{staff.designation}</span>
      </div>
      <div className="detail-grid">
        {FIELDS.map((k) => (
          <DetailCell
            key={k}
            label={k}
            value={
              k === "salary"
                ? money(staff[k])
                : k === "joinDate"
                  ? DB.fmtDate(staff[k])
                  : staff[k]
            }
          />
        ))}
      </div>
      {staff.address && (
        <>
          <div className="divider" />
          <div className="text-muted text-xs mb-8">ADDRESS</div>
          <div className="font-bold mb-8">{staff.address}</div>
        </>
      )}
    </>
  );
}

/* ── SHEET HOST ── */
export function SheetHost({
  sheet,
  close,
  refresh,
  toast,
  openSheet,
  askConfirm,
}) {
  if (!sheet) return null;

  const autoTitles = {
    class: sheet.item ? "Edit Class" : "Add Class",
    student: sheet.item ? "Edit Student" : "Add Student",
    staff: sheet.item ? "Edit Staff" : "Add Staff",
    expense: sheet.item
      ? "Edit Entry"
      : sheet.entryType === "income"
        ? "Add Income"
        : "Add Expense",
  };
  const staticTitles = {
    studentProfile: "Student Profile",
    staffProfile: "Staff Profile",
    feeStructure: "Fee Structure",
    feeCollect: "Collect Fee",
    concession: sheet.item ? "Edit Concession" : "Add Concession",
    examCreate: "Create Exam",
    examCopy: "Copy Exam",
    marks: "Enter Marks",
    viewMarks: "View Marks",
  };
  const title = autoTitles[sheet.type] || staticTitles[sheet.type] || "";
  const props = { sheet, close, refresh, toast, openSheet, askConfirm };

  return (
    <div className="overlay active">
      <div className="sheet">
        <div className="sheet-handle" />
        <div className="sheet-header">
          <div className="sheet-title">{title}</div>
          <button className="sheet-close" onClick={close}>
            <CloseIcon />
          </button>
        </div>
        {sheet.type === "class" && <ClassForm {...props} />}
        {sheet.type === "student" && <StudentForm {...props} />}
        {sheet.type === "studentProfile" && (
          <StudentProfile student={sheet.item} />
        )}
        {sheet.type === "staff" && <StaffForm {...props} />}
        {sheet.type === "staffProfile" && <StaffProfile staff={sheet.item} />}
        {sheet.type === "feeStructure" && <FeeStructureForm {...props} />}
        {sheet.type === "feeCollect" && <FeeCollectForm sheet={sheet} close={close} refresh={refresh} toast={toast} />}
        {sheet.type === "concession" && <ConcessionForm sheet={sheet} close={close} refresh={refresh} toast={toast} />}
        {sheet.type === "expense" && <ExpenseForm {...props} />}
        {sheet.type === "examCreate" && <ExamCreateForm {...props} />}
        {sheet.type === "examCopy" && <ExamCopyForm {...props} />}
        {sheet.type === "marks" && <MarksForm {...props} />}
        {sheet.type === "viewMarks" && <ViewMarksForm sheet={sheet} />}
      </div>
    </div>
  );
}
