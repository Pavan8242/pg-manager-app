# Push Notifications — School Manager

> Plan for sending automatic daily reminder notifications to all schools using
> Firebase Cloud Messaging (FCM) + Cloudflare Workers Cron.
> **Total cost: ₹0/month**

---

## What We Are Building

A system where Cloudflare Worker automatically sends 2–3 reminder notifications
per day to every school that has the app installed.

Example messages:
- "📋 Mark today's attendance before the day ends!"
- "💰 Update today's fee collections"
- "📝 Don't forget to add today's exam records"
- "🔄 Keep your student data up to date"

---

## How It Works (Big Picture)

```
School installs app
        ↓
App registers with FCM → gets a unique device token
        ↓
App sends token to Cloudflare Worker → saved in KV (FCM_TOKENS)
        ↓
Every day at 9am, 2pm, 6pm (cron triggers)
        ↓
Worker picks a random reminder message
        ↓
Worker reads all tokens from KV
        ↓
Worker calls FCM API → notifications delivered to all schools
        ↓
School sees notification even if app is closed
```

---

## Cost Breakdown

| Service | Usage | Cost |
|---|---|---|
| Firebase Cloud Messaging | Unlimited messages | **Free forever** |
| Cloudflare Workers (cron) | 3 triggers/day | **Free** (5 cron triggers allowed) |
| Cloudflare KV (token store) | ~500 tokens, read 3×/day | **Free** (100k reads/day allowed) |
| Firebase project | Just for credentials | **Free** |

**Total: ₹0/month at any scale.**

---

## Components to Build

### 1. Firebase Project Setup (One-time, manual)
- Create a Firebase project at console.firebase.google.com
- Register the Android app (`com.schoolmanager.app`)
- Download `google-services.json` → place in `android/app/`
- Copy the **FCM Server Key** → store as Cloudflare Worker secret

### 2. App Changes — Register FCM Token
**File: `src/utils/fcm.js`** (new file)
- On app launch, request notification permission
- Get FCM device token using `@capacitor-firebase/messaging` plugin
- Send token to Worker endpoint `POST /register-token`
- Store token locally so we don't re-register every launch

**File: `src/main.jsx`** (small addition)
- Call `registerFCMToken()` on app start, after license check passes

### 3. Worker Changes — Token Storage + Cron Sender
**File: `cloudflare/worker/src/index.js`** (additions)

New endpoint: `POST /register-token`
- Receives `{ licenseKey, fcmToken }`
- Saves token into a new KV namespace `FCM_TOKENS` under the license key
- Updates token if already exists (handles reinstalls)

New cron handler:
- Fires 3 times daily (9am, 2pm, 6pm IST = 3:30am, 8:30am, 12:30pm UTC)
- Picks a random message from a preset list
- Lists all tokens from `FCM_TOKENS` KV
- Sends a batch notification to FCM API
- Logs success/failure count

### 4. Worker Config — `wrangler.toml`
- Add new KV namespace `FCM_TOKENS`
- Add 3 cron trigger schedules
- Add `FCM_SERVER_KEY` as a Worker secret (via `wrangler secret put`)

---

## Step-by-Step Implementation Plan

### Step 1 — Firebase Setup (manual, ~20 min)
1. Go to [console.firebase.google.com](https://console.firebase.google.com)
2. Click **Add project** → name it `school-manager`
3. Disable Google Analytics (not needed) → Create project
4. Click **Android** icon → register app with package `com.schoolmanager.app`
5. Download `google-services.json`
6. Place it at `android/app/google-services.json`
7. Go to **Project Settings → Cloud Messaging** → copy the **Server key**
8. Run: `cd cloudflare/worker && npx wrangler secret put FCM_SERVER_KEY`
   → paste the server key when prompted

### Step 2 — Install Capacitor Firebase Messaging Plugin (~10 min)
```powershell
cd C:\Users\Pavan\Desktop\schoolApp
npm install @capacitor-firebase/messaging
npx cap sync android
```

Then in `android/build.gradle` (project level), confirm this line exists:
```gradle
classpath 'com.google.gms:google-services:4.4.0'
```

And in `android/app/build.gradle` (app level), at the very bottom:
```gradle
apply plugin: 'com.google.gms.google-services'
```

### Step 3 — Create `src/utils/fcm.js`
New utility file that:
- Checks/requests notification permission
- Gets FCM token from the plugin
- POSTs token to Worker `/register-token`
- Caches token in localStorage to avoid re-sending every launch

### Step 4 — Update `src/main.jsx`
Add one call after license is confirmed valid:
```js
import { registerFCMToken } from "./utils/fcm.js";
// call after license check passes
registerFCMToken();
```

### Step 5 — Add `/register-token` to Worker
New endpoint in `cloudflare/worker/src/index.js`:
- `POST /register-token` with body `{ licenseKey, fcmToken }`
- Validates license key exists in `LICENSE_KEYS` KV
- Saves/updates token in `FCM_TOKENS` KV

### Step 6 — Add Cron Handler to Worker
New `scheduled` export in `cloudflare/worker/src/index.js`:
```js
export default {
  async fetch(request, env) { ... },   // existing
  async scheduled(event, env, ctx) {   // new
    ctx.waitUntil(sendDailyReminder(env));
  },
};
```

`sendDailyReminder(env)`:
- Picks random message from list of ~10 reminders
- Lists all keys from `FCM_TOKENS` KV (batched, max 1000 per call)
- Sends multicast request to FCM API
- Removes any tokens that FCM reports as invalid (uninstalled apps)

### Step 7 — Update `wrangler.toml`
```toml
# New KV namespace for FCM tokens
[[kv_namespaces]]
binding    = "FCM_TOKENS"
id         = "<run: wrangler kv namespace create FCM_TOKENS>"
preview_id = "<run: wrangler kv namespace create FCM_TOKENS --preview>"

# Cron triggers — times in UTC (IST = UTC+5:30)
[triggers]
crons = [
  "30 3 * * *",    # 9:00am IST
  "30 8 * * *",    # 2:00pm IST
  "30 12 * * *",   # 6:00pm IST
]
```

### Step 8 — Deploy & Test
```powershell
# Create the new KV namespace
cd cloudflare/worker
npx wrangler kv namespace create FCM_TOKENS
npx wrangler kv namespace create FCM_TOKENS --preview
# Paste IDs into wrangler.toml

# Deploy updated worker
npx wrangler deploy

# Test cron manually (triggers the scheduled handler once)
npx wrangler dev --test-scheduled
# Then in browser: http://localhost:8787/__scheduled?cron=*+*+*+*+*
```

---

## Reminder Messages List (Editable)

These will live directly in the Worker code. Easy to add/change anytime:

```js
const REMINDERS = [
  { title: "📋 Attendance", body: "Mark today's attendance before the day ends!" },
  { title: "💰 Fees",       body: "Update today's fee collections and payments." },
  { title: "📝 Records",    body: "Add today's exam scores or class notes." },
  { title: "🔄 Data",       body: "Keep student records up to date." },
  { title: "📊 Reports",    body: "Check today's summary in Reports." },
  { title: "🏫 School",     body: "A quick reminder to update school records today." },
];
```

You can change these anytime and redeploy without touching the app.

---

## Files to Create / Modify

| File | Change |
|---|---|
| `src/utils/fcm.js` | **New** — FCM token registration utility |
| `src/main.jsx` | **Modify** — call `registerFCMToken()` on launch |
| `cloudflare/worker/src/index.js` | **Modify** — add `/register-token` endpoint + cron handler |
| `cloudflare/worker/wrangler.toml` | **Modify** — add `FCM_TOKENS` KV + cron schedules |
| `android/app/google-services.json` | **New** — downloaded from Firebase (manual step) |
| `android/app/build.gradle` | **Modify** — apply google-services plugin (manual step) |

---

## What You Do Manually (One-Time)

1. Create Firebase project and download `google-services.json`
2. Place `google-services.json` in `android/app/`
3. Run `wrangler secret put FCM_SERVER_KEY` and paste Firebase server key
4. Run `wrangler kv namespace create FCM_TOKENS` and update `wrangler.toml`
5. Open Android Studio and rebuild the APK

Everything else is code — I will write it all.

---

## Notes

- Notifications only work on the **installed APK** — not in the browser dev mode
- Schools that uninstall the app → their token becomes invalid → Worker auto-removes it
- You can send a **custom one-off message** anytime by calling the Worker directly
- Cron timing can be adjusted anytime in `wrangler.toml` without touching the app
- No notification is sent during the 30-day free trial (token only registers after license activation) — **optional, can be changed**
