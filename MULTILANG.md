# Multi-Language Support — Implementation Plan

## Overview

Add i18n (internationalisation) to School Manager so the UI can be displayed in multiple languages. The app targets Indian schools, so the initial language set should cover the most common regional languages alongside English.

**Target languages (Phase 1):**
- English (default)
- Hindi (हिन्दी)
- Telugu (తెలుగు)
- Tamil (தமிழ்)
- Kannada (ಕನ್ನಡ)
- Malayalam (മലയാളം)
- Marathi (मराठी)

More languages can be added later by just dropping in a new translation file.

---

## Approach

**Library:** `i18next` + `react-i18next`

These are the standard, lightweight, well-maintained libraries for React i18n. No backend needed — all translations are bundled as local JSON files (fits the fully-offline architecture).

**No Context API needed** — `react-i18next` provides its own `useTranslation` hook internally.

---

## Installation

```bash
npm install i18next react-i18next
```

No other dependencies required.

---

## File Structure to Create

```
src/
└── i18n/
    ├── index.js               # i18next initialisation + language persistence
    └── locales/
        ├── en.json            # English (source of truth)
        ├── hi.json            # Hindi
        ├── te.json            # Telugu
        ├── ta.json            # Tamil
        ├── kn.json            # Kannada
        ├── ml.json            # Malayalam
        └── mr.json            # Marathi
```

---

## Step-by-Step Implementation

### Step 1 — Install packages

```bash
npm install i18next react-i18next
```

### Step 2 — Create `src/i18n/index.js`

Initialise i18next with:
- All locale JSON files imported directly (no HTTP backend — works offline)
- Language saved to `localStorage` key `sm_language`
- Fallback language: `en`

```js
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./locales/en.json";
import hi from "./locales/hi.json";
// ... other locales

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    hi: { translation: hi },
    // ...
  },
  lng: localStorage.getItem("sm_language") || "en",
  fallbackLng: "en",
  interpolation: { escapeValue: false },
});

export default i18n;
```

### Step 3 — Import in `src/main.jsx`

Add one line before the App import:

```js
import "./i18n/index.js";
```

### Step 4 — Add Language Picker to Settings

Add a new `LanguageCard` section in `SettingsPage.jsx` (top of the settings list, before License).

The picker shows a list of languages as selectable chips. On selection:
1. Call `i18n.changeLanguage(code)`
2. Save `localStorage.setItem("sm_language", code)`
3. Show a toast: "Language changed"

### Step 5 — Replace hardcoded strings

Use the `useTranslation` hook in every component:

```jsx
import { useTranslation } from "react-i18next";

function MyComponent() {
  const { t } = useTranslation();
  return <button>{t("common.save")}</button>;
}
```

---

## Translation Key Structure (`en.json`)

Organised by section to keep it manageable:

```json
{
  "common": {
    "save": "Save",
    "cancel": "Cancel",
    "delete": "Delete",
    "edit": "Edit",
    "add": "Add",
    "search": "Search",
    "back": "Back",
    "close": "Close",
    "yes": "Yes",
    "no": "No",
    "total": "Total",
    "loading": "Loading...",
    "noData": "No data found"
  },

  "nav": {
    "dashboard": "Dashboard",
    "classes": "Classes",
    "staff": "Staff",
    "fees": "Fees",
    "expenses": "Expenses",
    "attendance": "Attendance",
    "exams": "Exams & Marks",
    "reports": "Reports",
    "holidays": "Holidays",
    "settings": "Settings"
  },

  "auth": {
    "login": "Login",
    "logout": "Logout",
    "createSchool": "Create New School",
    "schoolName": "School Name",
    "username": "Admin Username",
    "password": "Password",
    "forgotPassword": "Forgot Password?",
    "resetPassword": "Reset Password",
    "securityQuestion": "Security Question",
    "securityAnswer": "Your Answer",
    "welcome": "Welcome"
  },

  "dashboard": {
    "welcome": "Welcome back",
    "today": "Today"
  },

  "classes": {
    "title": "Classes",
    "addClass": "Add Class",
    "className": "Class Name",
    "section": "Section",
    "students": "Students",
    "noClasses": "No classes yet"
  },

  "students": {
    "title": "Students",
    "addStudent": "Add Student",
    "rollNo": "Roll No.",
    "gender": "Gender",
    "dob": "Date of Birth",
    "admissionDate": "Admission Date",
    "fatherName": "Father's Name",
    "motherName": "Mother's Name",
    "mobile": "Mobile",
    "address": "Address",
    "noStudents": "No students found"
  },

  "staff": {
    "title": "Staff",
    "addStaff": "Add Staff",
    "designation": "Designation",
    "salary": "Salary",
    "joinDate": "Join Date",
    "noStaff": "No staff found"
  },

  "fees": {
    "title": "Fees",
    "collectFee": "Collect Fee",
    "feeStructure": "Fee Structure",
    "totalFee": "Total Fee",
    "paid": "Paid",
    "pending": "Pending",
    "advance": "Advance",
    "paymentMode": "Payment Mode",
    "receiptNo": "Receipt No.",
    "noFees": "No fee records"
  },

  "expenses": {
    "title": "Expenses",
    "addIncome": "+ Income",
    "addExpense": "- Expense",
    "category": "Category",
    "amount": "Amount",
    "date": "Date",
    "vendor": "Vendor",
    "note": "Note",
    "noExpenses": "No entries yet"
  },

  "attendance": {
    "title": "Attendance",
    "present": "Present",
    "absent": "Absent",
    "leave": "Leave",
    "allPresent": "All IN",
    "allAbsent": "All AB",
    "students": "Students",
    "staff": "Staff"
  },

  "exams": {
    "title": "Exams & Marks",
    "createExam": "Create Exam",
    "enterMarks": "Enter Marks",
    "viewMarks": "View Marks",
    "copyExam": "Copy",
    "maxMark": "Max Mark",
    "passMark": "Pass Mark",
    "noExams": "No exams yet"
  },

  "holidays": {
    "title": "Holidays",
    "newHoliday": "+ New Holiday",
    "publicHolidays": "Public Holidays",
    "holidayName": "Holiday Name",
    "startDate": "Start Date",
    "endDate": "End Date",
    "type": "Type",
    "note": "Note",
    "noHolidays": "No upcoming holidays",
    "nextHoliday": "Next Holiday",
    "thisYear": "This Year",
    "past": "Past",
    "addHoliday": "Add Holiday",
    "updateHoliday": "Update Holiday",
    "deleteHoliday": "Delete Holiday"
  },

  "reports": {
    "title": "Reports",
    "download": "Download PDF",
    "share": "Share",
    "students": "Students",
    "staff": "Staff",
    "fees": "Fees",
    "expenses": "Expenses",
    "pending": "Pending",
    "attendance": "Attendance",
    "results": "Results"
  },

  "settings": {
    "title": "Settings",
    "language": "Language",
    "selectLanguage": "Select Language",
    "schoolProfile": "School Profile",
    "changePassword": "Change Password",
    "backup": "Backup & Restore",
    "dangerZone": "Danger Zone",
    "about": "About",
    "haptic": "Haptic Feedback",
    "storage": "Storage",
    "legal": "Legal"
  },

  "confirm": {
    "areYouSure": "Are you sure?",
    "cannotUndo": "This action cannot be undone."
  },

  "toast": {
    "saved": "Saved",
    "deleted": "Deleted",
    "updated": "Updated",
    "added": "Added",
    "error": "Something went wrong"
  }
}
```

---

## Files That Need `useTranslation` Added

Every file below contains hardcoded UI strings. Work through them one by one.

### Components
- [ ] `src/components/Auth.jsx`
- [ ] `src/components/Dashboard.jsx`
- [ ] `src/components/SideDrawer.jsx`
- [ ] `src/components/Topbar.jsx`
- [ ] `src/components/UI.jsx`

### Pages
- [ ] `src/pages/ActivationPage.jsx`
- [ ] `src/pages/AttendancePage.jsx`
- [ ] `src/pages/ClassesPage.jsx`
- [ ] `src/pages/ExamsPage.jsx`
- [ ] `src/pages/ExpensesPage.jsx`
- [ ] `src/pages/FeesPage.jsx`
- [ ] `src/pages/HolidaysPage.jsx`
- [ ] `src/pages/ReportsPage.jsx`
- [ ] `src/pages/SettingsPage.jsx`
- [ ] `src/pages/StaffPage.jsx`
- [ ] `src/pages/StudentsPage.jsx`

### Sheets
- [ ] `src/components/sheets/ClassForm.jsx`
- [ ] `src/components/sheets/ConcessionForm.jsx`
- [ ] `src/components/sheets/ExamForms.jsx`
- [ ] `src/components/sheets/ExpenseForm.jsx`
- [ ] `src/components/sheets/FeeCollectForm.jsx`
- [ ] `src/components/sheets/FeeStructureForm.jsx`
- [ ] `src/components/sheets/HolidaySheets.jsx`
- [ ] `src/components/sheets/MarksForms.jsx`
- [ ] `src/components/sheets/ProfileViews.jsx`
- [ ] `src/components/sheets/StaffForm.jsx`
- [ ] `src/components/sheets/StudentForm.jsx`

### Settings Cards
- [ ] `src/components/settings/AboutCard.jsx`
- [ ] `src/components/settings/BackupCard.jsx`
- [ ] `src/components/settings/HapticCard.jsx`
- [ ] `src/components/settings/LegalCard.jsx`
- [ ] `src/components/settings/LicenseCard.jsx`
- [ ] `src/components/settings/SessionManager.jsx`
- [ ] `src/components/settings/StorageCard.jsx`

### Constants
- [ ] `src/constants.js` — `PAGE_TITLES`, `HOLIDAY_TYPES`, `FEE_TYPES`, `PAYMENT_MODES`, `EXPENSE_CATEGORIES`, `INCOME_CATEGORIES` should be returned from translation functions, not plain strings, so they render in the selected language.

---

## Language Persistence

- Key: `sm_language` in `localStorage`
- Set on init: `localStorage.getItem("sm_language") || "en"`
- Updated: `i18n.changeLanguage(code)` + `localStorage.setItem("sm_language", code)`
- No app restart needed — `react-i18next` re-renders all translated components automatically

---

## RTL Consideration

None of the Phase 1 languages are RTL. If Urdu is added later, set `document.dir = "rtl"` on language change and add RTL CSS rules.

---

## Notes

- English (`en.json`) is the source of truth. All other locale files mirror its key structure.
- Missing translation keys automatically fall back to English.
- Holiday names in `HolidaySheets.jsx` are data (stored in DB), not UI strings — leave them in English or handle separately with a localised holiday name field.
- Suggestion lists (class names, subjects, etc.) in `constants.js` are input helpers, not display labels — low priority for translation.
