# School Manager — Licensing Operations Guide

> Complete reference for managing plans, keys, backend health, dev vs prod, and day-to-day operations.

---

## 1. System Architecture Overview

```
School's Phone (Android APK)
  └── App launches
  └── Checks sm_install_date → 30-day free trial
  └── Trial over → Activation Screen
  └── User enters license key
  └── App calls POST /activate (internet, one time only)
        ↓
Cloudflare Worker (prod)
https://school-manager-license.pavan-school-manager.workers.dev/activate
  └── Reads key from KV namespace (LICENSE_KEYS)
  └── Validates: exists? used? device match?
  └── Marks key as used, sets expiresAt
  └── Returns signed JWT
        ↓
App stores JWT in localStorage (sm_license_token)
App works fully offline from here
Every launch: decode JWT locally, check expiresAt
```

---

## 2. Environments — Dev vs Prod

### Two completely separate environments

| | Development (local) | Production (live) |
|---|---|---|
| Worker runs at | `http://localhost:8787` | `https://school-manager-license.pavan-school-manager.workers.dev` |
| KV namespace | Preview KV (`a13a8f8fb01e4b6ab64bd62be8b69e81`) | Production KV (`816aae5e45634a47971e87f0614c8391`) |
| JWT secret | Set in `.dev.vars` file | Set via `wrangler secret put JWT_SECRET` |
| How to start | `cd cloudflare/worker && npm run dev` | Already live, always on |
| App URL in constants.js | `http://localhost:8787/activate` | `https://...workers.dev/activate` |

### How to switch between dev and prod in the app

In `src/constants.js`:

```js
// For local testing (wrangler dev running):
export const ACTIVATION_URL = "http://localhost:8787/activate";

// For production (real schools):
export const ACTIVATION_URL = "https://school-manager-license.pavan-school-manager.workers.dev/activate";
```

**Always switch back to production before building the APK.**

### Setting up the dev JWT secret

Create a file `cloudflare/worker/.dev.vars` (never commit this to git):

```
JWT_SECRET=same_secret_as_production
```

This is automatically picked up by `wrangler dev`.

---

## 3. Subscription Plans

### Plan definitions

Plans are defined by the `durationDays` field in each KV license record.
There is no plan table — a plan is just a number of days + a label.

| Plan | durationDays | Suggested Price |
|---|---|---|
| Trial extension | 30 | Free / goodwill |
| Monthly | 30 | ₹299 – ₹499 |
| Quarterly | 90 | ₹799 – ₹1,199 |
| Annual | 365 | ₹2,499 – ₹3,999 |
| Lifetime | 3650 (10 years) | ₹7,999 – ₹12,999 |

### Adding a new plan type

No code changes needed. Just use a different `durationDays` when creating the key.
The `plan` field in the KV record is a label shown in the JWT — purely informational.

---

## 4. How to Add a License Key (Issue to a School)

### Method 1 — Script (recommended)

```powershell
cd C:\Users\Pavan\Desktop\schoolApp\cloudflare\worker

# Generate the wrangler command
node scripts/add-license.js SM25-ABCD-1234-WXYZ "Sunrise Public School" annual 365
```

This prints the exact command to run. Copy and run it:

```powershell
npx wrangler kv key put --binding=LICENSE_KEYS "SM25-ABCD-1234-WXYZ" --path="scripts/temp-key.json" --preview false
```

### Method 2 — Manual JSON file

1. Create a file e.g. `scripts/mykey.json`:

```json
{
  "schoolName": "Sunrise Public School",
  "plan": "annual",
  "durationDays": 365,
  "createdAt": "2026-06-13",
  "used": false,
  "activatedAt": null,
  "expiresAt": null,
  "deviceId": null
}
```

2. Run:

```powershell
cd C:\Users\Pavan\Desktop\schoolApp\cloudflare\worker
npx wrangler kv key put --binding=LICENSE_KEYS "SM25-ABCD-1234-WXYZ" --path="scripts/mykey.json" --preview false
```

### Key format rules

- Format: `XXXX-XXXX-XXXX-XXXX` (16 characters, 4 groups of 4)
- Use only: `A-Z`, `0-9` — avoid `0`, `O`, `1`, `I` (confusing to type)
- Prefix with year: `SM26-` for 2026 keys
- Example good key: `SM26-K9PL-3RVT-MW82`

### How to generate a random key (PowerShell)

```powershell
$chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
$key = "SM26-"
1..3 | ForEach-Object {
    $group = -join (1..4 | ForEach-Object { $chars[(Get-Random -Maximum $chars.Length)] })
    $key += $group + "-"
}
$key = $key.TrimEnd("-")
Write-Host $key
```

---

## 5. How to Check Backend is Live

### Quick health check

```powershell
Invoke-RestMethod -Uri "https://school-manager-license.pavan-school-manager.workers.dev/health" -Method GET
```

Expected response: `ok: True`

If it returns an error or times out → worker is down (rare with Cloudflare, but possible during deployments).

### Test a full activation

```powershell
Invoke-RestMethod `
  -Uri "https://school-manager-license.pavan-school-manager.workers.dev/activate" `
  -Method POST `
  -ContentType "application/json" `
  -Body '{"licenseKey":"SM25-TEST-0000-TEST","deviceId":"health-check-001"}'
```

Expected: a JWT token string starting with `eyJ...`

If you get `{ error: "Invalid license key" }` — the test key needs to be reset (see §6).
If you get a network error — worker is down.

### Check from Cloudflare Dashboard

1. Go to [dash.cloudflare.com](https://dash.cloudflare.com)
2. Workers & Pages → `school-manager-license`
3. Metrics tab shows: requests, errors, CPU time over last 24h/7d

---

## 6. How to Manage Existing Keys

### View a key

```powershell
cd C:\Users\Pavan\Desktop\schoolApp\cloudflare\worker
npx wrangler kv key get --binding=LICENSE_KEYS "SM25-ABCD-1234-WXYZ" --preview false
```

Shows the full JSON record including `used`, `activatedAt`, `expiresAt`, `deviceId`.

### List all keys

```powershell
npx wrangler kv key list --binding=LICENSE_KEYS --preview false
```

Shows all key names (not values). Add `--prefix SM26-` to filter by year.

### Reset a key (mark as unused — for support cases)

Create the reset file again with `used: false` and run the put command:

```powershell
# First get current data, edit it, then put it back
npx wrangler kv key get --binding=LICENSE_KEYS "SM25-ABCD-1234-WXYZ" --preview false
# Edit the JSON to set "used": false, "activatedAt": null, "expiresAt": null, "deviceId": null
# Then put it back:
npx wrangler kv key put --binding=LICENSE_KEYS "SM25-ABCD-1234-WXYZ" --path="scripts/reset-key.json" --preview false
```

### Revoke a key (hard delete — school loses access on next activation attempt)

```powershell
npx wrangler kv key delete --binding=LICENSE_KEYS "SM25-ABCD-1234-WXYZ" --preview false
```

Note: If the school already activated and has a valid JWT, revoking the KV key does NOT immediately lock them out. The JWT will keep working until it expires. To immediately lock them out — there is currently no mechanism for that (by design, for offline support). The next renewal will fail.

### Renew a school's license (they pay again)

1. Create a new key with the new duration
2. Send the new key to the school via WhatsApp/email
3. School enters the new key in the app → new JWT with new `expiresAt`
4. Old JWT is overwritten

---

## 7. Deploying Changes to the Worker

### When do you need to deploy?

Only when you change `cloudflare/worker/src/index.js`. App-side changes don't need a worker deploy.

### Deploy command

```powershell
cd C:\Users\Pavan\Desktop\schoolApp\cloudflare\worker
npx wrangler deploy
```

Takes ~10 seconds. The new version is live globally immediately.

### Verify deployment

```powershell
npx wrangler deployments list
```

Shows the 3 most recent deployments with timestamps.

### Rollback if something breaks

```powershell
npx wrangler rollback
```

Reverts to the previous deployment instantly.

---

## 8. Dev vs Prod — Complete Workflow

### Daily development workflow

```
1. Make changes to worker code (cloudflare/worker/src/index.js)
2. Start local worker:
     cd cloudflare/worker
     npm run dev
3. In constants.js → change ACTIVATION_URL to http://localhost:8787/activate
4. Run app:
     cd C:\Users\Pavan\Desktop\schoolApp
     npm run dev
5. Test activation with a preview-namespace key
6. When satisfied → deploy worker:
     cd cloudflare/worker
     npx wrangler deploy
7. In constants.js → change ACTIVATION_URL back to production URL
8. Build APK:
     npm run sync
```

### Building the APK for distribution

```powershell
# 1. Make sure ACTIVATION_URL in constants.js points to production
# 2. Build and sync
cd C:\Users\Pavan\Desktop\schoolApp
npm run sync
# 3. Open Android Studio
npx cap open android
# 4. In Android Studio: Build → Generate Signed APK
```

---

## 9. Test License Keys

Keep these keys reserved for testing — always reset them after use:

| Key | Purpose | Duration |
|---|---|---|
| `SM25-TEST-0000-TEST` | End-to-end activation test | 365 days |
| `SM25-TEST-0001-EXPR` | Expiry testing | 2 days |
| `SM25-TEST-0002-TRAL` | Trial flow testing | 30 days |

### Reset the main test key

```powershell
cd C:\Users\Pavan\Desktop\schoolApp\cloudflare\worker
npx wrangler kv key put --binding=LICENSE_KEYS "SM25-TEST-0000-TEST" --path="scripts/test-key.json" --preview false
```

### Create a 2-day expiry key for testing banners

Create `scripts/expire-key.json`:
```json
{
  "schoolName": "Expiry Test School",
  "plan": "trial",
  "durationDays": 2,
  "createdAt": "2026-06-13",
  "used": false,
  "activatedAt": null,
  "expiresAt": null,
  "deviceId": null
}
```

```powershell
npx wrangler kv key put --binding=LICENSE_KEYS "SM25-TEST-0001-EXPR" --path="scripts/expire-key.json" --preview false
```

Activate this in the app → license expires in 2 days → renewal banner appears.

---

## 10. localStorage Keys Reference

These are the keys stored on the school's device:

| Key | Value | Purpose |
|---|---|---|
| `sm_install_date` | `"YYYY-MM-DD"` | First install date — starts 30-day trial |
| `sm_license_token` | JWT string | License token from server |
| `sm_device_id` | `"dev_xxx..."` | Stable device identifier |
| `sm_autobackup_enabled` | `"true"/"false"` | Auto-backup setting |
| `sm_autobackup_lastdate` | `"YYYY-MM-DD"` | Last successful backup date |
| `sm_autobackup_drive` | `"true"/"false"` | Google Drive backup enabled |
| `sm_gdrive_token` | JSON object | Google OAuth token |

---

## 11. KV Record Schema

Every key in the `LICENSE_KEYS` KV namespace has this shape:

```json
{
  "schoolName":  "Sunrise Public School",
  "plan":        "annual",
  "durationDays": 365,
  "createdAt":   "2026-06-13",
  "used":        false,
  "activatedAt": null,
  "expiresAt":   null,
  "deviceId":    null
}
```

After activation:

```json
{
  "schoolName":  "Sunrise Public School",
  "plan":        "annual",
  "durationDays": 365,
  "createdAt":   "2026-06-13",
  "used":        true,
  "activatedAt": "2026-06-13",
  "expiresAt":   "2027-06-13",
  "deviceId":    "dev_abc123xyz"
}
```

---

## 12. JWT Token Structure

The JWT returned by the worker decodes to:

```json
{
  "schoolName":  "Sunrise Public School",
  "licenseKey":  "SM26-ABCD-1234-WXYZ",
  "plan":        "annual",
  "activatedAt": "2026-06-13",
  "expiresAt":   "2027-06-13",
  "exp":         1781000000,
  "iat":         1749464000
}
```

The app decodes this client-side (base64 decode of middle segment) to check `expiresAt`.
The server signs it with `JWT_SECRET` — the app cannot fake or modify it.

---

## 13. Wrangler Commands Quick Reference

```powershell
# All commands run from: cloudflare/worker directory

# Start local dev server
npm run dev

# Deploy to production
npx wrangler deploy

# View recent deployments
npx wrangler deployments list

# Rollback to previous version
npx wrangler rollback

# View live logs (tail)
npx wrangler tail

# KV — add a key
npx wrangler kv key put --binding=LICENSE_KEYS "KEY" --path="file.json" --preview false

# KV — get a key
npx wrangler kv key get --binding=LICENSE_KEYS "KEY" --preview false

# KV — list all keys
npx wrangler kv key list --binding=LICENSE_KEYS --preview false

# KV — delete a key
npx wrangler kv key delete --binding=LICENSE_KEYS "KEY" --preview false

# Secrets — set JWT secret
npx wrangler secret put JWT_SECRET

# Secrets — list secrets
npx wrangler secret list
```

---

## 14. Troubleshooting

| Problem | Cause | Fix |
|---|---|---|
| "Invalid license key" | Key not in KV or typo | Check key with `kv key get`, verify spelling |
| "Already activated on another device" | deviceId mismatch | Reset key with `used: false, deviceId: null` |
| "Could not connect to server" | No internet on school's device | School needs internet for activation only |
| JWT shows as expired immediately | Wrong `durationDays` | Check KV record, recreate key with correct days |
| Activation works but app still shows trial screen | Old `sm_install_date` overriding | Check if token stored: open DevTools, look for `sm_license_token` |
| Worker returns 500 | JWT_SECRET not set | Run `wrangler secret put JWT_SECRET` |
| `wrangler deploy` fails | Auth expired | Run `wrangler login` again |
| Trial resets after reinstall + import | Old backup without `installDate` | Pre-v2 backup — tell school to activate normally |

---

## 15. Security Notes

- **JWT_SECRET** — never share, never put in code or wrangler.toml. Only set via `wrangler secret put`.
- **KV keys** — treat like a database of paying customers. Don't share wrangler access.
- **Device lock** — each key can only activate on one device. To transfer to a new phone: reset `deviceId: null` in KV, school re-activates on new device.
- **Trial bypass** — backup import carries `installDate` so reinstall doesn't reset trial. The only real bypass on Android APK is a rooted device.
- **Key revocation** — deleting a KV key prevents future activation but doesn't break existing valid JWTs. By design — offline apps must keep working.

---

## 16. File Locations Quick Reference

```
schoolApp/
├── src/
│   ├── constants.js              ← ACTIVATION_URL lives here
│   ├── utils/
│   │   ├── license.js            ← App-side JWT decode, trial logic
│   │   ├── autoBackup.js         ← Auto-backup orchestrator
│   │   └── googleDrive.js        ← Google Drive OAuth + upload
│   └── pages/
│       └── ActivationPage.jsx    ← License key entry screen
└── cloudflare/
    └── worker/
        ├── src/index.js          ← Worker code (activation endpoint)
        ├── wrangler.toml         ← KV namespace IDs, worker name
        ├── .dev.vars             ← Local JWT_SECRET (never commit)
        └── scripts/
            ├── add-license.js    ← Key generation helper
            ├── test-key.json     ← Reset file for SM25-TEST-0000-TEST
            └── expire-key.json   ← 2-day expiry test key
```
