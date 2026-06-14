# School Manager — Agent Context File

> This file is the single source of truth for any AI agent working on this codebase.
> Reading this file is sufficient to understand the full app — architecture, data model,
> UI patterns, conventions, and module-by-module behaviour. No need to read source files
> to get started; use this file first, then dive into specific files only when making changes.

---

## 1. What This App Is

**School Manager** is a fully offline, mobile-first school administration app.
It runs as a native Android app (via Capacitor) and also works in any modern browser.
There is **zero backend, zero network calls, zero authentication server** — everything
lives in `localStorage` on the device.

Target users: small Indian schools (primary/secondary). Single admin per school.
Language: English. Currency: Indian Rupee (₹).

---

## 2. Tech Stack

| Layer | Technology |
|---|---|
| UI framework | React 19 (functional components + hooks only) |
| Build tool | Vite 6 |
| Mobile wrapper | Capacitor 8 (Android target) |
| Styling | Single custom CSS file (`css/app.css`) — **no Tailwind, no CSS modules, no UI library** |
| Icons | Inline SVG paths only — **no icon library imports** |
| Storage | `localStorage` exclusively via `src/db.js` singleton |
| State | Local `useState` + `tick` integer refresh pattern — no Redux, no Context API, no Zustand |
| Routing | None — single-page, page shown by `page` state string in `App.jsx` |

**App ID:** `com.schoolmanager.app`
**Entry:** `src/main.jsx` → `src/App.jsx`
**Build output:** `dist/`
**Commands:** `npm run dev` (local dev), `npm run build` (production), `npm run sync` (build + cap sync android)

---

## 3. File Structure

```
schoolApp/
├── src/
│   ├── App.jsx                  # Root component, all state, routing, session management
│   ├── main.jsx                 # React entry point
│   ├── db.js                    # ALL localStorage access — single DB singleton
│   ├── utils.js                 # money(), readImage(), optionList()
│   ├── constants.js             # RUPEE, PAGES, PAGE_TITLES, suggestion lists, category lists
│   ├── components/
│   │   ├── Auth.jsx             # Login / register school screen
│   │   ├── Topbar.jsx           # Top navigation bar + session switcher dropdown
│   │   ├── SideDrawer.jsx       # Slide-in navigation drawer
│   │   ├── Dashboard.jsx        # Home screen grid, long-press drag-to-reorder tiles
│   │   ├── SheetHost.jsx        # All bottom sheet / modal forms (central form hub)
│   │   ├── UI.jsx               # Shared UI primitives (see §7)
│   │   └── Icons.jsx            # SVG icon components (BackIcon, SearchSvg, etc.)
│   ├── pages/
│   │   ├── ActivationPage.jsx   # License key entry screen
│   │   ├── ClassesPage.jsx      # Class list + class detail with student sub-list
│   │   ├── StudentsPage.jsx     # Student list + search + swipe-to-filter
│   │   ├── StaffPage.jsx        # Staff list + payroll/teaching stats
│   │   ├── FeesPage.jsx         # Fee collection + per-student fee detail overlay
│   │   ├── ExpensesPage.jsx     # Income/Expense tracking (no budget)
│   │   ├── AttendancePage.jsx   # Mark attendance + calendar view per student
│   │   ├── ExamsPage.jsx        # Exam CRUD + marks entry
│   │   ├── ReportsPage.jsx      # 7 tabbed reports + CSV export + print report card
│   │   ├── HolidaysPage.jsx     # Holiday calendar + list + upcoming holidays
│   │   └── SettingsPage.jsx     # School profile, sessions, password, backup/restore
│   ├── hooks/
│   │   └── useSwipeTabs.js      # Reusable horizontal swipe hook used in FeesPage
│   └── utils/
│       ├── license.js           # License check / trial logic
│       ├── fcm.js               # FCM token registration for push notifications
│       ├── haptics.js           # Haptic feedback utility (navigator.vibrate wrapper)
│       ├── autoBackup.js        # Daily auto-backup to device Documents
│       └── googleDrive.js       # Google Drive OAuth + backup upload
├── css/
│   └── app.css                  # All styles — single file, ~1900+ lines
├── cloudflare/worker/           # License activation Cloudflare Worker (separate deploy)
├── firebase/                    # Firebase functions stub (unused in current build)
├── public/img/logo.png
├── index.html
├── vite.config.js
├── capacitor.config.json
└── package.json
```

---

## 4. Data Architecture — `src/db.js`

### Core pattern

`db.js` exports a single IIFE singleton `DB`. **All reads and writes go through DB methods — never access `localStorage` directly anywhere else.**

```js
import { DB } from "../db.js";
```

### School context

```js
DB.setSchool(id)      // sets active namespace — MUST be called before any data read/write
DB.getSchoolId()      // returns current active namespace id
```

### Key namespacing

Every data key is prefixed: `{activeId}_{tableName}`.
`activeId` is either the **school's own id** (default session) or a **session id** (non-default session).
Switching sessions just changes which prefix DB uses — all data is isolated per session.

### Tables (localStorage keys after prefix)

| Key | Shape | Description |
|---|---|---|
| `classes` | `[{ id, name, section, displayName }]` | School classes |
| `students` | `[{ id, classId, name, rollNo, pen, gender, bloodGroup, dob, admissionDate, aadhaar, fatherName, fatherMobile, motherName, motherMobile, guardianName, guardianMobile, socialCategory, minority, disability, bpl, scholarship, medium, address, photo }]` | `photo` is base64 JPEG ≤300×300 |
| `staff` | `[{ id, name, staffType, designation, salary, mobile, email, qualification, joinDate, aadhaar, bankAccount, address }]` | `staffType`: "Teaching" \| "Non-Teaching" |
| `feeStructure` | `[{ id, classId, feeType, label, amount }]` | What a class owes — defines the fee structure |
| `fees` | `[{ id, studentId, structureId, label, feeType, totalAmount, paidAmount, date, receiptNo, paymentMode }]` | Actual payment records |
| `concessions` | `[{ id, studentId, label, amount, note }]` | Per-student fee discounts/concessions |
| `expenses` | `[{ id, type, title, category, amount, date, paymentMode, vendor, receiptNo, note }]` | `type`: "expense" \| "income" only (budget removed) |
| `attendance` | `[{ classId, date, records: [{ studentId, status }] }]` | One doc per class+date. `status`: "P" / "A" / "L" |
| `staffAttendance` | `[{ date, records: [{ staffId, status }] }]` | One doc per date |
| `exams` | `[{ id, classId, name, type, maxMark, passMark, subjects: [] }]` | `type`: "Unit Test" \| "Half Yearly" \| "Annual" |
| `marks` | `[{ id, studentId, examId, subject, obtained }]` | Individual subject marks |
| `holidays` | `[{ id, name, startDate, endDate, type, note }]` | `type`: National/Regional/State/School/Other. Legacy records may have `date` instead of `startDate`/`endDate` — always normalise with `normalise(h)` in HolidaysPage |
| `dashboardOrder` | `["classes","students",...]` | Ordered array of page IDs for dashboard tile grid |

### Global tables (no school prefix)

| Key | Shape | Description |
|---|---|---|
| `schools` | `[{ id, name, username, password, logo }]` | All registered schools |
| `sessions` | `[{ id, schoolId, name, isDefault, startDate, endDate }]` | Academic sessions per school |
| `activeSession` | `{ [schoolId]: sessionId }` | Which session is active per school |

### Key DB methods

```js
// Classes
DB.getClasses()
DB.getClassById(id)
DB.addClass(data)
DB.updateClass(id, data)
DB.deleteClass(id)             // cascades: students, feeStructure, attendance, exams, marks

// Students
DB.getStudents()
DB.getStudentById(id)
DB.getStudentsByClass(classId)
DB.addStudent(data)
DB.updateStudent(id, data)
DB.deleteStudent(id)           // cascades: fees, concessions, marks

// Staff
DB.getStaff()
DB.getStaffById(id)
DB.addStaff(data)
DB.updateStaff(id, data)
DB.deleteStaff(id)

// Fee structure
DB.getFeeStructureByClass(classId)
DB.addFeeStructure(data)
DB.updateFeeStructure(id, data)
DB.deleteFeeStructure(id)

// Fee collection
DB.getFeesByStudent(studentId)
DB.addFee(data)
DB.deleteFee(id)

// Concessions / discounts
DB.getConcessions()
DB.getConcessionsByStudent(studentId)
DB.addConcession(data)         // data: { studentId, label, amount, note }
DB.updateConcession(id, data)
DB.deleteConcession(id)

// Expenses / income
DB.getExpenses()
DB.getExpenseById(id)
DB.addExpense(data)
DB.updateExpense(id, data)
DB.deleteExpense(id)

// Attendance
DB.getAttByClassDate(classId, date)       // returns single record or null
DB.getAttByClassMonth(classId, month)     // month = "YYYY-MM", returns array
DB.saveAttendance(classId, date, records) // upsert

DB.getStaffAttByDate(date)
DB.saveStaffAttendance(date, records)     // upsert

// Exams & marks
DB.getExams()
DB.getExamsByClass(classId)
DB.getExamById(id)
DB.addExam(data)
DB.updateExam(id, data)
DB.deleteExam(id)              // cascades: marks
DB.copyExam(examId, targetClassId)
DB.getMarksByStudentExam(studentId, examId)
DB.saveMark(data)              // upsert by studentId+examId+subject
DB.deleteMark(id)

// Holidays
DB.getHolidays()
DB.addHoliday(data)
DB.updateHoliday(id, data)
DB.deleteHoliday(id)

// Academic sessions
DB.getSessions()
DB.addSession({ schoolId, name, startDate, endDate })
DB.updateSession(id, data)
DB.deleteSession(id)                          // cleans up all session-scoped data keys
DB.setActiveSession(schoolId, sessionId)
DB.getActiveSessionId(schoolId)
DB.getSessionsBySchool(schoolId)
DB.copySessionData(fromSessionId, toSessionId) // copies: classes, students, staff, feeStructure
DB.ensureDefaultSession(schoolId)             // call on login; creates default session record

// Utilities
DB.uid()                        // collision-resistant id
DB.today()                      // "YYYY-MM-DD"
DB.fmtDate("YYYY-MM-DD")       // "DD/MM/YYYY"
DB.thisMonth()                  // "YYYY-MM"
DB.getGrade(pct)                // { g: "A+", cls: "badge-green" }
DB.exportBackup()               // full JSON snapshot
DB.importBackup(json)           // restore from JSON
DB.getDashboardOrder()
DB.saveDashboardOrder(order)
```

---

## 5. State & Refresh Pattern

No global state store. State flows from `App.jsx`:

```
App.jsx
  tick           — integer, incremented by refresh()
  school         — current school object
  activeSession  — current session/namespace id
  page           — current page string
  sheet          — current bottom sheet descriptor or null
  confirm        — confirm dialog state or null
  toast          — toast message string
```

`refresh()` = `setTick(v => v + 1)`. Pages re-read from DB inside `useMemo(..., [tick])`.

```js
// Pattern used in every page:
const students = useMemo(() => DB.getStudents(), [tick]);
```

After any DB mutation → call `refresh()` → tick increments → all useMemo hooks re-run.

---

## 6. Navigation & Routing

No router library. Navigation is a `page` string in `App.jsx`.

```js
navigateTo("fees")       // sets page state
navigateTo("dashboard")  // goes home
```

`pageProps` passed to all pages:
```js
{ tick, refresh, toast: notify, openSheet: setSheet, askConfirm }
```

> **Note:** Some pages only destructure the props they actually use. Pages where delete
> has moved fully into the edit sheet (StudentsPage, StaffPage) only need `tick` and
> `openSheet` from pageProps.

Android hardware back button priority (App.jsx): close confirm → close sheet → close drawer → go to dashboard → exit (double press).

---

## 7. UI Component Library — `src/components/UI.jsx`

All reusable UI primitives. **Never use raw HTML inputs/selects — use these.**

| Component | Props | Use for |
|---|---|---|
| `<Section title>` | `title`, `children` | Page section header with right-side action slot |
| `<Input>` | `label`, `value`, `onChange`, `type`, `placeholder` | Text/number/date/email inputs. `onChange` receives value string (not event) |
| `<Field label>` | `label`, `children` | Label wrapper for custom inputs |
| `<Select>` | `value`, `onChange`, `options: [{value, label}]` | Custom dropdown. `onChange` receives value string |
| `<SuggestInput>` | `label`, `value`, `onChange`, `suggestions`, `placeholder` | Text input with autocomplete dropdown |
| `<TwoSelects>` | `aLabel,aValue,aSet,aOptions, bLabel,bValue,bSet,bOptions` | Two selects in a 2-column grid |
| `<ImageUpload>` | `image`, `label`, `onChange`, `round` | Photo upload with preview |
| `<StatCard>` | `label`, `value`, `cls` | Coloured stat box. `cls`: "green" / "orange" / "red" / "" |
| `<ListItem>` | `avatar`, `title`, `sub`, `extra`, `actions`, `onClick` | Standard list row |
| `<AttRow>` | `avatar`, `name`, `sub`, `status`, `setStatus` | Attendance row with P/A/L toggle |
| `<Empty>` | `title`, `sub`, `icon` | Empty state. `icon` is SVG path `d` string |
| `<PrereqBanner>` | `message`, `action`, `onAction` | Orange prerequisite warning banner |
| `<RptTable>` | `headers`, `rows` | Report table |
| `<Search>` | `value`, `onChange`, `placeholder` | Search bar |
| `<ConfirmDialog>` | `title`, `message`, `onConfirm`, `onCancel` | Destructive action confirm |
| `<Toast>` | `message` | Bottom toast notification |
| `<DetailCell>` | `label`, `value` | Key-value cell for profile views |

**`<Select>` options format:**
```js
[{ value: "someId", label: "Display Name" }]
// Helper for entity arrays:
optionList(DB.getClasses(), "-- Select Class --")
```

**`.icon-btn` pattern** — used on list item actions instead of text buttons:
```jsx
<button className="icon-btn" title="Edit" onClick={...}>
  <svg ...>...</svg>
</button>
// Danger variant:
<button className="icon-btn icon-btn-danger" ...>
```

---

## 8. Bottom Sheet System — `src/components/SheetHost.jsx`

All create/edit forms open as bottom sheets controlled by `sheet` state in `App.jsx`.

```js
openSheet({ type: "student" })                         // add new
openSheet({ type: "student", item: studentObj })       // edit existing
openSheet({ type: "feeCollect", prefill: { classId, studentId } })
openSheet({ type: "concession", prefill: { studentId, studentName } })
openSheet({ type: "concession", item: concessionObj, prefill: { studentId, studentName } })
```

**Available sheet types:**

| type | Title | Notes |
|---|---|---|
| `class` | Add / Edit Class | Edit mode includes "Delete Class" button at bottom |
| `student` | Add / Edit Student | Edit mode includes "Delete Student" button at bottom |
| `studentProfile` | Student Profile | Read-only detail view |
| `staff` | Add / Edit Staff | Edit mode includes "Delete Staff" button at bottom |
| `staffProfile` | Staff Profile | Read-only detail view |
| `feeStructure` | Fee Structure | Manage fee items per class + copy to another class |
| `feeCollect` | Collect Fee | Record payment; uses `prefill.classId` + `prefill.studentId` |
| `concession` | Add / Edit Concession | Per-student fee discount with label, amount, note |
| `expense` | Add / Edit Expense | `entryType`: "income" or "expense" (no budget type) |
| `examCreate` | Create Exam | Class + name + subjects + marks config |
| `examCopy` | Copy Exam | Copies exam structure to another class |
| `marks` | Enter Marks | Per-student marks entry |
| `viewMarks` | View Marks | Read-only marks summary |

**Delete-in-edit pattern:** For `class`, `student`, `staff` — the "Delete" danger button appears at the bottom of the edit form only when `sheet.item` exists. The delete calls `askConfirm` then closes the sheet on success. Pages no longer have inline delete buttons on list rows.

`SheetHost` receives: `{ sheet, close, refresh, toast, openSheet, askConfirm }`.

---

## 9. Module Breakdown

### Dashboard (`src/components/Dashboard.jsx`)
- Welcome card with school name, logo, current date
- 2-column grid of module tiles (10 tiles)
- Long-press (400ms) activates drag-to-reorder; order persisted to `dashboardOrder`

### Classes (`ClassesPage`)
Two views: **List** (all class cards) and **Detail** (students inside one class).

**List view:**
- Each class card has a pencil `icon-btn` to open the edit sheet + a › arrow to enter the class
- Delete is inside the ClassForm edit sheet (not on the card)

**Detail view:**
- Header: back button, class name/count, "+ Add Student" button, pencil `icon-btn` for class edit
- Swipeable pill tabs when multiple classes exist
- Student rows have pencil `icon-btn` only — delete is inside StudentForm

### Students (`StudentsPage`)
- Search by name, roll number, or PEN
- Class filter chips + swipe gesture to switch class filter
- Each student row: pencil `icon-btn` → opens StudentForm (edit + delete inside)
- Tap row body → opens read-only studentProfile sheet
- Props used: `tick`, `openSheet` only (delete is in SheetHost)

### Staff (`StaffPage`)
Stats layout (two rows):
- Row 1: Total Staff | Payroll / mo  (full size `.stat-grid`)
- Row 2: Teaching | Non-Teaching     (smaller `.stat-grid.sm`)

- Each staff row: pencil `icon-btn` → opens StaffForm (edit + delete inside)
- Props used: `tick`, `openSheet` only

### Fees (`FeesPage`)
- Class chip selector + swipe between classes
- Each student shows pending / paid status
- Tap student → inline `StudentFeeDetail` overlay (not a sheet):
  - Fee structure breakdown with paid/pending per line item
  - **Concessions/Discounts section**: lists applied discounts, "+ Add" button opens `concession` sheet
  - All fee totals are **discount-aware**: `netOwed = gross − totalDiscount`
  - Green banner shown when any concession is active
  - Fee structure card shows Gross Total → − Discount → Net Payable when discount > 0
  - Payment history (deletable)
  - "Collect Fee" button → opens `feeCollect` sheet
- Overall stats (Collected / Pending) also account for concessions across all students

### Expenses (`ExpensesPage`)
- Two entry types only: **Income** and **Expense** (budget type removed)
- Two prominent action buttons: "+ Income" and "− Expense"
- Filter by month + combined income/expense category dropdown
- Legacy `budget` type entries are silently excluded from display
- "Source / Party" label for income entries, "Party" for expense entries
- Category dropdowns are **type-specific**: income uses `INCOME_CATEGORIES`, expense uses `EXPENSE_CATEGORIES`
- Title suggestions also type-specific: `INCOME_TITLE_SUGGESTIONS` vs `EXPENSE_TITLE_SUGGESTIONS`

### Attendance (`AttendancePage`)
Three tabs:

**Mark tab:** Select date + class → toggle P/A/L per student. Bulk "All P" / "All A" buttons.

**Calendar View tab:** Select class → select student → month grid coloured by status.
Monthly stats: Present / Absent / Late counts + total days marked.

**Staff tab:** Same mark pattern for staff list, one record per date.

Status codes: `"P"` = Present (IN), `"A"` = Absent, `"L"` = Late/Out — stored internally, displayed as IN/AB/OUT.

### Exams & Marks (`ExamsPage`)
- Each exam card: "Enter Marks" button (primary), "Copy" button (ghost), trash `icon-btn-danger` for delete
- Delete triggers `askConfirm` directly on the page (no edit sheet for exams)
- Create/copy via SheetHost sheets

### Reports (`ReportsPage`)
Seven tabs, each with CSV export:

| Tab | Description |
|---|---|
| Students | Student directory, filterable by class |
| Staff | Staff directory |
| Fees | Fee collection records, date range filter |
| Expenses | Income/expense entries by month |
| Pending | Students with outstanding balance, sorted by amount |
| Attendance | Per-student P/A/L counts + % for a class+month |
| Results | Ranked results with grade badges + printable report card |

Print report card: builds HTML into `#printArea` → `window.print()`.

### Holidays (`HolidaysPage`)
- Calendar: month grid with holiday days highlighted by type colour
- Upcoming Holidays: next 5 with countdown badge
- Full list: search + type filter chips, grouped by month
- Edit pencil `icon-btn` on each holiday row → opens inline HolidayForm (replaces old Edit+Del buttons)
- HolidayForm includes "Delete Holiday" button at bottom when editing
- Import National: offline-bundled 2024–2026 Indian national holidays

### Settings (`SettingsPage`)
Sections (top to bottom):
1. **Academic Sessions** — see §10
2. School Profile (name + logo)
3. Change Password
4. Data Backup & Restore (export/import JSON + auto-backup + Google Drive)
5. Danger Zone (delete all school data)

---

## 10. Academic Sessions

Sessions allow year-by-year data isolation (e.g. "2024-25", "2025-26").

**How it works:**
- Each session has a unique `id`; when active, `DB.setSchool(sessionId)` is called so all reads/writes use `{sessionId}_{table}` keys
- Default session: `id === schoolId` — maps to the school's original data (`{schoolId}_{table}`)
- `sessions` and `activeSession` are global (no school prefix)

**Default session:**
- Always exists (created by `DB.ensureDefaultSession(schoolId)` at login)
- Marked `isDefault: true`
- Cannot be deleted
- Label: "DEFAULT" badge in the sessions list

**Session UI in Settings:**

Each session row shows:
- Name + active/default badges
- Date range (or "Original school data" for default)
- **Switch** button (for non-active sessions)
- **⎘ Copy** button (for non-default sessions) — copies classes/students/staff/feeStructure from Default into that session, with an inline confirmation panel that expands below the row
- **Del** button (for non-default sessions)

**Copy from Default flow:**
1. Click "⎘ Copy" on a non-default session → inline confirmation panel expands
2. Panel shows a warning: overwrites classes/students/staff/feeStructure in the target session
3. "Yes, Copy" → calls `DB.copySessionData(defaultSession.id, targetSession.id)`
4. Payments, attendance, marks are NOT affected

**New session form:**
- Name + start date + end date (required)
- "Copy Data From" selector — can pick any session including Default
- Copies: classes, students, staff, feeStructure — NOT fees, attendance, marks, expenses

**Topbar session switcher:**
- Shown only when `sessions.length >= 2`
- Active session has blue dot + "Active" label

---

## 11. CSS Architecture — `css/app.css`

Single file. No CSS modules, no scoped styles.

### CSS variables (`:root`)
```css
--primary: #1565c0
--primary-dark: #0d47a1
--primary-light: #e3f2fd
--success: #2e7d32
--success-light: #e8f5e9
--danger: #c62828
--danger-light: #ffebee
--warning: #e65100
--warning-light: #fff3e0
--bg: #f0f4ff
--surface: #ffffff
--text: #1a1a2e
--text-2: #5a6074
--text-3: #9aa0b4
--border: #e2e8f0
--radius: 14px
--topbar-height: 64px
```

### Key class names

| Class | Purpose |
|---|---|
| `.card` | White surface card |
| `.card-flat` | No shadow, grey bg |
| `.list-item` | Standard list row |
| `.stat-grid` | 2-col stat card grid |
| `.stat-grid.sm` | Smaller variant — reduced padding + font size |
| `.stat-card` | Stat box with coloured top stripe |
| `.stat-card.green/.orange/.red` | Colour variants |
| `.btn` | Base button (full width) |
| `.btn-primary/.btn-danger/.btn-outline/.btn-ghost/.btn-success` | Colour variants |
| `.btn-sm` | Smaller, auto-width button |
| `.btn-xs` | Smallest button |
| `.icon-btn` | 30×30 icon-only button (pencil edit) |
| `.icon-btn-danger` | Red variant of icon-btn (trash delete) |
| `.badge` | Inline pill label |
| `.badge-blue/.green/.orange/.red/.gray` | Badge colours |
| `.chip` / `.chip.active` | Filter chip |
| `.chip-row` | Horizontal scrolling chip container |
| `.tab-row` / `.tab-btn` / `.tab-btn.active` | Tab navigation |
| `.section-header` / `.section-title` | Section header row |
| `.search-wrap` / `.search-input` | Search bar |
| `.form-group` / `.form-control` | Input field wrapper + input style |
| `.overlay.active` | Full-screen dimmed overlay |
| `.sheet` | Bottom sheet panel |
| `.sheet-header/.sheet-title/.sheet-close/.sheet-handle` | Sheet sub-elements |
| `.avatar` | Circular avatar (44×44) |
| `.att-btn.P/.A/.L` | Green/Red/Orange attendance toggles |
| `.qa-grid` / `.qa-btn` | Dashboard tile grid + tile button |
| `.icon-btn` | Small 30×30 bordered icon button |
| `.exp-toggle-row` / `.exp-toggle-btn.income` / `.exp-toggle-btn.expense` | Income/Expense add buttons |
| `.class-card` / `.class-card-left` / `.class-card-actions` | Class list card |
| `.class-tabs-wrap` / `.class-tab-pill` | Class swipe tabs in detail view |
| `.class-detail-header` / `.class-detail-actions` | Class detail top section |
| `.prereq-banner` | Orange prerequisite warning |
| `.welcome-card` | Dashboard gradient hero card |
| `.progress-track` / `.progress-fill` | Progress bar |
| `.flex-between` / `.flex` / `.flex-center` | Layout helpers |
| `.gap-8` / `.gap-12` | Gap helpers |
| `.text-sm` / `.text-xs` / `.text-muted` / `.font-bold` | Typography helpers |
| `.mt-8` / `.mt-12` / `.mb-8` | Margin helpers |
| `#toast.show` | Visible toast notification |

---

## 12. Constants — `src/constants.js`

```js
RUPEE                    // "₹"
ACTIVATION_URL           // Cloudflare Worker license URL
GOOGLE_CLIENT_ID         // Google OAuth client ID
PAGES                    // ordered array of page ids
PAGE_TITLES              // { pageId: "Display Name" }
HOLIDAY_TYPES            // ["National","Regional","State","School","Other"]
FEE_TYPES                // ["Monthly Fee","Term Fee",...]
EXPENSE_CATEGORIES       // expense-specific categories (Salary, Rent, etc.)
INCOME_CATEGORIES        // income-specific categories (Tuition Fee, Admission Fee, etc.)
PAYMENT_MODES            // ["Cash","UPI","Bank Transfer","Cheque","Card"]

// Suggestion lists (for SuggestInput autocomplete)
CLASS_NAME_SUGGESTIONS
SECTION_SUGGESTIONS
SUBJECT_SUGGESTIONS
EXAM_NAME_SUGGESTIONS
FEE_LABEL_SUGGESTIONS
DESIGNATION_SUGGESTIONS
QUALIFICATION_SUGGESTIONS
MEDIUM_SUGGESTIONS
VENDOR_SUGGESTIONS
EXPENSE_TITLE_SUGGESTIONS   // expense-specific title suggestions
INCOME_TITLE_SUGGESTIONS    // income-specific title suggestions
```

---

## 13. Coding Conventions

1. **All data access via `DB.*`** — never `localStorage` directly.
2. **`useMemo(..., [tick])` for all DB reads in pages** — this is the reactivity mechanism.
3. **`refresh()` after every mutation** — always call after `DB.add*/update*/delete*`.
4. **`toast(message)` for user feedback** — success, errors, validation.
5. **`askConfirm(title, message, fn)` for destructive actions** — all deletes must confirm first.
6. **`openSheet({ type, ...options })` for forms** — never render forms inline on the page (except HolidaysPage which has its own inline form as an established exception).
7. **Delete lives in the edit sheet** — list items show only a pencil `icon-btn`. Deletes are triggered from inside the edit form (SheetHost) not from the list row. Exceptions: ExamsPage (delete is trash icon on card) and HolidaysPage (delete is inside inline edit form).
8. **Functional components only** — no class components.
9. **Date format in storage:** always `"YYYY-MM-DD"`. Use `DB.today()` for today.
10. **IDs:** always `DB.uid()`.
11. **Money display:** always `money(value)` from `utils.js` — renders `₹1,23,456`.
12. **Image storage:** always compress via `readImage(file)` — base64 JPEG ≤300×300.
13. **`optionList(items, placeholder)`** — builds `[{value, label}]` from DB entity arrays.
14. **Cascade deletes:** `DB.deleteClass` cascades students/fees/concessions/attendance/exams/marks. `DB.deleteStudent` cascades fees/concessions/marks. Always check `db.js` before implementing delete logic.
15. **No external API calls** — 100% offline. Never add `fetch()`, `axios`, or network requests (except the existing Cloudflare license check and Google Drive OAuth, which are already in place).
16. **Type-aware forms:** Income and Expense forms use separate category and title suggestion lists. Switching type in the form resets category to the appropriate default.

---

## 14. Auth Flow

1. App loads → checks `localStorage.getItem("lastSchoolId")`
2. Found → auto-login (skip login screen)
3. Not found → show `AuthScreen` (Login or Register)
4. On login → `DB.ensureDefaultSession(schoolId)` → resolve active session → `DB.setSchool(activeSessionId)` → set `school` state
5. Logout → `DB.setSchool(null)` → clear state → show AuthScreen
6. No JWT, no cookies — password checked locally against `school.password`

---

## 15. Session Flow

When no sessions exist (fresh school):
- `DB.setSchool(school.id)` → all data under `{schoolId}_*`

When sessions exist:
- `DB.setSchool(sessionId)` → all data under `{sessionId}_*`
- Default session `id === schoolId` → reads existing `{schoolId}_*` data (zero migration)
- Session switcher in topbar appears only when `sessions.length >= 2`

Creating a new session:
1. Settings → Academic Sessions → "+ New Session" → fill name/dates → optionally copy from any session
2. Switch to it — all modules now read/write to the new isolated namespace

Copying from Default into an existing session:
1. Settings → Academic Sessions → click "⎘ Copy" on a non-default session row
2. Inline confirmation panel appears → "Yes, Copy"
3. Copies classes, students, staff, feeStructure from Default → target session

---

## 16. Common Patterns for Making Changes

### Add a new field to an existing entity
1. Add to form state in `SheetHost.jsx` (relevant Form component)
2. Add `<Input>` or `<Field>` in the form JSX
3. Include in the `data` object passed to `DB.add*/update*`
4. If it should appear in the profile, add to `FIELDS` array in the Profile component
5. No DB migration needed — localStorage stores plain objects

### Add a new page/module
1. Create `src/pages/NewPage.jsx`
2. Add page id to `PAGES` and `PAGE_TITLES` in `constants.js`
3. Add icon/item to `SideDrawer.jsx`
4. Add tile to `DEFAULT_ITEMS` in `Dashboard.jsx`
5. Add `{page === "newpage" && <NewPage {...pageProps} />}` in `App.jsx`

### Add a new sheet type
1. Write `function XxxForm({ sheet, close, refresh, toast, askConfirm }) {}` in `SheetHost.jsx`
2. Add title to `autoTitles` or `staticTitles` in SheetHost
3. Add `{sheet.type === "xxx" && <XxxForm {...props} />}` in SheetHost render
4. For edit sheets: include a "Delete Xxx" danger button at the bottom when `sheet.item` exists

### Add a new report tab
1. Write a sub-component in `ReportsPage.jsx`
2. Add tab id to `TABS` array
3. Add render branch `{tab === "newtab" && <NewReport ... />}`

---

## 17. Known Constraints

- **localStorage limit:** ~5MB. Student photos are the main risk — kept ≤300×300 via `readImage()`.
- **No undo:** Deletes are permanent. Confirm dialog is the only safeguard.
- **Single user:** No multi-user, no roles, no permissions.
- **No sync:** Backup/restore (JSON export/import) is the only data transfer mechanism.
- **Single currency:** INR (₹) hardcoded.
- **Android-first:** Hardware back button handled. iOS not officially tested.
- **No dark mode:** CSS uses fixed colours.
- **Attendance `"L"`** = Late / Half-day / Out early — displayed as "OUT" in UI.
- **Budget type removed:** `expenses` records with `type === "budget"` may still exist in storage from old data but are silently excluded from all display and calculations. Do not add new budget entries.
- **Concession math:** `netOwed = max(0, grossOwed − totalDiscount)`. Pending/advance are calculated at render time — no stored balance field.
