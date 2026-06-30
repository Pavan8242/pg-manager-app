import React from "react";
import { CloseIcon } from "./Icons.jsx";
import { ClassForm } from "./sheets/ClassForm.jsx";
import { StudentForm } from "./sheets/StudentForm.jsx";
import { StaffForm } from "./sheets/StaffForm.jsx";
import { FeeStructureForm } from "./sheets/FeeStructureForm.jsx";
import { FeeCollectForm } from "./sheets/FeeCollectForm.jsx";
import { ConcessionForm } from "./sheets/ConcessionForm.jsx";
import { ExpenseForm } from "./sheets/ExpenseForm.jsx";
import { ExamCreateForm, ExamCopyForm } from "./sheets/ExamForms.jsx";
import { MarksForm, ViewMarksForm } from "./sheets/MarksForms.jsx";
import { StudentProfile, StaffProfile } from "./sheets/ProfileViews.jsx";
import { HolidayFormSheet, PublicHolidaysSheet } from "./sheets/HolidaySheets.jsx";

export function SheetHost({ sheet, close, refresh, toast, openSheet, askConfirm }) {
  if (!sheet) return null;

  const autoTitles = {
    class:        sheet.item ? "Edit Class"    : "Add Class",
    student:      sheet.item ? "Edit Student"  : "Add Student",
    staff:        sheet.item ? "Edit Staff"    : "Add Staff",
    expense:      sheet.item
      ? "Edit Entry"
      : sheet.entryType === "income" ? "Add Income" : "Add Expense",
    holidayForm:  sheet.item ? "Edit Holiday"  : "New Holiday",
  };
  const staticTitles = {
    studentProfile:  "Student Profile",
    staffProfile:    "Staff Profile",
    feeStructure:    "Fee Structure",
    feeCollect:      "Collect Fee",
    concession:      sheet.item ? "Edit Concession" : "Add Concession",
    examCreate:      "Create Exam",
    examCopy:        "Copy Exam",
    marks:           "Enter Marks",
    viewMarks:       "View Marks",
    publicHolidays:  "🇮🇳 Public Holidays",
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
        <div className="sheet-body">
          {sheet.type === "class"          && <ClassForm          {...props} />}
          {sheet.type === "student"        && <StudentForm        {...props} />}
          {sheet.type === "studentProfile" && <StudentProfile student={sheet.item} />}
          {sheet.type === "staff"          && <StaffForm          {...props} />}
          {sheet.type === "staffProfile"   && <StaffProfile staff={sheet.item} />}
          {sheet.type === "feeStructure"   && <FeeStructureForm   {...props} />}
          {sheet.type === "feeCollect"     && <FeeCollectForm     sheet={sheet} close={close} refresh={refresh} toast={toast} />}
          {sheet.type === "concession"     && <ConcessionForm     sheet={sheet} close={close} refresh={refresh} toast={toast} />}
          {sheet.type === "expense"        && <ExpenseForm        {...props} />}
          {sheet.type === "examCreate"     && <ExamCreateForm     {...props} />}
          {sheet.type === "examCopy"       && <ExamCopyForm       {...props} />}
          {sheet.type === "marks"          && <MarksForm          {...props} />}
          {sheet.type === "viewMarks"      && <ViewMarksForm      sheet={sheet} />}
          {sheet.type === "holidayForm"    && <HolidayFormSheet   {...props} />}
          {sheet.type === "publicHolidays" && <PublicHolidaysSheet {...props} />}
        </div>
      </div>
    </div>
  );
}
