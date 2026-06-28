# School Manager — Agent Context File

> Single source of truth for any AI agent working on this codebase.
> All source files have been read. This file reflects the actual current state.

---

## 1. What This App Is

**School Manager** — fully offline, mobile-first school administration app.
Runs as native Android (Capacitor) and browser. Zero backend during normal use.
Target: small Indian schools. Single admin per school. Currency: INR (₹).

---

## 2. Tech Stack

| Layer | Technology |
|---|---|
| UI | React 19 (functional + hooks only) |
| Build | Vite 6 |
| Mobile | Capacitor 8 (Android) |
| Styling | Single CSS file `css/app.css` — no Tailwind, no CSS modules |
| Icons | `react-icons/fi` for utility icons; custom SVG for module icons |
| Storage | `localStorage` exclusively via `src/db.js` singleton |
| State | Local `useState` + `tick` refresh pattern — no Redux, no Context, no Zustand |
| Routing | None — `page` string in `App.jsx` |

**App ID:** `com.schoolmanager.app`
**Entry:** `src/main.jsx` → `src/App.jsx`
**Commands:** `npm run dev` | `npm run build` | `npm run sync`


---

## 3. File Structure

```
src/
├── App.jsx                  # Root — all state, routing, session/license management
├── main.jsx                 # React entry (DevErrorBoundary wrapper)
├── db.js                    # ALL localStorage access — single DB singleton
├── utils.js                 # money(), readImage(), saveImageToFile(), optionList(),
│                            # printPage(), printPDF(), sharePDF(), buildHtmlDocument()
├── constants.js             # RUPEE, ACTIVATION_URL, REGISTER_TOKEN_URL, GOOGLE_CLIENT_ID,
│                            # PAGE_TITLES, all suggestion lists, category lists
├── components/
│   ├── Auth.jsx             # Login/Register/ForgotPassword + OnboardingWizard
│   ├── Dashboard.jsx        # Welcome card + drag-to-reorder module grid (long-press 400ms)
│   ├── Icons.jsx            # Module SVG icons + utility icons (FiSearch, FiMenu, etc.)
│   ├── SheetHost.jsx        # All bottom-sheet forms (central form hub)
│   ├── SideDrawer.jsx       # Slide-in nav drawer + DrawerIcon + PlanCard
│   ├── Topbar.jsx           # Top bar: logo/back + school name + hamburger
│   └── UI.jsx               # All shared primitives (see §7)
├── pages/
│   ├── ActivationPage.jsx   # License key entry screen
│   ├── AttendancePage.jsx   # Mark P/A/L + personal calendars + staff tab
│   ├── ClassesPage.jsx      # Class list → class detail with student sub-list
│   ├── ExamsPage.jsx        # Exam CRUD; delete = trash icon on card (not in sheet)
│   ├── ExpensesPage.jsx     # Income/Expense; two add buttons; month+category filter
│   ├── FeesPage.jsx         # Fee collection + per-student overlay + concessions
│   ├── HolidaysPage.jsx     # Calendar + upcoming + full list + inline HolidayForm
│   ├── ReportsPage.jsx      # 7-tab reports + PDF download + share
│   ├── SettingsPage.jsx     # Sessions, profile, password, backup, license, legal
│   ├── StaffPage.jsx        # Staff list + stats; edit via SheetHost
│   └── StudentsPage.jsx     # Student list + search + class filter chips
├── hooks/
│   └── useSwipeTabs.js      # Horizontal swipe with drag-follow + slide transition
└── utils/
    ├── autoBackup.js        # Daily auto-backup (local Filesystem + Google Drive)
    ├── fcm.js               # FCM token registration to Cloudflare Worker
    ├── googleDrive.js       # Google OAuth2 implicit grant + Drive upload
    ├── haptics.js           # haptic("light"|"medium"|"heavy") — Capacitor + vibrate fallback
    ├── license.js           # Trial check, JWT decode, checkLicense(), activateLicense()
    └── permissions.js       # One-time runtime permission request (notifications + storage)
```


---

## 4. Data Architecture — `src/db.js`

Single IIFE singleton `DB`. **Never access `localStorage` directly anywhere else.**

### Key namespacing
Every data key: `{activeId}_{tableName}`.
`activeId` = school's own id (default session) OR session id (non-default session).

### Tables

| Key | Shape |
|---|---|
| `classes` | `[{ id, name, section, displayName }]` |
| `students` | `[{ id, classId, name, rollNo, pen, gender, bloodGroup, dob, admissionDate, aadhaar, fatherName, fatherMobile, motherName, motherMobile, guardianName, guardianMobile, socialCategory, minority, disability, bpl, scholarship, medium, address, photo }]` |
| `staff` | `[{ id, name, staffType, designation, salary, mobile, email, qualification, joinDate, aadhaar, bankAccount, address }]` |
| `feeStructure` | `[{ id, classId, feeType, label, amount }]` |
| `fees` | `[{ id, studentId, structureId, label, feeType, totalAmount, paidAmount, date, receiptNo, paymentMode }]` |
| `concessions` | `[{ id, studentId, label, amount, note }]` |
| `expenses` | `[{ id, type, title, category, amount, date, paymentMode, vendor, receiptNo, note }]` — `type`: "expense"\|"income" only |
| `attendance` | `[{ classId, date, records: [{studentId, status}] }]` — status: "P"/"A"/"L" |
| `staffAttendance` | `[{ date, records: [{staffId, status}] }]` |
| `exams` | `[{ id, classId, name, type, maxMark, passMark, subjects:[] }]` |
| `marks` | `[{ id, studentId, examId, subject, obtained }]` |
| `holidays` | `[{ id, name, startDate, endDate, type, note }]` — legacy may have `date` field |
| `dashboardOrder` | `["classes","fees",...]` |

**Global (no prefix):** `schools`, `sessions`, `activeSession`

### Key DB methods (actual signatures from source)

```js
DB.setSchool(id) / DB.getSchoolId()
DB.uid() / DB.today() / DB.fmtDate(d) / DB.thisMonth() / DB.getGrade(pct)
// Classes
DB.getClasses() / DB.getClassById(id) / DB.addClass(data)
DB.updateClass(id, data) / DB.deleteClass(id)  // cascades: students, feeStructure, attendance, exams, marks
// Students
DB.getStudents() / DB.getStudentById(id) / DB.getStudentsByClass(cid)
DB.addStudent(data) / DB.updateStudent(id, data) / DB.deleteStudent(id)  // cascades: fees, concessions, marks
// Staff
DB.getStaff() / DB.getStaffById(id) / DB.addStaff(data)
DB.updateStaff(id, data) / DB.deleteStaff(id)
// Fee structure
DB.getFeeStructure() / DB.getFeeStructureByClass(cid)
DB.addFeeStructure(data) / DB.updateFeeStructure(id, data) / DB.deleteFeeStructure(id)
// Fees
DB.getFees() / DB.getFeesByStudent(sid) / DB.addFee(data) / DB.deleteFee(id)
// Concessions
DB.getConcessions() / DB.getConcessionsByStudent(sid)
DB.addConcession(data) / DB.updateConcession(id, data) / DB.deleteConcession(id)
// Expenses
DB.getExpenses() / DB.getExpenseById(id)
DB.addExpense(data) / DB.updateExpense(id, data) / DB.deleteExpense(id)
// Attendance
DB.getAttendance() / DB.getAttByClassDate(cid, date) / DB.getAttByClassMonth(cid, month)
DB.saveAttendance(classId, date, records)
DB.getStaffAttendance() / DB.getStaffAttByDate(date) / DB.saveStaffAttendance(date, records)
// Exams & Marks
DB.getExams() / DB.getExamById(id) / DB.getExamsByClass(cid)
DB.addExam(data) / DB.updateExam(id, data) / DB.deleteExam(id)  // cascades: marks
DB.copyExam(examId, targetClassId)
DB.getMarks() / DB.getMarksByExam(eid) / DB.getMarksByStudentExam(sid, eid)
DB.saveMark(data) / DB.deleteMark(id)
// Holidays
DB.getHolidays() / DB.addHoliday(data) / DB.updateHoliday(id, data) / DB.deleteHoliday(id)
// Sessions
DB.getSessions() / DB.addSession(data) / DB.updateSession(id, data) / DB.deleteSession(id)
DB.setActiveSession(schoolId, sessionId) / DB.getActiveSessionId(schoolId)
DB.getSessionsBySchool(schoolId) / DB.copySessionData(fromId, toId)
DB.ensureDefaultSession(schoolId)
// Dashboard
DB.getDashboardOrder() / DB.saveDashboardOrder(order)
// Backup
DB.exportBackup() / DB.importBackup(data)
// Schools
DB.getSchools() / DB.addSchool(data) / DB.updateSchool(id, data) / DB.deleteSchool(id)
```


---

## 5. State & Refresh Pattern

```
App.jsx state:
  school          — current school object { id, name, username, password, logo, ... }
  authView        — "start"|"login"|"setup"|"forgot"
  page            — current page string e.g. "dashboard", "fees"
  drawer          — boolean (SideDrawer open)
  sheet           — null | { type, item?, prefill?, entryType? }
  toast           — string message
  tick            — integer, incremented by refresh()
  confirm         — null | { title, message, onConfirm }
  activeSession   — current session id (string)
  onboardingSchool — null | school object (shows OnboardingWizard after first school creation)
  licenseStatus   — "ok" | "invalid"
  licenseReason   — "" | "trial_expired" | "expired" | "invalid"
```

`refresh()` = `setTick(v => v + 1)`. Every DB read in pages uses `useMemo(..., [tick])`.

`pageProps` passed to all pages: `{ tick, refresh, toast: notify, openSheet: setSheet, askConfirm }`

Note: Some pages use only a subset (StaffPage, StudentsPage only need `tick` and `openSheet`).

---

## 6. Navigation

```js
navigateTo("fees")        // sets page state — skips if already on that page
navigateTo("dashboard")   // go home
```

Android back button priority: close confirm → close sheet → close drawer → go to dashboard → exit (double-press).

Dashboard stays permanently mounted (hidden via CSS class) to prevent logo GPU texture corruption.

---

## 7. UI Primitives — `src/components/UI.jsx`

| Component | Key Props |
|---|---|
| `<Section title>` | `title`, `children` (right-side slot) |
| `<Input>` | `label`, `value`, `onChange(val)`, `type`, `placeholder` |
| `<Field label>` | `label`, `children` |
| `<Select>` | `value`, `onChange(val)`, `options:[{value,label}]` — custom dropdown |
| `<SuggestInput>` | `label`, `value`, `onChange`, `suggestions[]`, `placeholder` |
| `<TwoSelects>` | `aLabel,aValue,aSet,aOptions, bLabel,bValue,bSet,bOptions` |
| `<ImageUpload>` | `image`, `label`, `onChange`, `round` |
| `<StatCard>` | `label`, `value`, `cls` ("green"/"orange"/"red"/"") |
| `<ListItem>` | `avatar`, `title`, `sub`, `extra`, `actions`, `onClick` |
| `<AttRow>` | `avatar`, `name`, `sub`, `status`, `setStatus`, `onClick` |
| `<Empty>` | `title`, `sub`, `icon` (SVG path d string) |
| `<PrereqBanner>` | `message`, `action`, `onAction` |
| `<RptTable>` | `headers[]`, `rows[][]` |
| `<Search>` | `value`, `onChange`, `placeholder` |
| `<ConfirmDialog>` | `title`, `message`, `onConfirm`, `onCancel` |
| `<Toast>` | `message` |
| `<DetailCell>` | `label`, `value` |

**`optionList(items, placeholder)`** from `utils.js` → `[{value: item.id, label: item.displayName||item.name}]`

**Icon buttons:**
```jsx
<button className="icon-btn" title="Edit" onClick={...}><svg .../></button>
<button className="icon-btn icon-btn-danger" ...>   // red trash variant
```


---

## 8. SheetHost — `src/components/SheetHost.jsx`

All forms as bottom sheets via `openSheet({ type, ...options })`.

| type | Title | Notes |
|---|---|---|
| `class` | Add/Edit Class | Delete button in edit mode |
| `student` | Add/Edit Student | Delete button in edit mode; supports `prefill.classId` |
| `studentProfile` | Student Profile | Read-only |
| `staff` | Add/Edit Staff | Delete button in edit mode |
| `staffProfile` | Staff Profile | Read-only |
| `feeStructure` | Fee Structure | Manage items per class; inline edit rows; copy to another class |
| `feeCollect` | Collect Fee | `prefill: { classId, studentId }` |
| `concession` | Add/Edit Concession | `prefill: { studentId, studentName }` |
| `expense` | Add/Edit Entry | `entryType: "income"|"expense"` for new entries |
| `examCreate` | Create Exam | Class + name + subjects + marks config |
| `examCopy` | Copy Exam | Copies exam to another class |
| `marks` | Enter Marks | Accordion: one student expanded at a time |
| `viewMarks` | View Marks | Read-only marks table + class average |

SheetHost receives: `{ sheet, close, refresh, toast, openSheet, askConfirm }`.

---

## 9. Delete Rules (important)

- **`class`, `student`, `staff`** → Delete button inside edit sheet only (never on list row)
- **`exams`** → Trash `icon-btn-danger` directly on the ExamsPage card — uses `askConfirm` on page
- **`holidays`** → Delete button inside inline `HolidayForm` on HolidaysPage
- **`expenses`** → Delete button on each expense card in ExpensesPage
- **`fees`** → Delete inside `StudentFeeDetail` overlay in FeesPage
- **`concessions`** → Delete inside `StudentFeeDetail` overlay
- **`marks`** → Deleted via `DB.deleteExam` cascade (no individual mark delete in UI)
- All deletes MUST call `askConfirm(title, message, fn)` first

---

## 10. License System

**States from `checkLicense()`:**
- `trial` — within 15-day free trial (plenty of time)
- `trial_expiring` — trial ≤5 days left
- `trial_expired` — trial over → show ActivationPage
- `valid` — licensed, plenty of time
- `expiring` — license expires ≤7 days
- `expired` — license expired → show ActivationPage
- `invalid` — token corrupted → show ActivationPage

**Storage keys:** `sm_license_token` (JWT), `sm_install_date` (YYYY-MM-DD), `sm_device_id`

**App.jsx flow:** `checkLicense()` runs synchronously on load. Dev mode (`import.meta.env.DEV`) always returns `{ status: "trial", daysLeft: 15 }` — no gate in dev.

**Banners:** Dashboard shows trial/expiring banner (auto-hides after 60s except urgent). SideDrawer shows `PlanCard` with progress bar. SettingsPage shows `LicenseCard`.

**TRIAL_DAYS = 15** (in `license.js`). Note: `ActivationPage` subtitle incorrectly says "30-day" — it's actually 15 days.

**Activation URL:** `https://school-manager-license.pavan-school-manager.workers.dev/activate`


---

## 11. Sessions System

- Default session: `id === schoolId`. Maps to existing `{schoolId}_*` data. Cannot be deleted. `isDefault: true`.
- Non-default sessions: separate `{sessionId}_*` namespace.
- `DB.setSchool(sessionId)` switches namespace.
- `DB.ensureDefaultSession(schoolId)` called on every login.
- `DB.copySessionData(fromId, toId)` copies: classes, students, staff, feeStructure only.
- Topbar session switcher shown only when `sessions.length >= 2`.
- Settings → SessionManager: Switch / ⎘ Copy from Default / Del buttons per session.

---

## 12. Module Breakdown (actual behaviour from source)

### Dashboard
- Welcome card: school name, logo (blob URL), current date
- `DEFAULT_ITEMS` (9 tiles): classes, staff, fees, expenses, attendance, exams, reports, holidays, settings
- Long-press 400ms → drag mode → FLIP animation → persist order to `dashboardOrder`
- License banners: trial (60s auto-hide), trial_expiring (permanent), expiring (permanent)

### ClassesPage
- **List view**: class cards → pencil `icon-btn` → edit sheet; `›` arrow → enter class detail
- **Detail view**: back + class name + student count + "+ Add Student"; swipe between classes; search; student rows → pencil edit
- `ClassTabs`: pill tabs auto-scroll active tab into view

### StudentsPage (standalone, separate from ClassesPage)
- Search: name, roll no, PEN
- Class filter chips + swipe gesture (touchStart/touchMove/touchEnd directly, not useSwipeTabs)
- Props used: `tick`, `openSheet` only

### StaffPage
- Stats: Total Staff + Payroll (full `.stat-grid`) then Teaching + Non-Teaching (`.stat-grid.sm`)
- Props used: `tick`, `openSheet` only

### FeesPage
- Class chip selector + `useSwipeTabs` for swipe between classes
- `StudentFeeDetail` overlay (not a sheet): fee structure breakdown, concessions section, payment history, receipt print/share/WhatsApp
- Fee math: `netOwed = max(0, grossOwed − totalDiscount)`. `pending = max(0, netOwed − totalPaid)`. `advance = max(0, totalPaid − netOwed)`
- WhatsApp share: direct `wa.me` link (not sharePDF)
- Receipt: `printPage()` (download PDF) + `sharePDF()` (native share)

### ExpensesPage
- Two buttons: `+ Income` / `− Expense` (`.exp-toggle-btn`)
- Budget type (`type === "budget"`) silently excluded
- Category dropdown: combined `EXPENSE_CATEGORIES + INCOME_CATEGORIES` (sorted, deduped)
- Edit opens sheet with `entryType` preserved

### AttendancePage
- Two tabs: Students / Staff (uses `useSwipeTabs`; swipe locked when a class is open)
- Status display: `"P"` → "IN", `"A"` → "AB", `"L"` → "OUT"
- `InlineCalendar`: class-level attendance summary with coloured dots
- `StudentAttCalendar` / `StaffAttCalendar`: personal monthly view with holidays overlay
- Bulk: "All IN" / "All AB" buttons

### ExamsPage
- Each exam: "Enter Marks" (primary btn), "Copy" (ghost btn), trash `icon-btn-danger`
- Delete: `askConfirm` directly on ExamsPage — no edit sheet for exams

### ReportsPage
- 7 tabs: `["students","staff","fees","expenses","pending","attendance","results"]`
- Uses `useSwipeTabs`
- Each tab: `ReportActions` (Download PDF + Share buttons)
- Results tab: individual result card PDF via `printSingleCard(studentId)` + rank table

### HolidaysPage
- Inline `HolidayForm` (not SheetHost) — above calendar when open
- `HolidayCalendar`: always visible; colour-coded by type
- `UpcomingHolidays`: next 5, countdown badge ("Today"/"Tomorrow"/Nd)
- Full list: grouped by month; edit pencil opens inline form; delete inside form
- Import: 44 offline national holidays 2024–2026
- Legacy `h.date` field normalised via `normalise(h)` → `startDate`/`endDate`

### SettingsPage (sections top→bottom)
1. `LicenseCard` — subscription progress + key input when needed
2. `SessionManager` — academic sessions CRUD
3. School Profile (name + logo)
4. Change Password
5. `BackupCard` — auto-backup toggle + Google Drive + manual export/import
6. Danger Zone — delete all school data
7. `LegalCard` — Privacy Policy + Terms (full-screen modal)
8. `HapticCard` — haptic feedback toggle
9. `StorageCard` — only shown at ≥90% localStorage usage
10. `AboutCard` — version, Contact Us form (EmailJS), WhatsApp link


---

## 13. CSS Architecture — `css/app.css`

Single file, ~1900+ lines. No scoped styles.

### Key CSS variables
```css
--primary: #1565c0       --primary-dark: #0d47a1    --primary-light: #e3f2fd
--success: #2e7d32       --success-light: #e8f5e9
--danger: #c62828        --danger-light: #ffebee
--warning: #e65100       --warning-light: #fff3e0
--bg: #f0f4ff            --surface: #ffffff
--text: #1a1a2e          --text-2: #5a6074          --text-3: #9aa0b4
--border: #e2e8f0        --radius: 14px             --topbar-height: 64px
```

### Key class names
```
.card / .card-flat            white card / no-shadow grey bg
.list-item                    standard list row
.stat-grid / .stat-grid.sm    2-col stat grid / smaller variant
.stat-card.green/.orange/.red coloured stat box
.btn / .btn-primary/.btn-danger/.btn-outline/.btn-ghost/.btn-success
.btn-sm / .btn-xs             smaller/smallest buttons
.icon-btn / .icon-btn-danger  30×30 icon-only button / red variant
.badge / .badge-blue/.green/.orange/.red/.gray
.chip / .chip.active / .chip-row
.tab-row / .tab-btn / .tab-btn.active
.section-header / .section-title
.search-wrap / .search-input
.form-group / .form-control
.overlay.active / .sheet / .sheet-header/.sheet-title/.sheet-close/.sheet-handle
.avatar                       circular, 44×44
.att-btn.P/.A/.L              attendance toggles (green/red/orange)
.qa-grid / .qa-btn / .qa-btn-lifted  dashboard tile grid
.exp-toggle-row / .exp-toggle-btn.income / .exp-toggle-btn.expense
.class-card / .class-card-left / .class-card-actions
.class-tabs-wrap / .class-tab-pill.active
.class-detail-header / .class-detail-title
.prereq-banner / .prereq-text / .prereq-action
.welcome-card / .welcome-logo / .welcome-name / .welcome-date
.drawer-backdrop / .side-drawer.open / .drawer-header / .drawer-nav / .drawer-nav-item.active
.drawer-plan-card / .drawer-plan-card.urgent
.topbar / .topbar-logo-wrap / .topbar-title-wrap / .topbar-icon-btn
.activation-screen / .activation-card / .activation-key-input / .activation-error
.marks-table-wrap / .marks-table / .marks-table td.pass/.fail
.report-table / .table-wrap
.confirm-overlay / .confirm-box / .confirm-title / .confirm-message / .confirm-actions
.swipe-hint                   subtle left/right navigation hint text
.page-slide / .page-active / .page-hidden
.legal-modal-overlay / .legal-modal / .legal-modal-header / .legal-modal-body
.att-personal-stats / .att-ps-cell.green/.red/.orange/.blue/.purple
.settings-license-card / .settings-license-card.urgent
.backup-toggle-row / .toggle-switch / .toggle-slider
.about-card / .contact-form-wrap
#toast.show
```

---

## 14. Constants (`src/constants.js`) — actual values

```js
RUPEE = "₹"
ACTIVATION_URL = "https://school-manager-license.pavan-school-manager.workers.dev/activate"
REGISTER_TOKEN_URL = "https://school-manager-license.pavan-school-manager.workers.dev/register-token"
GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? ""

PAGE_TITLES = { dashboard:"Dashboard", classes:"Classes", staff:"Staff", fees:"Fees",
  expenses:"Expenses", attendance:"Attendance", exams:"Exams & Marks",
  reports:"Reports", holidays:"Holidays", settings:"Settings" }

HOLIDAY_TYPES = ["National","Regional","State","School","Other"]
FEE_TYPES = ["Monthly Fee","Term Fee","Annual Fee","Transport Fee","Exam Fee",
  "Library Fee","Uniform Fee","Miscellaneous"]
EXPENSE_CATEGORIES = ["Salary","Rent","Utilities","Transport","Stationery",
  "Maintenance","Exam","Library","Uniform","Donation","Miscellaneous"]
INCOME_CATEGORIES = ["Tuition Fee","Admission Fee","Re-Admission Fee","Transport Fee",
  "Exam Fee","Library Fee","Uniform Fee","Development Fee","Annual Charges",
  "Activity Fee","Sports Fee","Computer Lab Fee","Government Grant",
  "Donation Received","Rental Income","Miscellaneous Income"]
PAYMENT_MODES = ["Cash","UPI","Bank Transfer","Cheque","Card"]

// Suggestion lists: CLASS_NAME_SUGGESTIONS, SECTION_SUGGESTIONS, SUBJECT_SUGGESTIONS,
// EXAM_NAME_SUGGESTIONS, FEE_LABEL_SUGGESTIONS, DESIGNATION_SUGGESTIONS,
// QUALIFICATION_SUGGESTIONS, MEDIUM_SUGGESTIONS, VENDOR_SUGGESTIONS,
// EXPENSE_TITLE_SUGGESTIONS, INCOME_TITLE_SUGGESTIONS
```


---

## 15. Coding Conventions (must follow)

1. All data access via `DB.*` — never `localStorage` directly
2. `useMemo(..., [tick])` for all DB reads in pages
3. `refresh()` after every mutation
4. `toast(message)` for user feedback
5. `askConfirm(title, message, fn)` for all destructive actions
6. `openSheet({ type, ...options })` for forms
7. Delete lives in the edit sheet (exceptions: ExamsPage, HolidaysPage, ExpensesPage, FeesPage)
8. Functional components only
9. Dates: `"YYYY-MM-DD"` in storage, `DB.today()` for today
10. IDs: `DB.uid()`
11. Money: `money(value)` from `utils.js`
12. Images: `readImage(file)` (browser) / `saveImageToFile(file, name)` (native)
13. `optionList(items, placeholder)` for entity dropdowns
14. No external API calls (except existing license + Drive)
15. Income/Expense forms use type-specific category + suggestion lists; switching type resets category
16. Budget type (`type === "budget"`) is removed — never create new budget entries

---

## 16. Known Bugs / Issues to Fix

- **ActivationPage.jsx line 32**: subtitle says "Your 30-day free trial has ended" but trial is actually **15 days** (`TRIAL_DAYS = 15` in `license.js`)
- **Auth.jsx**: `import React from "react"` is unused (React 19 JSX transform doesn't need it — harmless lint warning)
- **StudentsPage.jsx**: `prevClass` and `nextClass` calculation has a minor logic issue in the `filterIdx + 1 === 0` check (can never be true)

---

## 17. App Startup Flow

1. `App.jsx` loads → `ensureInstallDate()` → `checkLicense()` (synchronous)
2. If `trial_expired` / `expired` / `invalid` → show `ActivationPage`
3. Else → check `lastSchoolId` in localStorage → auto-login if found
4. Login: `DB.ensureDefaultSession(s.id)` → resolve active session → `DB.setSchool(activeId)` → set `school` state
5. After login (1.5s delay): `requestAppPermissions(registerFCMToken)`
6. After login (3s delay): `runAutoBackup()`
7. Logo: base64 converted to blob URL once via `useMemo` to prevent GPU texture corruption

---

## 18. PDF / Print System

- `printPDF(htmlContent, fileName)` — Capacitor: real PDF via `@capgo/capacitor-pdf-generator` → saved to Documents → local notification. Browser: `window.print()`.
- `sharePDF(htmlContent, title)` — Capacitor: PDF to cache → native share sheet. Browser: print dialog.
- `printPage({ schoolName, schoolLogo, title, subtitle, bodyHtml, fileName })` — wraps body in full A4 layout with header/footer → calls `printPDF`
- `buildHtmlDocument(bodyHtml)` — wraps in complete HTML with embedded print CSS
- All reports use `printPage()` or `sharePDF()` with inline `buildPageHtml()` helper

---

## 19. Android-Specific Notes

- `Capacitor.isNativePlatform()` — check before using any Capacitor plugin
- Logo stored as base64 → converted to blob URL in App.jsx to prevent Chromium WebView GPU texture corruption on navigation
- Dashboard component stays permanently mounted (`page-hidden` CSS class) for same reason
- Topbar logo img node never unmounts — uses `display:none` instead
- `@capacitor/haptics` on native; `navigator.vibrate` fallback in browser
- `@capacitor/filesystem` for file save; `Directory.Documents` for user-visible files
- FCM via `@capacitor-firebase/messaging`; token registered to Cloudflare Worker
- Notification channel: `"school_manager_v2"` (high importance)
- Hardware back button: handled in `App.jsx` via `CapApp.addListener("backButton", ...)`

---

## 20. WhatsApp Integration

Contact number: `917981673320` (with country code, no +)
Used in:
- `SideDrawer.jsx` PlanCard — tap to contact/renew
- `Dashboard.jsx` trial/expiring banners
- `ActivationPage.jsx` help link
- `SettingsPage.jsx` LicenseCard help link
- `FeesPage.jsx` StudentFeeDetail — share receipt via WhatsApp

```js
// Pattern used in Dashboard.jsx
const WHATSAPP_NUMBER = "917981673320";
function waLink(text) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}
```

