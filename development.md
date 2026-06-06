# School Manager App — Development Roadmap

## Project Overview
- **App Name:** School Manager
- **Platform:** Android APK (Cordova)
- **Storage:** localStorage (fully offline)
- **Architecture:** Multi-file SPA (index.html + separate CSS/JS/HTML pages)
- **Target:** Play Store deployment
- **Multi-School:** One APK, each school sets up independently
- **Language:** English (Hindi + Telugu planned later)
- **Theme:** Modern deep blue + white + gold accent, smooth UI
- **Backup:** Manual JSON export/import (Google Drive auto-backup in future Phase 11)

---

## File Structure
```
www/
├── index.html              ← full SPA shell (all page HTML inside, shown/hidden via JS)
├── css/
│   └── app.css             ← all styles (modern, mobile-first)
├── js/
│   ├── db.js               ← all localStorage CRUD — only file allowed to touch localStorage
│   ├── auth.js             ← login, setup, password, security question
│   ├── classes.js          ← class & section management
│   ├── students.js         ← student management (linked to classes)
│   ├── fees.js             ← fee structure per class + fee collection
│   ├── attendance.js       ← attendance management
│   ├── exams.js            ← exam creation + marks entry + results
│   ├── reports.js          ← all reports, CSV export, print report card
│   ├── settings.js         ← settings, backup/restore, password change
│   └── app.js              ← navigation, dashboard, init — loaded last
```

## ⚠️ Android Cordova Constraint (CRITICAL)
- Cordova runs app via `file://` protocol on Android
- `fetch()` and `XMLHttpRequest` for local files are BLOCKED on Android
- Therefore: ALL page HTML must be inside `index.html` (shown/hidden with display:none)
- JS files are split for maintainability and loaded via `<script src=>` tags in index.html
- CSS is in separate `app.css` loaded via `<link>` tag
- This is the correct Cordova multi-file pattern for Android APK

---

## Data Models (localStorage keys, all prefixed with schoolId)

### schools (global, no prefix)
```json
[{ "id": "uid", "name": "", "username": "", "password": "", "securityQuestion": "", "securityAnswer": "" }]
```

### {schoolId}_classes
```json
[{ "id": "uid", "name": "Class 1", "section": "A", "displayName": "Class 1 - A" }]
```

### {schoolId}_students
```json
[{ "id": "uid", "name": "", "rollNo": "", "classId": "", "dob": "", "admissionDate": "", "parentName": "", "mobile": "", "photo": "" }]
```

### {schoolId}_feeStructure
```json
[{ "id": "uid", "classId": "", "label": "Monthly Fee", "feeType": "Monthly", "amount": 0 }]
```

### {schoolId}_fees (fee collection records)
```json
[{ "id": "uid", "studentId": "", "structureId": "", "label": "", "totalAmount": 0, "paidAmount": 0, "date": "", "receiptNo": "" }]
```

### {schoolId}_attendance
```json
[{ "date": "YYYY-MM-DD", "classId": "", "records": [{ "studentId": "", "status": "P/A/L" }] }]
```

### {schoolId}_exams
```json
[{ "id": "uid", "name": "", "type": "Unit Test/Half Yearly/Annual", "classId": "", "passMark": 0, "maxMark": 100, "subjects": ["Maths","Science"] }]
```

### {schoolId}_marks
```json
[{ "id": "uid", "examId": "", "studentId": "", "subject": "", "obtained": 0 }]
```

---

## App Modules Summary
| Module | Status |
|---|---|
| Auth & School Setup | ✅ Done |
| Dashboard | ✅ Done |
| Classes Management | ✅ Done |
| Student Management | ✅ Done |
| Fee Structure + Collection | ✅ Done |
| Attendance | ✅ Done |
| Exams & Marks | ✅ Done |
| Reports & Export | ✅ Done |
| Settings + Backup | ✅ Done |

---

## Phase Breakdown

---

## ✅ PHASE 1 — Old Single File Version
**Status:** ✅ ARCHIVED (replaced by clean rebuild)
- Old www/index.html had everything in one file
- Worked but not maintainable, had bugs
- Decision made to do full clean rebuild in multi-file structure

---

## ⏳ PHASE 2 — Project Scaffold & CSS
**Status:** ⏳ Pending

### Goals:
- [ ] Create folder structure: css/, js/, pages/
- [ ] Write app.css (full modern UI system)
- [ ] Write index.html (shell only, loads pages via fetch)
- [ ] Write db.js (all storage functions)
- [ ] Write app.js (navigation, page loader, init)

### UI Design Decisions:
- Font: System font stack (no external fonts, works offline)
- Colors: --primary #1565C0, --accent #FFC107, --success #2e7d32, --danger #c62828
- Cards with subtle shadows, rounded corners (16px)
- Bottom nav: 5 items max visible, icons + labels
- Modals slide up from bottom (sheet style)
- Smooth transitions: 0.2s ease on all interactions
- Input fields: floating label style
- Buttons: pill shape for primary actions

---

## ⏳ PHASE 3 — Auth & School Setup
**Status:** ⏳ Pending

### Goals:
- [ ] First launch → School setup form (name, username, password, security question + answer)
- [ ] Login screen → just username + password → auto finds school
- [ ] Forgot password → answer security question → reset password (no data loss)
- [ ] Logout → back to login
- [ ] No switch school on main screen (Settings only, redirects to login)

### Files:
- `pages/login.html`
- `js/auth.js`

---

## ⏳ PHASE 4 — Dashboard
**Status:** ⏳ Pending

### Goals:
- [ ] School name as page title (clean, not in badge)
- [ ] Date + greeting
- [ ] Stat cards: Total Students, Fees Collected, Fees Pending, Today Attendance %
- [ ] Quick action grid (4 buttons)
- [ ] Recent 5 activities log

### Files:
- `pages/dashboard.html`
- `js/app.js` (loadDashboard function)

---

## ⏳ PHASE 5 — Classes Management
**Status:** ⏳ Pending

### Goals:
- [ ] Add class with name + section (e.g., Class 5 - A)
- [ ] Edit / Delete class
- [ ] Class list view
- [ ] Classes used as dropdown source for students, fees, attendance, exams

### Files:
- `pages/classes.html`
- `js/classes.js`

---

## ⏳ PHASE 6 — Student Management
**Status:** ⏳ Pending

### Goals:
- [ ] Add student: select class from dropdown (created in Phase 5)
- [ ] Fields: Name, Roll No, Class (dropdown), DOB, Admission Date, Parent Name, Mobile, Photo
- [ ] Edit / Delete student
- [ ] Search by name / roll no
- [ ] Filter by class chip
- [ ] Student profile view (details + fee summary + attendance %)

### Files:
- `pages/students.html`
- `js/students.js`

---

## ⏳ PHASE 7 — Fee Structure + Collection
**Status:** ⏳ Pending

### Goals:
- [ ] Fee Structure: per class, add fee labels (Monthly, Term, Transport, Exam, Library, Uniform, Misc, Custom)
- [ ] Each fee label has amount
- [ ] Fee Collection: select student → auto-load fee structure for their class
- [ ] Enter amount paid, date, receipt no
- [ ] Fee history per student with progress bar
- [ ] Pending dues report
- [ ] Fee stats: collected, pending

### Files:
- `pages/fees.html`
- `js/fees.js`

---

## ⏳ PHASE 8 — Attendance
**Status:** ⏳ Pending

### Goals:
- [ ] Select class + date
- [ ] List students with P/A/L buttons
- [ ] Bulk mark all present
- [ ] Save attendance
- [ ] Load existing attendance if already marked
- [ ] Monthly summary per student

### Files:
- `pages/attendance.html`
- `js/attendance.js`

---

## ⏳ PHASE 9 — Exams & Marks
**Status:** ⏳ Pending

### Goals:
- [ ] Create exam: name, type (Unit/Half/Annual), class, subjects list, max marks per subject, pass marks
- [ ] Copy exam structure to other classes
- [ ] Enter marks per student per subject
- [ ] Auto-calculate total, %, grade, pass/fail
- [ ] Class topper / rank list
- [ ] Printable report card

### Files:
- `pages/exams.html`
- `js/exams.js`

---

## ⏳ PHASE 10 — Reports & Export
**Status:** ⏳ Pending

### Goals:
- [ ] Student list report (class-wise, CSV export)
- [ ] Fee collection report (date range, CSV)
- [ ] Pending fees report (CSV)
- [ ] Attendance monthly report (CSV)
- [ ] Results report with ranks (CSV)
- [ ] Printable report card

### Files:
- `pages/reports.html`
- `js/reports.js`

---

## ⏳ PHASE 11 — Settings + Backup
**Status:** ⏳ Pending

### Goals:
- [ ] Change password (confirm old password first)
- [ ] Forgot password via security question
- [ ] Edit school name
- [ ] Export all data as JSON file (manual backup)
- [ ] Import/restore from JSON file
- [ ] Delete school + all data
- [ ] App version info

### Files:
- `pages/settings.html`
- `js/settings.js`

---

## ⏳ PHASE 12 — Play Store Prep
**Status:** ⏳ Pending

### Goals:
- [ ] config.xml: app name, package ID (com.schoolmanager.app), version 1.0.0
- [ ] App icon (512x512) + splash screen
- [ ] Android permissions review (minimal)
- [ ] Build signed APK
- [ ] Play Store listing

---

## Development Log

| Day | Phase | Action |
|---|---|---|
| Day 1-4 | v1 | Old single-file version built (archived) |
| Day 5 | Rebuild decision | Full clean multi-file rebuild decided |
| Day 5 | MD update | development.md fully rewritten with new structure |
| Day 6 | Full rebuild | All files built: config.xml, app.css, db.js, auth.js, classes.js, students.js, fees.js, attendance.js, exams.js, reports.js, settings.js, app.js, index.html |

---

## Key Rules (MUST READ FOR ANY AGENT)

1. **Multi-file structure** — see File Structure section above
2. **No frameworks** — pure HTML, CSS, JavaScript only
3. **Fully offline** — no CDN links, no external resources
4. **Data isolation** — all localStorage keys prefixed with schoolId
5. **Mobile first** — Android phones 360px+
6. **Phase order** — follow phase order, each depends on previous
7. **Update this MD** after every phase — status + log entry
8. **Never break** existing working features
9. **db.js is the single source** for all data read/write — never use localStorage directly in other files
10. **pages/ are HTML fragments** — loaded into #pageContent div in index.html via fetch

---

## Current Status
**Currently Working On:** PHASE 12 (Play Store Prep)
**Last Completed Phase:** PHASE 11
**Next:** Testing → Bug fixes → Phase 12
