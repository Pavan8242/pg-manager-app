# PG Manager — Agent Context File

> Single source of truth for any AI agent working on this codebase.
> This app was bootstrapped from the School Manager codebase.
> All school-specific modules/data will be replaced with PG/tenant management equivalents.

---

## 1. What This App Is

**PG Manager** — offline-first, mobile-first PG (Paying Guest) and tenant management app.
Runs as a native Android APK (Capacitor) and in browser during development.
Target: Indian PG owners and small rental property managers. Single admin, single property (v1).
Currency: INR (₹). Fully offline — all data stored in localStorage.

---

## 2. Tech Stack

| Layer | Technology |
|---|---|
| UI | React 19 (functional + hooks only) |
| Build | Vite 6 |
| Mobile | Capacitor 8 (Android) |
| Styling | Single CSS file `css/app.css` — no Tailwind, no UI libs |
| Icons | `react-icons/fi` + custom inline SVGs |
| Storage | `localStorage` exclusively via `src/db.js` singleton |
| State | `useState` + `tick` integer refresh pattern — no Redux, no Context, no Zustand |
| Routing | None — single-page app, `page` string state in `App.jsx` |
| Backend | Cloudflare Workers (licensing + push notifications only — not for app data) |
| Push | Firebase Cloud Messaging (FCM) v1 API via Cloudflare Worker cron |
| PDF | `@capgo/capacitor-pdf-generator` (native) / `window.print()` (browser) |
| Backup | Google Drive OAuth2 + `@capacitor/filesystem` |

**App ID:** `com.pgmanager.app`
**Entry:** `src/main.jsx` → `src/App.jsx`
**Commands:** `npm run dev` | `npm run build` | `npm run sync`

---

## 3. Planned Feature Modules

| Module | Description | Status |
|---|---|---|
| Auth & Property Setup | Login, register, onboarding wizard | 🔄 Adapt from school |
| Dashboard | Tile grid, drag-to-reorder | 🔄 Adapt from school |
| Rooms | Room CRUD (room number, floor, type, rent amount, status) | 🔄 Replace ClassesPage |
| Tenants | Full tenant profiles (20+ fields, photo, documents) | 🔄 Replace StudentsPage |
| Rent | Monthly rent tracking, mark paid/partial, receipts | 🔄 Replace FeesPage |
| Expenses & Income | Dual entry (income/expense), categories, month filter | ✅ Keep as-is |
| Attendance / Check-In | Tenant check-in/check-out tracking | 🔄 Simplify AttendancePage |
| Reports | Rent collected, pending, occupancy, expenses, P&L | 🔄 Replace ReportsPage |
| Notices | Property notices, reminders, announcements | 🔄 Replace HolidaysPage |
| Settings | Property profile, password, backup, license | 🔄 Adapt SettingsPage |
| Staff | Caretaker/support staff management | ✅ Keep StaffPage |

**Removed from school app:**
- ExamsPage — no equivalent in PG context
- SessionManager — no academic years concept; replaced with simple year filter if needed
- ClassesPage — replaced entirely by RoomsPage
- StudentsPage — replaced entirely by TenantsPage

---

## 4. Data Architecture — `src/db.js`

Single IIFE singleton `DB`. **Never access `localStorage` directly anywhere else.**

### Key namespacing
Every data key: `{activeId}_{tableName}`.
`activeId` = property's own id.

### Target Tables (PG Manager)

| Key | Shape |
|---|---|
| `rooms` | `[{ id, roomNo, floor, type, rentAmount, depositAmount, status, amenities, note }]` — `status`: "occupied"\|"vacant"\|"maintenance" |
| `tenants` | `[{ id, roomId, name, mobile, altMobile, email, gender, dob, aadhaar, photo, fatherName, emergencyContact, emergencyMobile, occupation, company, permanentAddress, checkInDate, checkOutDate, rentAmount, depositPaid, documents: [], note }]` |
| `staff` | `[{ id, name, staffType, designation, salary, mobile, email, joinDate, aadhaar, address }]` |
| `rent` | `[{ id, tenantId, roomId, month, totalAmount, paidAmount, paidDate, paymentMode, receiptNo, note }]` — `month`: "YYYY-MM" |
| `deposits` | `[{ id, tenantId, amount, receivedDate, returnedDate, returnedAmount, status, note }]` |
| `expenses` | `[{ id, type, title, category, amount, date, paymentMode, vendor, receiptNo, note }]` — `type`: "expense"\|"income" |
| `notices` | `[{ id, title, description, date, type, targetTenants: "all"\|"room"\|roomId }]` |
| `maintenance` | `[{ id, roomId, title, category, amount, status, reportedDate, resolvedDate, note }]` |
| `dashboardOrder` | `["rooms","tenants","rent","expenses","reports","notices","settings"]` |

**Global (no prefix):** `properties`, `activeProperty`

### DB Methods to Build

```js
// Property (replaces Schools)
DB.getProperties() / DB.addProperty(data) / DB.updateProperty(id, data)
DB.getPropertyId() / DB.setProperty(id)
// Rooms (replaces Classes)
DB.getRooms() / DB.getRoomById(id) / DB.addRoom(data)
DB.updateRoom(id, data) / DB.deleteRoom(id)
// Tenants (replaces Students)
DB.getTenants() / DB.getTenantById(id) / DB.getTenantsByRoom(roomId)
DB.addTenant(data) / DB.updateTenant(id, data) / DB.deleteTenant(id)
// Rent (replaces Fees)
DB.getRent() / DB.getRentByTenant(tid) / DB.getRentByMonth(month)
DB.addRent(data) / DB.updateRent(id, data) / DB.deleteRent(id)
// Deposits
DB.getDeposits() / DB.getDepositByTenant(tid)
DB.addDeposit(data) / DB.updateDeposit(id, data)
// Expenses (unchanged)
DB.getExpenses() / DB.addExpense(data) / DB.updateExpense(id, data) / DB.deleteExpense(id)
// Notices (replaces Holidays)
DB.getNotices() / DB.addNotice(data) / DB.updateNotice(id, data) / DB.deleteNotice(id)
// Maintenance
DB.getMaintenance() / DB.addMaintenance(data) / DB.updateMaintenance(id, data) / DB.deleteMaintenance(id)
// Staff (unchanged)
DB.getStaff() / DB.addStaff(data) / DB.updateStaff(id, data) / DB.deleteStaff(id)
// Dashboard
DB.getDashboardOrder() / DB.saveDashboardOrder(order)
// Backup
DB.exportBackup() / DB.importBackup(data)
```

---

## 5. State & Refresh Pattern (unchanged from school app)

```
App.jsx state:
  property        — current property object { id, name, username, password, logo, address, ... }
  authView        — "start"|"login"|"setup"|"forgot"
  page            — current page string e.g. "dashboard", "rent"
  drawer          — boolean (SideDrawer open)
  sheet           — null | { type, item?, prefill?, entryType? }
  toast           — string message
  tick            — integer, incremented by refresh()
  confirm         — null | { title, message, onConfirm }
  licenseStatus   — "ok" | "invalid"
  licenseReason   — "" | "trial_expired" | "expired" | "invalid"
```

`refresh()` = `setTick(v => v + 1)`. Every DB read in pages uses `useMemo(..., [tick])`.

---

## 6. Navigation

```js
navigateTo("rent")         // sets page state
navigateTo("dashboard")    // go home
```

Android back button priority: close confirm → close sheet → close drawer → go to dashboard → exit (double-press).

---

## 7. Page → Module Mapping

| page string | Component | Description |
|---|---|---|
| `"dashboard"` | `Dashboard.jsx` | Home tile grid |
| `"rooms"` | `RoomsPage.jsx` | Room list + room detail |
| `"tenants"` | `TenantsPage.jsx` | Tenant list + search + room filter |
| `"rent"` | `RentPage.jsx` | Monthly rent collection |
| `"expenses"` | `ExpensesPage.jsx` | Income/expense ledger |
| `"attendance"` | `AttendancePage.jsx` | Simplified check-in tracking (optional) |
| `"reports"` | `ReportsPage.jsx` | Reports: rent, pending, occupancy, P&L |
| `"notices"` | `NoticesPage.jsx` | Property notices (replaces HolidaysPage) |
| `"settings"` | `SettingsPage.jsx` | Property profile, backup, license |
| `"staff"` | `StaffPage.jsx` | Caretaker/staff management |

---

## 8. SheetHost — Form Types

| type | Title | Notes |
|---|---|---|
| `room` | Add/Edit Room | Delete in edit mode |
| `tenant` | Add/Edit Tenant | Delete in edit mode; supports `prefill.roomId` |
| `tenantProfile` | Tenant Profile | Read-only |
| `staff` | Add/Edit Staff | Delete in edit mode |
| `staffProfile` | Staff Profile | Read-only |
| `rentCollect` | Collect Rent | `prefill: { roomId, tenantId }` |
| `deposit` | Security Deposit | Add/edit deposit record |
| `expense` | Add/Edit Entry | `entryType: "income"\|"expense"` |
| `maintenance` | Maintenance Request | Room + issue + cost |
| `notice` | Add/Edit Notice | Title + description + date |

---

## 9. License System

**States from `checkLicense()`:**
- `trial` / `trial_expiring` / `trial_expired`
- `valid` / `expiring` / `expired` / `invalid`

**Storage keys:** `pgm_license_token`, `pgm_install_date`, `pgm_device_id`
(prefix changed from `sm_` to `pgm_`)

**TRIAL_DAYS = 15**

**Activation URL:** (Cloudflare Worker — to be deployed separately from school worker)

---

## 10. Constants (`src/constants.js`) — PG Manager Values

```js
RUPEE = "₹"
PAGE_TITLES = { dashboard:"Dashboard", rooms:"Rooms", tenants:"Tenants", rent:"Rent",
  expenses:"Expenses", attendance:"Attendance", reports:"Reports",
  notices:"Notices", settings:"Settings", staff:"Staff" }

ROOM_TYPES = ["Single", "Double", "Triple", "Dormitory", "Studio", "Deluxe"]
ROOM_STATUS = ["Occupied", "Vacant", "Under Maintenance"]
AMENITIES = ["AC", "Fan", "Attached Bathroom", "WiFi", "TV", "Geyser",
  "Wardrobe", "Balcony", "Kitchen Access"]
PAYMENT_MODES = ["Cash", "UPI", "Bank Transfer", "Cheque", "Card"]
EXPENSE_CATEGORIES = ["Salary", "Electricity", "Water", "Gas", "Internet",
  "Maintenance", "Cleaning", "Furniture", "Groceries", "Miscellaneous"]
INCOME_CATEGORIES = ["Rent", "Deposit", "Late Fee", "Laundry", "Parking",
  "Miscellaneous Income"]
NOTICE_TYPES = ["General", "Maintenance", "Payment", "Rules", "Event", "Emergency"]
MAINTENANCE_CATEGORIES = ["Electrical", "Plumbing", "Carpentry", "Painting",
  "Cleaning", "AC Service", "Appliance Repair", "Other"]
```

---

## 11. CSS Architecture (unchanged from school app)

Single file `css/app.css`, ~1900+ lines. Same CSS variables, same component class names.
All school-specific content is in JS/JSX — CSS is domain-agnostic and reused as-is.

Key CSS variables remain the same:
```css
--primary: #1565c0
--success: #2e7d32
--danger: #c62828
--warning: #e65100
--bg: #f0f4ff
```

---

## 12. Coding Conventions (must follow)

1. All data access via `DB.*` — never `localStorage` directly
2. `useMemo(..., [tick])` for all DB reads in pages
3. `refresh()` after every mutation
4. `toast(message)` for user feedback
5. `askConfirm(title, message, fn)` for all destructive actions
6. `openSheet({ type, ...options })` for forms
7. Delete lives in the edit sheet (exceptions: inline delete where contextually appropriate)
8. Functional components only
9. Dates: `"YYYY-MM-DD"` in storage, `DB.today()` for today
10. IDs: `DB.uid()`
11. Money: `money(value)` from `utils.js`
12. Images: `readImage(file)` (browser) / `saveImageToFile(file, name)` (native)
13. `optionList(items, placeholder)` for entity dropdowns
14. No external API calls except license + Drive

---

## 13. Android Notes

- **App ID:** `com.pgmanager.app` (to replace `com.schoolmanager.app`)
- **Package path:** `android/app/src/main/java/com/pgmanager/`
- **Keystore:** `pg-manager-release.jks` (new keystore needed)
- **Notification channel:** `pgm_v1`
- `Capacitor.isNativePlatform()` — check before any Capacitor plugin use
- Dashboard stays permanently mounted (CSS hidden) to prevent logo GPU texture corruption
- Hardware back button handled in `App.jsx`

---

## 14. WhatsApp Integration

For rent reminders: use `wa.me` deep links (free, no API needed for v1).

```js
const WHATSAPP_NUMBER = "91XXXXXXXXXX"; // PG owner's number
function waLink(text) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}
// Tenant reminder pattern:
function rentReminderLink(tenantName, amount, month) {
  const text = `Hi ${tenantName}, your rent of ₹${amount} for ${month} is due. Please pay at your earliest convenience.`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`; // opens WA to pick contact
}
```

---

## 15. App Startup Flow

1. `App.jsx` loads → `ensureInstallDate()` → `checkLicense()` (synchronous)
2. If `trial_expired` / `expired` / `invalid` → show `ActivationPage`
3. Else → check `lastPropertyId` in localStorage → auto-login if found
4. Login: `DB.setProperty(activeId)` → set `property` state
5. After login (1.5s delay): `requestAppPermissions(registerFCMToken)`
6. After login (3s delay): `runAutoBackup()`
