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
| Icons | `react-icons/fi` (Feather) + `react-icons/md` (Material) via `src/components/Icons.jsx` |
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
│   ├── App.jsx                  # Root component, all state, routing logic, session management
│   ├── main.jsx                 # React entry point
│   ├── db.js                    # ALL localStorage access — single DB singleton
│   ├── utils.js                 # money(), readImage(), optionList()
│   ├── constants.js             # RUPEE, PAGES, PAGE_TITLES, HOLIDAY_TYPES, FEE_TYPES, EXPENSE_CATEGORIES, PAYMENT_MODES
│   ├── components/
│   │   ├── Auth.jsx             # Login / register school screen
│   │   ├── Topbar.jsx           # Top navigation bar + session switcher dropdown
│   │   ├── SideDrawer.jsx       # Slide-in navigation drawer (right side)
│   │   ├── Dashboard.jsx        # Home screen grid, long-press drag-to-reorder tiles
│   │   ├── SheetHost.jsx        # All bottom sheet / modal forms (central form hub)
│   │   ├── UI.jsx               # Shared UI primitives (see §7)
│   │   └── Icons.jsx            # All icon exports wrapping react-icons
│   └── pages/
│       ├── ClassesPage.jsx      # Class CRUD
│       ├── StudentsPage.jsx     # Student CRUD + search + profile view
│       ├── StaffPage.jsx        # Staff CRUD + payroll stats
│       ├── FeesPage.jsx         # Fee collection + student fee detail overlay
│       ├── ExpensesPage.jsx     # Expense/Income/Budget tracking
│       ├── AttendancePage.jsx   # Mark attendance + calendar view per student
│       ├── ExamsPage.jsx        # Exam CRUD + marks entry
│       ├── ReportsPage.jsx      # 7 tabbed reports + CSV export + print report card
│       ├── HolidaysPage.jsx     # Holiday calendar + list + upcoming holidays
│       └── SettingsPage.jsx     # School profile, sessions, password, backup/restore
├── css/
│   └── app.css                  # All styles — single file, ~1700 lines
├── public/
│   └── img/logo.png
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
`activeId` is either the **school's own id** (default/legacy) or a **session id** (when using academic sessions).
This means switching sessions just changes which prefix DB uses — all data is isolated.

### Tables (localStorage keys after prefix)

| Key | Shape | Description |
|---|---|---|
| `classes` | `[{ id, name, section, displayName }]` | School classes |
| `students` | `[{ id, classId, name, rollNo, pen, gender, bloodGroup, dob, admissionDate, aadhaar, fatherName, fatherMobile, motherName, motherMobile, guardianName, guardianMobile, socialCategory, minority, disability, bpl, scholarship, medium, address, photo }]` | `photo` is base64 JPEG, max 300×300 |
| `staff` | `[{ id, name, staffType, designation, salary, mobile, email, qualification, joinDate, aadhaar, bankAccount, address }]` | `staffType`: "Teaching" or "Non-Teaching" |
| `feeStructure` | `[{ id, classId, feeType, label, amount }]` | What a class owes — defines the structure |
| `fees` | `[{ id, studentId, structureId, label, feeType, totalAmount, paidAmount, date, receiptNo, paymentMode }]` | Actual payment records |
| `expenses` | `[{ id, type, title, category, amount, date, paymentMode, vendor, receiptNo, note }]` | `type`: "expense" \| "income" \| "budget" |
| `attendance` | `[{ classId, date, records: [{ studentId, status }] }]` | One doc per class+date. `status`: "P" (IN), "A" (AB), "L" (OUT) |
| `staffAttendance` | `[{ date, records: [{ staffId, status }] }]` | One doc per date |
| `exams` | `[{ id, classId, name, type, maxMark, passMark, subjects: [] }]` | `type`: "Unit Test" \| "Half Yearly" \| "Annual" |
| `marks` | `[{ id, studentId, examId, subject, obtained }]` | Individual subject marks |
| `holidays` | `[{ id, name, startDate, endDate, type, note }]` | `type`: National/Regional/State/School/Other. Legacy records may have `date` instead of `startDate`/`endDate` — always normalise with `normalise(h)` in HolidaysPage |
| `dashboardOrder` | `["classes","students",...]` | Ordered array of page IDs for dashboard tile grid |

### Global tables (no school prefix)

| Key | Shape | Description |
|---|---|---|
| `schools` | `[{ id, name, username, password, logo }]` | All registered schools |
| `sessions` | `[{ id, schoolId, name, startDate, endDate }]` | Academic sessions |
| `activeSession` | `{ [schoolId]: sessionId }` | Which session is active per school |

### Key DB methods

```js
// CRUD pattern — all tables follow same add/update/delete/get pattern
DB.getClasses()                          // returns array
DB.getClassById(id)                      // returns object or null
DB.addClass(data)                        // returns new object with uid
DB.updateClass(id, data)                 // partial merge
DB.deleteClass(id)                       // cascades: students, feeStructure, attendance, exams, marks

DB.getStudents()
DB.getStudentsByClass(classId)
DB.addStudent(data)
DB.updateStudent(id, data)
DB.deleteStudent(id)                     // cascades: fees, marks

DB.getFeeStructureByClass(classId)
DB.addFeeStructure(data)
DB.updateFeeStructure(id, data)
DB.deleteFeeStructure(id)

DB.getFeesByStudent(studentId)
DB.addFee(data)
DB.deleteFee(id)

DB.getAttByClassDate(classId, date)      // returns single record or null
DB.getAttByClassMonth(classId, month)    // month = "YYYY-MM", returns array
DB.saveAttendance(classId, date, records) // upsert

DB.getStaffAttByDate(date)
DB.saveStaffAttendance(date, records)    // upsert

DB.getExamsByClass(classId)
DB.copyExam(examId, targetClassId)       // copies exam definition to another class
DB.getMarksByStudentExam(studentId, examId)
DB.saveMark(data)                        // upsert by studentId+examId+subject

DB.getHolidays()
DB.addHoliday(data)
DB.updateHoliday(id, data)
DB.deleteHoliday(id)

// Academic sessions
DB.getSessions()                         // global
DB.addSession({ schoolId, name, startDate, endDate })
DB.updateSession(id, data)
DB.deleteSession(id)                     // also cleans up all session-scoped data keys
DB.setActiveSession(schoolId, sessionId) // persists to global activeSession map
DB.getActiveSessionId(schoolId)
DB.getSessionsBySchool(schoolId)
DB.copySessionData(fromSessionId, toSessionId) // copies classes, students, staff, feeStructure only

// Utilities
DB.uid()                                 // generates collision-resistant id
DB.today()                               // returns "YYYY-MM-DD"
DB.fmtDate("YYYY-MM-DD")                // returns "DD/MM/YYYY"
DB.thisMonth()                           // returns "YYYY-MM"
DB.getGrade(pct)                         // returns { g: "A+", cls: "badge-green" }
DB.exportBackup()                        // returns full JSON object
DB.importBackup(json)                    // restores from JSON
DB.getDashboardOrder()
DB.saveDashboardOrder(order)
```

---

## 5. State & Refresh Pattern

**There is no global state store.** State flows like this:

```
App.jsx
  └── tick (integer, incremented by refresh())
  └── school (current school object)
  └── activeSession (current session/namespace id)
  └── page (current page string)
  └── sheet (current bottom sheet descriptor or null)
  └── confirm (confirm dialog state or null)
  └── toast (toast message string)
```

`refresh()` = `setTick(v => v + 1)`. Every page receives `tick` as a prop.
Pages re-read from DB inside `useMemo(..., [tick])` — this is the reactivity mechanism.

```js
// Pattern used in every page:
const students = useMemo(() => DB.getStudents(), [tick]);
```

When a page mutates data (add/update/delete), it calls `refresh()` which increments `tick`,
which triggers all `useMemo` hooks that depend on `tick` to re-compute from localStorage.

---

## 6. Navigation & Routing

No router library. Navigation is a `page` string in `App.jsx`.

```js
navigateTo("fees")    // sets page state → shows FeesPage
navigateTo("dashboard") // goes home
```

Pages rendered in `App.jsx` with `{page === "fees" && <FeesPage {...pageProps} />}`.

`pageProps` passed to all pages:
```js
{ tick, refresh, toast: notify, openSheet: setSheet, askConfirm }
```

Back button (Android hardware) is handled in `App.jsx` via `@capacitor/app` listener.
Priority: close confirm → close sheet → close drawer → go to dashboard → exit app (double press).

---

## 7. UI Component Library — `src/components/UI.jsx`

All reusable UI primitives live here. **Never use raw HTML inputs/selects — use these.**

| Component | Props | Use for |
|---|---|---|
| `<Section title>` | `title`, `children` | Page section header with right-side action slot |
| `<Input>` | `label`, `value`, `onChange`, `type`, `placeholder` | All text/number/date/email inputs. `onChange` receives the value string directly (not the event) |
| `<Field label>` | `label`, `children` | Label wrapper for custom inputs |
| `<Select>` | `value`, `onChange`, `options: [{value, label}]` | Custom dropdown (not native `<select>`). `onChange` receives value string |
| `<TwoSelects>` | `aLabel,aValue,aSet,aOptions, bLabel,bValue,bSet,bOptions` | Two selects in a 2-column grid |
| `<ImageUpload>` | `image`, `label`, `onChange`, `round` | Photo upload with preview |
| `<StatCard>` | `label`, `value`, `cls` | Coloured stat box. `cls`: "green", "orange", "red", "" |
| `<ListItem>` | `avatar`, `title`, `sub`, `extra`, `actions` | Standard list row |
| `<AttRow>` | `avatar`, `name`, `sub`, `status`, `setStatus` | Attendance row with IN/AB/OUT toggle buttons |
| `<Empty>` | `title`, `sub`, `icon` | Empty state. `icon` is SVG path `d` string |
| `<PrereqBanner>` | `message`, `action`, `onAction` | Orange warning banner for missing prerequisites |
| `<RptTable>` | `headers`, `rows` | Report table |
| `<Search>` | `value`, `onChange`, `placeholder` | Search bar |
| `<ConfirmDialog>` | `title`, `message`, `onConfirm`, `onCancel` | Destructive action confirm |
| `<Toast>` | `message` | Bottom toast notification |
| `<DetailCell>` | `label`, `value` | Key-value cell for profile views |
| `<Section>` | `title`, `children` | Section header row |

**`<Select>` options format:**
```js
// Always this shape:
[{ value: "someId", label: "Display Name" }]

// Helper from utils.js for entity arrays:
optionList(DB.getClasses(), "-- Select Class --")
// Returns [{ value: "", label: "-- Select Class --" }, ...classes.map(c => ({ value: c.id, label: c.displayName }))]
```

---

## 8. Bottom Sheet System — `src/components/SheetHost.jsx`

All create/edit forms open as bottom sheets. Sheets are controlled by the `sheet` state in `App.jsx`.

**To open a sheet:**
```js
openSheet({ type: "student" })                        // add new
openSheet({ type: "student", item: studentObj })      // edit existing
openSheet({ type: "feeCollect", prefill: { classId, studentId } })
openSheet({ type: "examCopy", item: examObj })
```

**Available sheet types:**

| type | Title | Component | Notes |
|---|---|---|---|
| `class` | Add/Edit Class | `ClassForm` | name + section → auto-builds displayName |
| `student` | Add/Edit Student | `StudentForm` | Full student form with 20+ fields + photo |
| `studentProfile` | Student Profile | `StudentProfile` | Read-only detail view |
| `staff` | Add/Edit Staff | `StaffForm` | Staff form with designation, salary, etc. |
| `staffProfile` | Staff Profile | `StaffProfile` | Read-only detail view |
| `feeStructure` | Fee Structure | `FeeStructureForm` | Manage fee items per class + copy structure to another class |
| `feeCollect` | Collect Fee | `FeeCollectForm` | Record payment; uses `prefill.classId` and `prefill.studentId` |
| `expense` | Add/Edit Expense | `ExpenseForm` | type: expense/income/budget; `entryType` hint in sheet descriptor |
| `examCreate` | Create Exam | `ExamCreateForm` | Class + name + subjects list |
| `examCopy` | Copy Exam | `ExamCopyForm` | Copy exam structure to another class |
| `marks` | Enter Marks | `MarksForm` | Collapsible per-student marks entry |

`SheetHost` receives: `{ sheet, close, refresh, toast, openSheet, askConfirm }`.
Each form component receives these as `props` (named `props` in SheetHost render, spread as `{...props}`).

---

## 9. Module Breakdown

### Dashboard (`src/components/Dashboard.jsx`)
- Welcome card with school name, logo, current date
- 2-column grid of module tiles (10 tiles)
- Long-press (400ms) activates drag-to-reorder mode; order persisted to `dashboardOrder`
- Tile order restored on school/session switch

### Classes (`ClassesPage`)
- List all classes with student count
- Add/Edit via SheetHost `class` sheet
- Delete cascades to students, fees, attendance, exams, marks (via `DB.deleteClass`)

### Students (`StudentsPage`)
- Search by name
- Filter by class chip
- Add/Edit via SheetHost `student` sheet
- View full profile via SheetHost `studentProfile` sheet
- Stats: total students, selected class count

### Staff (`StaffPage`)
- Search by name/designation
- Stats: total staff, teaching count, monthly payroll
- Add/Edit/View profile via sheets

### Fees (`FeesPage`)
- Class chip selector at top
- Student list shows pending amount / paid status per student
- Tap student → inline `StudentFeeDetail` overlay (not a sheet) showing:
  - Fee structure breakdown with paid/pending per line item
  - Payment history (deletable)
  - "Collect Fee" button → opens `feeCollect` sheet
- Stats: total collected (all classes), total pending (all classes)
- "Structure" button → opens `feeStructure` sheet
- **Fee structure copy:** In the feeStructure sheet, after selecting a class with items, a "Copy Structure to Another Class" button appears. Copies all items to target class.
- Pending/advance calculated at render time — no stored balance field

### Expenses (`ExpensesPage`)
- Three entry types: expense, income, budget
- Filter by month and category
- Budget progress bars: shows spent vs limit per category
- Stats: income, expense, balance for selected month

### Attendance (`AttendancePage`)
Three tabs:

**Mark tab:**
- Select date + class → list of students
- Toggle IN / AB / OUT per student (maps to P/A/L internally)
- "All IN" / "All AB" bulk buttons
- Save upserts one attendance record per class+date

**Calendar View tab:**
- Select class → select student
- Month navigation (prev/next)
- Mini calendar grid: each day coloured by status (green=IN, red=AB, orange=OUT)
- Monthly stats: IN count, AB count, OUT count, total days marked

**Staff tab:**
- Same mark pattern but for staff list, one record per date

**Status codes:** `"P"` = IN (present), `"A"` = AB (absent), `"L"` = OUT (late/half-day)
The UI always shows IN/AB/OUT labels — the codes P/A/L are internal storage only.

### Exams & Marks (`ExamsPage` + `MarksForm`)
- Create exam: class + name + type + subjects list + maxMark + passMark
- Enter marks: collapsible per-student accordion, 2-column subject grid
- Copy exam to another class
- Grading: A+ (≥90%), A (≥80%), B (≥70%), C (≥60%), D (≥50%), F (<50%)
- Fail condition: ANY subject below passMark (not just overall %)

### Reports (`ReportsPage`)
Seven tabs, each with CSV export:

| Tab | Description |
|---|---|
| Students | Student directory, filterable by class |
| Staff | Staff directory |
| Fees | Fee collection records, date range filter |
| Expenses | Expense/income entries by month |
| Pending | Students with outstanding fee balance, sorted by amount |
| Attendance | Per-student P/A/L counts + % for a class+month |
| Results | Ranked results with grade badges + printable report card |

**Print report card:** Builds HTML into `#printArea` div → `window.print()` → hides div.
Print CSS in `app.css` (`.report-card-print`) handles the print layout.

### Holidays (`HolidaysPage`)
Two tabs:

**Calendar tab (default):**
- Month grid with holiday days highlighted in red with dot indicator
- "Upcoming Holidays" section below: next 5 holidays with countdown badge (Today/Tomorrow/Nd)

**List tab:**
- Search + type filter (National/Regional/State/School/Other)
- Grouped by month
- Date range holidays show "startDate – endDate · N days"

**Holiday form:**
- Name + Start Date + End Date (if same = single day)
- End date auto-syncs to start date when start is picked
- Live duration feedback ("3 days")
- Type + optional note

**Import National:** Offline-bundled `NATIONAL_HOLIDAYS` array in the file covers 2024, 2025, 2026.
**No network call is made anywhere in this app.** The "national holidays" data is hardcoded JS — it was always offline.

### Settings (`SettingsPage`)
Sections (top to bottom):
1. **Academic Sessions** (see §10)
2. School Profile (name + logo)
3. Change Password
4. Data Backup (export/import JSON)
5. Danger Zone (delete all data)

---

## 10. Academic Sessions

Sessions allow year-by-year data isolation (e.g. "2024-25", "2025-26").

**How it works:**
- Each session gets a unique `id` (via `DB.uid()`)
- When a session is active, `DB.setSchool(sessionId)` is called — this makes all data reads/writes use `{sessionId}_{table}` keys
- Without sessions, `DB.setSchool(schoolId)` is called — uses `{schoolId}_{table}` keys (legacy, fully backward-compatible)
- `sessions` table is global (no prefix), keyed by `schoolId`
- `activeSession` map (global) stores which sessionId is active per schoolId

**Session UI:**
- **Topbar:** Session picker dropdown shown **only when 2+ sessions exist** — list icon + chevron. Shows all sessions; active one has a blue dot and "Active" label. Tap to switch instantly.
- **Settings → Academic Sessions card:**
  - Lists all sessions with active indicator, Switch button, Delete button
  - "New Session" form: name + start date + end date + optional "Copy Data From" selector
  - Copy copies classes, students, staff, feeStructure — NOT fees, attendance, marks, expenses

**Creating first session:**
1. Go to Settings → Academic Sessions → "+ New Session"
2. Enter name (e.g. "2025-26"), start date, end date
3. Optionally select current data to copy from
4. After creation, Switch to it from the same card or from topbar

**Deleting a session:**
Removes all `{sessionId}_*` localStorage keys. If the deleted session was active, switches back to school-level namespace.

---

## 11. CSS Architecture — `css/app.css`

Single ~1700-line CSS file. **No CSS modules, no scoped styles.**

### CSS variables (`:root`)
```css
--primary: #1565c0        /* blue */
--primary-dark: #0d47a1
--primary-light: #e3f2fd  /* light blue bg */
--success: #2e7d32        /* green */
--success-light: #e8f5e9
--danger: #c62828         /* red */
--danger-light: #ffebee
--warning: #e65100        /* orange */
--warning-light: #fff3e0
--bg: #f0f4ff             /* page background */
--surface: #ffffff        /* card background */
--text: #1a1a2e
--text-2: #5a6074         /* secondary text */
--text-3: #9aa0b4         /* muted/placeholder */
--border: #e2e8f0
--radius: 14px
--radius-sm: 8px
--radius-lg: 20px
--topbar-height: 64px
```

### Key class names (what they mean)

| Class | Purpose |
|---|---|
| `.card` | White surface with border-radius, shadow, border |
| `.card-flat` | Same but no shadow, grey bg |
| `.list-item` | Row item (flex, card-like) |
| `.stat-grid` | 2-column grid for stat cards |
| `.stat-card` | Stat box with coloured top stripe |
| `.stat-card.green/.orange/.red` | Colour variants |
| `.btn` | Base button (full width by default) |
| `.btn-primary/.btn-danger/.btn-outline/.btn-ghost/.btn-success` | Colour variants |
| `.btn-sm` | Smaller button (auto width) |
| `.btn-xs` | Smallest button |
| `.badge` | Inline label pill |
| `.badge-blue/.green/.orange/.red/.gray` | Badge colours |
| `.chip` | Filter chip (scrollable row) |
| `.chip.active` | Selected chip (primary bg) |
| `.chip-row` | Horizontal scrolling chip container |
| `.tab-row` | Tab button container |
| `.tab-btn` | Tab button |
| `.tab-btn.active` | Active tab |
| `.section-header` | `flex-between` row for section title + action |
| `.section-title` | Bold section heading |
| `.search-wrap` | Search input with icon |
| `.search-input` | Search text input |
| `.form-group` | Input field wrapper with label |
| `.form-control` | Input/select/textarea base style |
| `.overlay.active` | Full-screen dimmed overlay (bottom sheet backdrop) |
| `.sheet` | Bottom sheet panel |
| `.sheet-header/.sheet-title/.sheet-close/.sheet-handle` | Sheet sub-elements |
| `.avatar` | Circular avatar (44×44) |
| `.att-btn` | Attendance toggle button base |
| `.att-btn.P/.A/.L` | Green / Red / Orange attendance states |
| `.qa-grid` | Dashboard 2-column tile grid |
| `.qa-btn` | Dashboard tile button |
| `.qa-btn-lifted` | Tile being dragged (scaled up, rotated) |
| `.qa-icon-wrap` | Icon circle in tile |
| `.qa-icon-wrap.green/.orange/.purple/.blue/.teal/.gray` | Colour variants |
| `.page-content` | Main scrollable page area |
| `.page-slide` | Animated page transition wrapper |
| `.fade-in` | Fade + slide-up entrance animation |
| `.prereq-banner` | Orange prerequisite warning |
| `.welcome-card` | Dashboard gradient hero card |
| `.table-wrap` | Scrollable table container |
| `.report-table` | Styled data table |
| `.detail-grid` | 2-column detail key-value grid |
| `.progress-track/.progress-fill` | Budget progress bar |
| `.flex-between` | `display:flex; align-items:center; justify-content:space-between` |
| `.flex` | `display:flex` |
| `.flex-center` | `display:flex; align-items:center; justify-content:center` |
| `.gap-8/.gap-12` | Flex/grid gap |
| `.text-sm/.text-xs` | Font size helpers |
| `.text-muted` | Secondary text colour |
| `.font-bold` | `font-weight:700` |
| `.mt-8/.mt-12/.mb-8/.mb-0` | Margin helpers |
| `#toast.show` | Visible toast |

---

## 12. Coding Conventions

1. **All data access via `DB.*`** — never `localStorage.getItem/setItem` directly.
2. **`useMemo(..., [tick])` for all DB reads in pages** — this is the reactivity mechanism.
3. **`refresh()` after every mutation** — always call after `DB.add*/update*/delete*`.
4. **`toast(message)` for user feedback** — use for success, errors, validation.
5. **`askConfirm(title, message, fn)` for destructive actions** — all deletes must confirm.
6. **`openSheet({ type, ...options })` for forms** — never render forms inline on the page (except HolidaysPage which has its own inline form pattern as an exception).
7. **Functional components only** — no class components.
8. **No prop drilling beyond 2 levels** — pages get `{ tick, refresh, toast, openSheet, askConfirm }` from App. Sub-components within a page receive what they need directly.
9. **Date format in storage:** always `"YYYY-MM-DD"` strings. Use `DB.today()` for today.
10. **IDs:** always `DB.uid()` — never `Math.random()` or `Date.now()` directly as an id.
11. **Money display:** always `money(value)` from `utils.js` — renders `₹1,23,456` format.
12. **Image storage:** always compress via `readImage(file)` from `utils.js` — returns base64 JPEG ≤300×300.
13. **`optionList(items, placeholder)`** — use for building Select options from DB entity arrays.
14. **Cascade deletes:** `DB.deleteClass` cascades students/fees/attendance/exams/marks. `DB.deleteStudent` cascades fees/marks. Check `db.js` before implementing delete logic.
15. **No external API calls** — this app is 100% offline. Never add `fetch()`, `axios`, or any network request.

---

## 13. Auth Flow

1. App loads → checks `localStorage.getItem("lastSchoolId")`
2. If found → auto-login (skips login screen)
3. If not → shows `AuthScreen` with two options: Login (existing school) or Register (new school)
4. On login success → `DB.setSchool(activeSessionId)` → set `school` state → show app
5. Logout → `DB.setSchool(null)` → clear `school` state → show AuthScreen
6. No JWT, no cookies, no server — password checked locally against `school.password`

---

## 14. Academic Year / Session Flow (important for future features)

When no sessions exist:
- `DB.setSchool(school.id)` → all data under `{schoolId}_*`

When sessions exist and one is active:
- `DB.setSchool(sessionId)` → all data under `{sessionId}_*`
- School object itself is always looked up from global `schools` list by `school.id`
- Session switcher in topbar appears only when `sessions.length >= 2`

When adding a new year:
1. Settings → Academic Sessions → "+ New Session" → fill name/dates → optionally copy from current
2. Switch to it → all modules now read/write to new isolated namespace
3. Old session data is fully preserved and accessible by switching back

---

## 15. Common Patterns for Making Changes

### Add a new field to an existing entity (e.g. add `email` to students)
1. Add the field to the form state in `SheetHost.jsx → StudentForm`
2. Add an `<Input>` in the form JSX
3. Include it in the `data` object passed to `DB.addStudent/updateStudent`
4. If it should show in the profile, add the field key to the `FIELDS` array in `StudentProfile`
5. No DB migration needed — `localStorage` stores plain objects, new fields appear automatically

### Add a new page/module
1. Create `src/pages/NewPage.jsx` following existing page patterns
2. Add the page id to `PAGES` and `PAGE_TITLES` in `constants.js`
3. Add a `DrawerIcon` case in `SideDrawer.jsx`
4. Add a tile entry in `DEFAULT_ITEMS` in `Dashboard.jsx`
5. Add `{page === "newpage" && <NewPage {...pageProps} />}` in `App.jsx`
6. Add the route item to `DRAWER_ITEMS` in `SideDrawer.jsx`

### Add a new sheet type
1. Write a new `function XxxForm({ sheet, close, refresh, toast }) { ... }` in `SheetHost.jsx`
2. Add `"xxx": "Sheet Title"` to `staticTitles` in `SheetHost`
3. Add `{sheet.type === "xxx" && <XxxForm {...props} />}` in the SheetHost render
4. Call it with `openSheet({ type: "xxx", item: someObject })`

### Add a new report tab
1. Write a new sub-component in `ReportsPage.jsx` following existing pattern
2. Add the tab id to the `TABS` array
3. Add a render branch `{tab === "newtab" && <NewReport ... />}`

### Modify attendance statuses
The three statuses are `"P"`, `"A"`, `"L"` (stored internally).
UI labels are IN, AB, OUT respectively defined in `STATUS_CONFIG` in `AttendancePage.jsx`.
If you add a new status, update: `STATUS_CONFIG`, `STATUSES` array, `att-btn` CSS, and reports logic.

---

## 16. Known Constraints

- **localStorage limit:** ~5MB on most devices. Student photos are the main risk — kept to ≤300×300 JPEG 75% quality via `readImage()`.
- **No undo:** Deletes are permanent. The confirm dialog is the only safeguard.
- **Single user:** No multi-user, no roles, no permissions. One admin per school.
- **No sync:** Data lives only on the device. Backup/restore (JSON export/import) is the only data transfer mechanism.
- **Single currency:** INR (₹) hardcoded. No multi-currency support.
- **Android-first:** Hardware back button handled. iOS not officially tested.
- **No dark mode:** CSS uses fixed colours, not `prefers-color-scheme` variables.
- **Attendance status `"L"`** means "Late" / "Half-day" / "Out early" — displayed as "OUT" in UI.
