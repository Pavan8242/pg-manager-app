# PG Manager — Development Guide

**App:** Android APK (React + Vite + Capacitor)
**Storage:** localStorage — fully offline
**App ID:** `com.pgmanager.app`
**Theme:** Deep blue `#1565C0` + White

---

## Tech Stack

| Layer | Technology |
|---|---|
| UI | React 19 — functional components + hooks only |
| Build | Vite 6 |
| Mobile | Capacitor 8 (Android) |
| Styling | `css/app.css` — single file, no Tailwind, no UI library |
| Icons | Inline SVG + react-icons/fi |
| Storage | `localStorage` via `src/db.js` singleton |
| State | `useState` + `tick` integer refresh — no Redux/Context/Zustand |
| Routing | None — single-page, `page` string state in `App.jsx` |

---

## Daily Dev Commands

```powershell
# Run in browser (localhost:5173)
npm run dev

# Build + sync to Android
npm run sync

# Open Android Studio
npx cap open android
```

---

## Build APK

```powershell
# 1. Ensure ACTIVATION_URL in src/constants.js points to production worker
# 2. Build + sync
npm run sync
# 3. Open Android Studio
npx cap open android
# 4. Android Studio → Build → Generate Signed APK
#    Keystore: android/app/pg-manager-release.jks
```

---

## Deploy Worker

```powershell
cd cloudflare/worker
npx wrangler deploy
```

---

## File Structure

```
PgManagerApp/
├── src/
│   ├── App.jsx                  ← Root: all state + routing + license logic
│   ├── main.jsx                 ← React entry point
│   ├── db.js                    ← ALL localStorage access (DB singleton)
│   ├── utils.js                 ← money(), readImage(), optionList(), PDF helpers
│   ├── constants.js             ← URLs, RUPEE, PAGE_TITLES, room/tenant lists
│   ├── components/
│   │   ├── Auth.jsx             ← Login / register / onboarding
│   │   ├── Dashboard.jsx        ← Home tile grid + license banners
│   │   ├── Topbar.jsx           ← Top nav bar
│   │   ├── SideDrawer.jsx       ← Slide-in nav drawer
│   │   ├── SheetHost.jsx        ← All bottom-sheet forms
│   │   ├── UI.jsx               ← Shared UI primitives
│   │   ├── Icons.jsx            ← SVG icon components
│   │   └── settings/            ← Settings sub-cards
│   ├── pages/
│   │   ├── ActivationPage.jsx   ← License key entry
│   │   ├── RoomsPage.jsx        ← Room list + room detail
│   │   ├── TenantsPage.jsx      ← Tenant list + search + room filter
│   │   ├── RentPage.jsx         ← Monthly rent collection
│   │   ├── ExpensesPage.jsx     ← Income/expense ledger
│   │   ├── AttendancePage.jsx   ← Check-in/check-out (simplified)
│   │   ├── ReportsPage.jsx      ← Reports (rent, pending, occupancy, P&L)
│   │   ├── NoticesPage.jsx      ← Property notices
│   │   ├── StaffPage.jsx        ← Caretaker/staff management
│   │   └── SettingsPage.jsx     ← Property profile, backup, license
│   ├── hooks/
│   │   └── useSwipeTabs.js
│   └── utils/
│       ├── license.js           ← JWT decode, trial logic (keys: pgm_*)
│       ├── fcm.js               ← FCM token registration
│       ├── haptics.js           ← Haptic feedback
│       ├── autoBackup.js        ← Daily auto-backup
│       └── googleDrive.js       ← Google Drive OAuth + upload
├── css/app.css                  ← All styles (~1900 lines)
├── cloudflare/worker/           ← Cloudflare Worker (deploy separately)
├── admin-panel/index.html       ← Standalone admin dashboard
├── android/                     ← Capacitor Android project
├── capacitor.config.json        ← appId: com.pgmanager.app
├── vite.config.js
└── package.json
```

---

## Phase Progress

| Phase | Description | Status |
|---|---|---|
| 0 | Bootstrap from School Manager — identity swap, remove school modules | 🔄 In Progress |
| 1 | Auth, property setup, dashboard, DB schema | ⏳ Pending |
| 2 | Rooms module (CRUD, room detail, status) | ⏳ Pending |
| 3 | Tenants module (profiles, documents, room assignment) | ⏳ Pending |
| 4 | Rent module (monthly tracking, receipts, WhatsApp reminders) | ⏳ Pending |
| 5 | Expenses module (reuse school app logic) | ⏳ Pending |
| 6 | Reports (rent, pending, occupancy, P&L PDF) | ⏳ Pending |
| 7 | Notices module, Staff module (reuse school app logic) | ⏳ Pending |
| 8 | Settings (property profile, backup, license) | ⏳ Pending |
| 9 | Licensing (Cloudflare Worker, trial, activation) | ⏳ Pending |
| 10 | Android APK + Capacitor sync | ⏳ Pending |
| 11 | Push notifications (FCM, cron reminders) | ⏳ Pending |
| 12 | Polish, testing, Play Store prep | ⏳ Pending |

---

## Module Status

| Module | Status |
|---|---|
| Auth & Property Setup | ⏳ |
| Dashboard | ⏳ |
| Rooms | ⏳ |
| Tenants | ⏳ |
| Rent Collection | ⏳ |
| Expenses + Income | ⏳ |
| Reports | ⏳ |
| Notices | ⏳ |
| Staff | ⏳ |
| Settings + Backup | ⏳ |
| Licensing / Trial | ⏳ |
| Google Drive Backup | ⏳ |
| Push Notifications | ⏳ |

---

## Key Rules

1. **All data via `DB.*`** — never touch `localStorage` directly
2. **`useMemo(..., [tick])` for all DB reads** — reactivity mechanism
3. **`refresh()` after every mutation**
4. **`toast(message)` for user feedback**
5. **`askConfirm(...)` for all destructive actions**
6. **No CDN links** — everything bundled, works offline
7. **Mobile first** — 360px min, 480px max
8. **No Cordova** — Capacitor only
9. Storage keys use `pgm_` prefix (not `sm_`)

---

## Identity Changes from School Manager

| Item | School Manager | PG Manager |
|---|---|---|
| App ID | `com.schoolmanager.app` | `com.pgmanager.app` |
| App Name | School Manager | PG Manager |
| package.json name | `school-manager` | `pg-manager` |
| Worker name | `school-manager-license` | `pg-manager-license` |
| License key prefix | `SM26-` | `PGM-` |
| Storage key prefix | `sm_` | `pgm_` |
| Notification channel | `school_manager_v2` | `pgm_v1` |
| Keystore file | `school-manager-release.jks` | `pg-manager-release.jks` |
| FCM project | `school-manager-licensing` | new Firebase project |
