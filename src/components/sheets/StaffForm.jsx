import React, { useState } from "react";
import { DB } from "../../db.js";
import { haptic } from "../../utils/haptics.js";
import { RUPEE, DESIGNATION_SUGGESTIONS, QUALIFICATION_SUGGESTIONS } from "../../constants.js";
import { Input, SuggestInput, Field, Select } from "../UI.jsx";
import { StudentPhotoUpload } from "./StudentPhotoUpload.jsx";

export function StaffForm({ sheet, close, refresh, toast, askConfirm }) {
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
      <Input label="Full Name *" value={form.name} onChange={(v) => set("name", v)} />
      <Field label="Staff Type">
        <Select value={form.staffType} onChange={(v) => set("staffType", v)}
          options={["Teaching", "Non-Teaching"].map((v) => ({ value: v, label: v }))} />
      </Field>
      <SuggestInput label="Designation *" value={form.designation} onChange={(v) => set("designation", v)}
        suggestions={DESIGNATION_SUGGESTIONS} placeholder="e.g. Teacher" />
      <Input label={`Monthly Salary (${RUPEE})`} type="number" value={form.salary} onChange={(v) => set("salary", v)} />
      <Input label="Mobile" type="tel" value={form.mobile} onChange={(v) => set("mobile", v)} maxLength={10} />
      <Input label="Email" type="email" value={form.email} onChange={(v) => set("email", v)} />
      <SuggestInput label="Qualification" value={form.qualification} onChange={(v) => set("qualification", v)}
        suggestions={QUALIFICATION_SUGGESTIONS} placeholder="e.g. B.Ed" />
      <Input label="Joining Date" type="date" value={form.joinDate} onChange={(v) => set("joinDate", v)} />
      <Input label="Aadhaar Number" value={form.aadhaar} onChange={(v) => set("aadhaar", v)} />
      <Input label="Bank Account" value={form.bankAccount} onChange={(v) => set("bankAccount", v)} />
      <Field label="Address">
        <textarea className="form-control" value={form.address} onChange={(e) => set("address", e.target.value)} />
      </Field>
      <button className="btn btn-primary" onClick={save}>Save Staff</button>
      {sheet.item && (
        <button className="btn btn-danger" style={{ marginTop: 8 }}
          onClick={() => askConfirm("Delete Staff", `Delete ${sheet.item.name}?`, () => {
            DB.deleteStaff(sheet.item.id); toast("Staff deleted"); haptic("medium"); refresh(); close();
          })}>
          Delete Staff
        </button>
      )}
    </>
  );
}
