# School Manager — Operations Guide

> Quick reference for day-to-day tasks. All commands run in PowerShell.

---

## SECTION 1 — LICENSE KEYS

### Create a new license key

**Step 1 — Generate a key**

Run this in PowerShell to get a random key:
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
Example output: `SM26-K9PL-3RVT-MW82`  
Copy this key — you'll need it in Step 2 and Step 3.

---

**Step 2 — Create the key file**

Create a new file at:
```
C:\Users\Pavan\Desktop\schoolApp\cloudflare\worker\scripts\newkey.json
```

Paste this content (edit schoolName, plan, durationDays):
```json
{
  "schoolName":   "Sunrise Public School",
  "plan":         "annual",
  "durationDays": 365,
  "createdAt":    "2026-06-14",
  "used":         false,
  "activatedAt":  null,
  "expiresAt":    null,
  "deviceId":     null
}
```

Plan options:

| plan value | durationDays | Price |
|---|---|---|
| `"monthly"` | `30` | ₹299–₹499 |
| `"quarterly"` | `90` | ₹799–₹1,199 |
| `"annual"` | `365` | ₹2,499–₹3,999 |
| `"lifetime"` | `3650` | ₹7,999–₹12,999 |

---

**Step 3 — Upload the key to Cloudflare**

Replace `SM26-K9PL-3RVT-MW82` with your generated key:
```powershell
cd C:\Users\Pavan\Desktop\schoolApp\cloudflare\worker
npx wrangler kv key put --binding=LICENSE_KEYS "SM26-K9PL-3RVT-MW82" --path="scripts/newkey.json" --preview false
```

**Step 4 — Send key to school**

Send the key via WhatsApp. School opens the app → enters the key → done.

---

### View a key (check status)

```powershell
cd C:\Users\Pavan\Desktop\schoolApp\cloudflare\worker
npx wrangler kv key get --binding=LICENSE_KEYS "SM26-K9PL-3RVT-MW82" --preview false
```

Shows: schoolName, plan, used (true/false), activatedAt, expiresAt, deviceId.

---

### List all keys

```powershell
cd C:\Users\Pavan\Desktop\schoolApp\cloudflare\worker
npx wrangler kv key list --binding=LICENSE_KEYS --preview false
```

Filter by year (e.g. only 2026 keys):
```powershell
npx wrangler kv key list --binding=LICENSE_KEYS --prefix "SM26-" --preview false
```

---

### Reset a key (school changed phone, support case)

**Step 1 — Create a reset file**

Create a file at:
```
C:\Users\Pavan\Desktop\schoolApp\cloudflare\worker\scripts\reset.json
```

Paste this (keep original schoolName, plan, durationDays):
```json
{
  "schoolName":   "Sunrise Public School",
  "plan":         "annual",
  "durationDays": 365,
  "createdAt":    "2026-06-14",
  "used":         false,
  "activatedAt":  null,
  "expiresAt":    null,
  "deviceId":     null
}
```

**Step 2 — Upload**
```powershell
cd C:\Users\Pavan\Desktop\schoolApp\cloudflare\worker
npx wrangler kv key put --binding=LICENSE_KEYS "SM26-K9PL-3RVT-MW82" --path="scripts/reset.json" --preview false
```

School can now re-activate on their new device.

---

### Renew a school's license (they paid again)

Generate a brand new key (Step 1 above), create a new key file with the new duration, upload it, send to school. They enter it in the app — the old license is replaced automatically.

---

### Delete a key (revoke access)

```powershell
cd C:\Users\Pavan\Desktop\schoolApp\cloudflare\worker
npx wrangler kv key delete --binding=LICENSE_KEYS "SM26-K9PL-3RVT-MW82" --preview false
```

> Note: if the school already activated, their app keeps working until the JWT expires. This only blocks future activations.

---

### Test backend is working

```powershell
Invoke-RestMethod -Uri "https://school-manager-license.pavan-school-manager.workers.dev/health" -Method GET
```
Expected: `ok: True`

---

## SECTION 2 — PUSH NOTIFICATIONS

### Change notification messages

Open this file:
```
C:\Users\Pavan\Desktop\schoolApp\cloudflare\worker\src\index.js
```

Find the `REMINDERS` array near the top (around line 10):
```js
const REMINDERS = [
  { title: "📋 Attendance Reminder",   body: "Mark today's attendance before the day ends!" },
  { title: "💰 Fee Collections",       body: "Update today's fee collections and payments." },
  { title: "📝 Exam Records",          body: "Don't forget to add today's exam scores." },
  { title: "🔄 Student Data",          body: "Keep your student records up to date." },
  { title: "📊 Daily Reports",         body: "Check today's summary in the Reports section." },
  { title: "🏫 School Records",        body: "A quick reminder to update your school data today." },
  { title: "📅 Daily Update",          body: "Have you updated today's class records?" },
  { title: "💡 Quick Reminder",        body: "Log today's expenses and income in the app." },
];
```

- To **add** a message: copy any line, paste it, change the title and body text.
- To **edit** a message: change the title or body text directly.
- To **delete** a message: remove the line.

After editing, deploy:
```powershell
cd C:\Users\Pavan\Desktop\schoolApp\cloudflare\worker
npx wrangler deploy
```

Done — takes ~10 seconds to go live.

---

### Change notification timings

Open this file:
```
C:\Users\Pavan\Desktop\schoolApp\cloudflare\worker\wrangler.toml
```

Find the `[triggers]` section at the bottom:
```toml
[triggers]
crons = [
  "30 3 * * *",    # 9:00am IST
  "30 8 * * *",    # 2:00pm IST
  "30 12 * * *",   # 6:00pm IST
]
```

Times are in UTC. IST = UTC + 5:30. Quick reference:

| Want to send at (IST) | Write this |
|---|---|
| 7:30am | `"0 2 * * *"` |
| 8:00am | `"30 2 * * *"` |
| 9:00am | `"30 3 * * *"` |
| 12:00pm (noon) | `"30 6 * * *"` |
| 2:00pm | `"30 8 * * *"` |
| 4:00pm | `"30 10 * * *"` |
| 6:00pm | `"30 12 * * *"` |
| 8:00pm | `"30 14 * * *"` |

- To **add** a time: add a new line inside the `crons = [ ]` block.
- To **remove** a time: delete the line.
- To **change** a time: edit the cron string.

After editing, deploy:
```powershell
cd C:\Users\Pavan\Desktop\schoolApp\cloudflare\worker
npx wrangler deploy
```

---

### View registered device tokens (who's enrolled)

```powershell
cd C:\Users\Pavan\Desktop\schoolApp\cloudflare\worker
npx wrangler kv key list --binding=FCM_TOKENS --preview false
```

Each entry is one school's device. Count = number of schools receiving notifications.

---

### Remove a device token manually

```powershell
cd C:\Users\Pavan\Desktop\schoolApp\cloudflare\worker
npx wrangler kv key delete --binding=FCM_TOKENS "license:SM26-K9PL-3RVT-MW82" --preview false
```

> Stale tokens (uninstalled apps) are auto-removed by the Worker when FCM reports them as invalid.

---

### View live notification logs

```powershell
cd C:\Users\Pavan\Desktop\schoolApp\cloudflare\worker
npx wrangler tail
```

When a cron fires you'll see: `FCM cron done — sent: 12, failed: 0, removed stale: 1`

---

## SECTION 3 — DEPLOY & ROLLBACK

### Deploy after any change to worker code or wrangler.toml

```powershell
cd C:\Users\Pavan\Desktop\schoolApp\cloudflare\worker
npx wrangler deploy
```

### Rollback if something breaks

```powershell
cd C:\Users\Pavan\Desktop\schoolApp\cloudflare\worker
npx wrangler rollback
```

---

## SECTION 4 — TROUBLESHOOTING

| Problem | Fix |
|---|---|
| "Invalid license key" | Check spelling with `kv key get` |
| "Already activated on another device" | Reset the key (see Section 1 → Reset) |
| School not getting notifications | Check `kv key list --binding=FCM_TOKENS` — token must exist |
| Notifications stopped for everyone | Run `npx wrangler tail` and check for errors |
| Worker returns 500 error | Run `npx wrangler secret list` — confirm JWT_SECRET and FCM_SERVICE_ACCOUNT exist |
| `wrangler deploy` fails with auth error | Run `npx wrangler login` first |
