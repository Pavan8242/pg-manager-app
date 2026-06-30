import React, { useState } from "react";
import { DB } from "../../db.js";
import { optionList } from "../../utils.js";
import { haptic } from "../../utils/haptics.js";
import { MEDIUM_SUGGESTIONS } from "../../constants.js";
import { Input, SuggestInput, Field, Select, TwoSelects } from "../UI.jsx";
import { StudentPhotoUpload } from "./StudentPhotoUpload.jsx";

export function StudentForm({ sheet, close, refresh, toast, askConfirm }) {
  const s = sheet.item || {};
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
    if (sheet.item?.id) {
      DB.updateStudent(sheet.item.id, { photo: dataUrl });
      refresh();
    }
  }

  function save() {
    if (form.name.trim().length < 3) return toast("Enter student full name");
    if (!form.classId) return toast("Select a class");
    if (form.rollNo.trim()) {
      const duplicate = DB.getStudentsByClass(form.classId).find(
        (s) =>
          s.rollNo.trim() === form.rollNo.trim() &&
          s.id !== sheet.item?.id,
      );
      if (duplicate)
        return toast(`Roll number ${form.rollNo.trim()} is already taken by ${duplicate.name}`);
    }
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
      <Input label="Full Name *" value={form.name} onChange={(v) => set("name", v)} />
      <Field label="Class *">
        <Select
          value={form.classId}
          onChange={(v) => set("classId", v)}
          options={optionList(DB.getClasses(), "-- Select Class --")}
        />
      </Field>
      <Input label="Roll Number" value={form.rollNo} onChange={(v) => set("rollNo", v)} />
      <Input label="PEN / Student ID" value={form.pen} onChange={(v) => set("pen", v)} />
      <TwoSelects
        aLabel="Gender" aValue={form.gender} aSet={(v) => set("gender", v)}
        aOptions={["", "Male", "Female", "Other"]}
        bLabel="Blood Group" bValue={form.bloodGroup} bSet={(v) => set("bloodGroup", v)}
        bOptions={["", "A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"]}
      />
      <Input label="Date of Birth" type="date" value={form.dob} onChange={(v) => set("dob", v)} />
      <Input label="Admission Date" type="date" value={form.admissionDate} onChange={(v) => set("admissionDate", v)} />
      <Input label="Aadhaar Number" value={form.aadhaar} onChange={(v) => set("aadhaar", v)} />
      <Input label="Father Name *" value={form.fatherName} onChange={(v) => set("fatherName", v)} />
      <Input label="Father Mobile" type="tel" value={form.fatherMobile} onChange={(v) => set("fatherMobile", v)} maxLength={10} />
      <Input label="Mother Name *" value={form.motherName} onChange={(v) => set("motherName", v)} />
      <Input label="Mother Mobile" type="tel" value={form.motherMobile} onChange={(v) => set("motherMobile", v)} maxLength={10} />
      <Input label="Guardian Name" value={form.guardianName} onChange={(v) => set("guardianName", v)} />
      <Input label="Guardian Mobile" type="tel" value={form.guardianMobile} onChange={(v) => set("guardianMobile", v)} maxLength={10} />
      <Field label="Social Category">
        <Select value={form.socialCategory} onChange={(v) => set("socialCategory", v)}
          options={["", "General", "SC", "ST", "OBC"].map((v) => ({ value: v, label: v || "-- Select --" }))} />
      </Field>
      <Field label="Minority">
        <Select value={form.minority} onChange={(v) => set("minority", v)}
          options={["", "Muslim", "Christian", "Sikh", "Buddhist", "Parsi", "Jain"].map((v) => ({ value: v, label: v || "Not Applicable" }))} />
      </Field>
      <Field label="Disability">
        <Select value={form.disability} onChange={(v) => set("disability", v)}
          options={["", "Visual Impairment", "Hearing Impairment", "Locomotor Disability", "Intellectual Disability", "Multiple Disabilities"].map((v) => ({ value: v, label: v || "None" }))} />
      </Field>
      <TwoSelects
        aLabel="BPL" aValue={form.bpl} aSet={(v) => set("bpl", v)} aOptions={["No", "Yes"]}
        bLabel="Scholarship" bValue={form.scholarship} bSet={(v) => set("scholarship", v)} bOptions={["No", "Yes"]}
      />
      <SuggestInput
        label="Mother Tounge" value={form.medium} onChange={(v) => set("medium", v)}
        suggestions={MEDIUM_SUGGESTIONS} placeholder="e.g. English"
      />
      <Field label="Address">
        <textarea className="form-control" value={form.address} onChange={(e) => set("address", e.target.value)} />
      </Field>
      <button className="btn btn-primary" onClick={save}>Save Student</button>
      {sheet.item && (
        <button className="btn btn-danger" style={{ marginTop: 8 }}
          onClick={() => askConfirm(
            "Delete Student",
            `Delete ${sheet.item.name}? All their fees and marks will also be removed.`,
            () => { DB.deleteStudent(sheet.item.id); toast("Student deleted"); haptic("medium"); refresh(); close(); },
          )}>
          Delete Student
        </button>
      )}
    </>
  );
}
