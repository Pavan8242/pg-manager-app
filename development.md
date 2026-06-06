# School Manager App — Development Roadmap

## Project Overview
- **App Name:** School Manager
- **Platform:** Android APK (Cordova)
- **Storage:** localStorage (fully offline)
- **Architecture:** Multi-file SPA — index.html shell + css/ + js/ (no fetch, works on Android file://)
- **Target:** Google Play Store
- **Multi-School:** One APK, each school sets up independently on their device
- **Language:** English (Hindi + Telugu planned — Phase 14)
- **Theme:** Deep blue #1565C0 + White + Gold accent #FFC107
- **Backup:** Manual JSON export/import (Google Drive auto-backup — Phase 15)
- **GitHub:** https://github.com/Pavan8242/school-manager-app

---

## File Structure
```
www/
├── index.html          ← full SPA shell (all pages inside, shown/hidden via JS)
├── css/
│   └── app.css         ← all styles (modern, mobile-first)
├── js/
│   ├── db.js           ← ONLY file allowed to touch localStorage
│   ├── auth.js         ← login, setup, forgot password (security question)
│   ├── classes.js      ← class & section management
│   ├── students.js     ← student management (linked to classes)
│   ├── fees.js         ← fee structure per class + fee collection
│   ├── attendance.js   ← daily attendance (class-wise, P/A/L)
│   ├── exams.js        ← exam creation, copy to classes, marks entry
│   ├── reports.js      ← all reports, CSV export, print report card
│   ├── settings.js     ← password change, JSON backup/restore
│   └── app.js          ← navigation, dashboard stats, init (loaded LAST)
config.xml              ← Cordova app config (name, package ID, version)
development.md          ← this file
.gitignore              ← ignores node_modules, platforms, plugins
```

---

## ⚠️ Critical Android Cordova Rule
- Cordova runs via `file://` protocol on Android — `fetch()` is BLOCKED
- ALL page HTML lives inside `index.html` (shown/hidden with `display:none`)
- JS files loaded via `<script src="">` tags — this works fine on Android
- CSS loaded via `<link>` tag — works fine on Android
- **Never use fetch() to load local files**

---

## Data Models (localStorage — all prefixed with schoolId)

| Key | Description |
|---|---|
| `schools` | Global array of school objects (no prefix) |
| `{id}_classes` | Classes with name + section |
| `{id}_students` | Students linked to classId |
| `{id}_feeStructure` | Fee items per class (label, type, amount) |
| `{id}_fees` | Fee collection records per student |
| `{id}_attendance` | Daily attendance per class |
| `{id}_exams` | Exams with subjects, maxMark, passMark |
| `{id}_marks` | Marks per student per subject per exam |

---

## App Modules Summary

| Module | Status | Notes |
|---|---|---|
| Auth & School Setup | ✅ Done | First launch setup, login, forgot password via security question |
| Dashboard | ✅ Done | Stats: students, fees collected/pending, today attendance % |
| Classes Management | ✅ Done | Add/edit/delete class with section |
| Student Management | ✅ Done | Full profile, photo, linked to class, search, filter. Added blood group, secondary mobile, fixed gender (Male/Female/Other) |
| Fee Structure + Collection | ✅ Done | Structure per class, collect per student, progress bar |
| Attendance | ✅ Done | Daily, class-wise, P/A/L, bulk mark present. Added Staff Attendance tab |
| Exams & Marks | ✅ Done | Create exam, copy to classes, marks entry, grade, pass/fail |
| Reports & Export | ✅ Done | 5 reports, CSV export, printable report card |
| Settings + Backup | ✅ Done | Password change (old pass confirm), JSON backup/restore |
| Header Fix | ✅ Done | Logout removed from topbar, hamburger menu button added in topbar |
| Bottom Nav | ✅ Done | Home, Students, Fees, Expense (Expenses moved to side menu) |
| GitHub Setup | ✅ Done | https://github.com/Pavan8242/school-manager-app |
| config.xml | ✅ Done | Package: com.schoolmanager.app, version 1.0.0 |

---

## Phase Breakdown

---

## ✅ PHASE 1–11 — Full App Built & On GitHub
**Status:** ✅ COMPLETED
**Completed:** All core modules built, multi-file structure, pushed to GitHub

---

## ⏳ PHASE 12 — Bug Fixes & Testing
**Status:** ⏳ IN PROGRESS

### Known Issues to Fix:
- [x] Add start auth screen with Login / Create School
- [x] Fix mobile overlap for login CTA and bottom content
- [x] Add in-app back navigation handling
- [x] Keep header and bottom nav fixed across pages
- [x] Improve core input validations
- [ ] Test "Create & Login" flow — verify it navigates to dashboard correctly
- [ ] Test forgot password flow end to end
- [ ] Test fee structure → collect flow (class → student → amounts)
- [ ] Test exam create → marks entry → results report
- [ ] Test CSV export on Android browser
- [ ] Test print report card
- [ ] Test backup export → clear data → restore flow
- [ ] Verify all bottom nav items work correctly
- [ ] Check app on small screen (360px width)
- [ ] Check app on large screen (414px width)

### How to Test:
- Open `www/index.html` directly in Chrome browser on PC
- Use Chrome DevTools → Toggle device toolbar → Set to Pixel 5 or Galaxy S20

---

## ⏳ PHASE 13 — Play Store Compatibility
**Status:** ⏳ Pending

### 13A — Install Android Platform
```cmd
cordova platform add android
```
Requires:
- Java JDK 11 or 17 — https://adoptium.net
- Android Studio — https://developer.android.com/studio
- Set JAVA_HOME and ANDROID_HOME environment variables

### 13B — config.xml Finalization
- [x] Package ID: `com.schoolmanager.app`
- [x] Version: `1.0.0`
- [x] App name: `School Manager`
- [ ] Add `<icon>` tag pointing to app icon file
- [ ] Add `<splash>` tag pointing to splash screen
- [ ] Add description

### 13C — App Icon & Splash Screen
- Icon needed: `res/icon.png` — 1024x1024px (Cordova will auto-resize)
- Splash needed: `res/splash.png` — 2732x2732px
- Tool to create icons: https://icon.kitchen (free, generates all sizes)
- Add to config.xml:
```xml
<icon src="res/icon.png" />
<splash src="res/splash.png" />
```

### 13D — Android Permissions Cleanup
Current config.xml allows all intents — tighten before release:
```xml
<uses-permission android:name="android.permission.INTERNET" />
<!-- Only if needed — currently app is fully offline, may not need INTERNET -->
```

### 13E — Build Debug APK (for testing)
```cmd
cordova build android
```
APK will be at:
`platforms/android/app/build/outputs/apk/debug/app-debug.apk`

Install on phone:
- Enable "Install unknown apps" on your phone
- Transfer APK via USB or WhatsApp to yourself
- Install and test

### 13F — Build Release APK (for Play Store)
```cmd
cordova build android --release
```
Then sign the APK:
```cmd
keytool -genkey -v -keystore school-manager.keystore -alias schoolmanager -keyalg RSA -keysize 2048 -validity 10000
jarsigner -verbose -sigalg SHA1withRSA -digestalg SHA1 -keystore school-manager.keystore app-release-unsigned.apk schoolmanager
zipalign -v 4 app-release-unsigned.apk school-manager-release.apk
```
**Save the .keystore file safely — you need it for every future update**

### 13G — Play Store Account
- Google Play Developer account: one-time $25 fee
- Sign up: https://play.google.com/console
- Required for submission:
  - [ ] App icon 512x512px
  - [ ] Feature graphic 1024x500px
  - [ ] At least 2 screenshots (phone)
  - [ ] Short description (80 chars)
  - [ ] Full description (4000 chars)
  - [ ] Privacy Policy URL (required even for offline apps)
  - [ ] Content rating questionnaire
  - [ ] Target audience (13+ recommended for school app)

---

## ⏳ PHASE 14 — Multi-Language Support
**Status:** ⏳ Pending

### Plan:
- Add language selector in Settings (English / Hindi / Telugu)
- Store all UI strings in a `lang.js` file as objects
- On language change → replace all text nodes via JS
- No page reload needed
- Data stays unchanged (only UI labels change)

### Files to create:
- `js/lang.js` — all string translations

---

## ⏳ PHASE 15 — Google Drive Backup
**Status:** ⏳ Pending

### Requirements:
- Google Cloud Console account (free)
- Create project → Enable Google Drive API
- Create OAuth 2.0 Client ID (Android type)
- Add package name: `com.schoolmanager.app`
- Add SHA-1 fingerprint of your keystore

### Flow:
1. User taps "Backup to Google Drive"
2. App opens Google OAuth in browser
3. User signs in → grants Drive permission
4. App uploads backup JSON to user's Drive (`School Manager Backups/` folder)
5. For restore → user picks file from Drive

### Notes:
- Only needs internet at backup/restore time
- Daily use remains fully offline
- Each school backs up to their own Google account
- Guide will be provided when starting this phase

---

## ⏳ PHASE 16 — Performance & Polish
**Status:** ⏳ Pending

- [ ] Compress student photos before storing (canvas resize to max 200x200)
- [ ] Warn user when localStorage is getting full (>4MB)
- [ ] Add loading spinner for heavy operations
- [ ] Smooth page transition animations
- [ ] Pull to refresh on lists
- [ ] Haptic feedback on buttons (Android vibration API)

---

## Development Log

| Day | Action |
|---|---|
| Day 1-4 | v1 single-file version built and tested |
| Day 5 | Full clean multi-file rebuild started |
| Day 5 | config.xml updated, folder structure created |
| Day 6 | All JS modules built: db, auth, classes, students, fees, attendance, exams, reports, settings, app |
| Day 6 | index.html full SPA built with all bottom sheets |
| Day 6 | app.css full modern UI system written |
| Day 7 | Login flow fixed — removed school selector, added first-launch setup |
| Day 7 | Header fixed — removed duplicate school name, logout button redesigned |
| Day 7 | GitHub repo created and code pushed |
| Day 7 | development.md fully updated with all phases and next steps |
| Day 9 | Fixed dropdown overflow outside phone screen (sheet overflow-x hidden, select max-width 100%) |
| Day 9 | Added Staff Attendance tab in Attendance page (DB: staffAttendance key added) |
| Day 9 | Removed logout from topbar, added hamburger menu button in topbar |
| Day 9 | Logout moved to side drawer menu |
| Day 9 | Student gender changed to Male/Female/Other; added Blood Group and Secondary Mobile fields |
| Day 9 | Bottom nav updated: Home, Students, Fees, Expense (4 fixed items, Expenses visible directly) |

---

## Key Rules (MUST READ FOR ANY AGENT)

1. **Multi-file JS** — db.js, auth.js, classes.js, students.js, fees.js, attendance.js, exams.js, reports.js, settings.js, app.js
2. **No frameworks** — pure HTML, CSS, JavaScript only. No React, no jQuery, no Vue
3. **No CDN links** — everything must work offline, no external URLs in code
4. **No fetch() for local files** — Android Cordova blocks it. All HTML is in index.html
5. **db.js only** — never call localStorage directly in any other file
6. **Data isolation** — all keys prefixed with schoolId (except `schools` global key)
7. **Mobile first** — min width 360px, max width 480px centered
8. **Update this MD** after every session — modules table + development log
9. **Never break working features** — test existing flows before pushing
10. **Commit to GitHub** after every working session: `git add . && git commit -m "message" && git push`

---

## Current Status

**App Status:** ✅ Core fully built and on GitHub
**Currently:** Phase 12 — Testing & Bug Fixes
**Next Priority:**
1. 🐛 Test all flows, fix bugs (Phase 12)
2. 📱 Install Android platform + build APK (Phase 13A-E)
3. 🏪 Play Store submission (Phase 13F-G)
4. 🌐 Multi-language Hindi/Telugu (Phase 14)
5. ☁️ Google Drive backup (Phase 15)
6. ✨ Performance polish (Phase 16)
