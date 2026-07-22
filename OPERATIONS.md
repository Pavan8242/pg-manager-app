# PG Manager — Operations Guide

> Quick reference for day-to-day tasks. All commands run in PowerShell.

---

## SECTION 1 — LICENSE KEYS

### Generate a new license key

Run in PowerShell to generate a key:
```powershell
$chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
$key = "PGM-"
1..3 | ForEach-Object {
    $group = -join (1..4 | ForEach-Object { $chars[(Get-Random -Maximum $chars.Length)] })
    $key += $group + "-"
}
$key = $key.TrimEnd("-")
Write-Host $key
```
Example output: `PGM-K9PL-3RVT-MW82`

---

### Create and upload a key

**Step 1 — Create the key file**

Create `cloudflare/worker/scripts/newkey.json`:
```json
{
  "propertyName": "Green Valley PG",
  "plan":         "annual",
  "durationDays": 365,
  "createdAt":    "2026-07-22",
  "used":         false,
  "activatedAt":  null,
  "expiresAt":    null,
  "deviceId":     null
}
```

Plan options:

| plan | durationDays | Suggested Price |
|---|---|---|
| `"monthly"` | `30` | ₹299–₹499 |
| `"quarterly"` | `90` | ₹799–₹1,199 |
| `"annual"` | `365` | ₹2,499–₹3,999 |
| `"lifetime"` | `36500` | ₹7,999–₹12,999 |

**Step 2 — Upload to Cloudflare KV**
```powershell
cd C:\Users\Pavan\Desktop\apps\PgManagerApp\cloudflare\worker
npx wrangler kv key put --binding=LICENSE_KEYS "PGM-K9PL-3RVT-MW82" --path="scripts/newkey.json" --preview false
```

**Step 3 — Send to PG owner**
Send the key via WhatsApp. Owner opens the app → enters the key → done.

---

### View a key (check activation status)
```powershell
cd C:\Users\Pavan\Desktop\apps\PgManagerApp\cloudflare\worker
npx wrangler kv key get --binding=LICENSE_KEYS "PGM-K9PL-3RVT-MW82" --preview false
```

### List all keys
```powershell
npx wrangler kv key list --binding=LICENSE_KEYS --preview false
# Filter by year:
npx wrangler kv key list --binding=LICENSE_KEYS --prefix "PGM-" --preview false
```

### Reset a key (owner changed phone)
Create `scripts/reset.json` with `"used": false, "activatedAt": null, "expiresAt": null, "deviceId": null` and re-upload with the same key name. Owner can activate on new device.

### Renew a license
Generate a new key, create its file with the new duration, upload it, send to owner. Old JWT expires naturally.

### Delete a key (revoke access)
```powershell
npx wrangler kv key delete --binding=LICENSE_KEYS "PGM-K9PL-3RVT-MW82" --preview false
```

### Test worker health
```powershell
Invoke-RestMethod -Uri "https://pg-manager-license.<your-subdomain>.workers.dev/health" -Method GET
```
Expected: `ok: True`

---

## SECTION 2 — PUSH NOTIFICATIONS

### Change notification messages

Open `cloudflare/worker/src/index.js` and find the `REMINDERS` array:
```js
const REMINDERS = [
  { title: "💰 Rent Reminder",    body: "Check today's rent collections and pending payments." },
  { title: "🏠 Tenant Update",    body: "Keep your tenant records up to date." },
  { title: "🔧 Maintenance",      body: "Check if there are any pending maintenance requests." },
  { title: "📊 Daily Summary",    body: "Review today's income and expenses." },
  { title: "💡 Quick Reminder",   body: "Update today's payments and tenant activity." },
];
```

After editing, deploy:
```powershell
cd C:\Users\Pavan\Desktop\apps\PgManagerApp\cloudflare\worker
npx wrangler deploy
```

### Change notification timings

Open `cloudflare/worker/wrangler.toml` → edit `[triggers]` crons block.
Times are in UTC (IST = UTC + 5:30).

| Want (IST) | Cron string |
|---|---|
| 9:00am | `"30 3 * * *"` |
| 2:00pm | `"30 8 * * *"` |
| 6:00pm | `"30 12 * * *"` |

Redeploy after any change.

---

### View registered device tokens
```powershell
npx wrangler kv key list --binding=FCM_TOKENS --preview false
```

### Remove a stale device token
```powershell
npx wrangler kv key delete --binding=FCM_TOKENS "license:PGM-K9PL-3RVT-MW82" --preview false
```

### Watch live notification logs
```powershell
cd C:\Users\Pavan\Desktop\apps\PgManagerApp\cloudflare\worker
npx wrangler tail
```

---

## SECTION 3 — DEPLOY & ROLLBACK

```powershell
# Deploy
cd C:\Users\Pavan\Desktop\apps\PgManagerApp\cloudflare\worker
npx wrangler deploy

# Rollback
npx wrangler rollback
```

### Required secrets (set once)
```powershell
npx wrangler secret put JWT_SECRET
npx wrangler secret put FCM_SERVICE_ACCOUNT
npx wrangler secret put ADMIN_SECRET
```

---

## SECTION 4 — TROUBLESHOOTING

| Problem | Fix |
|---|---|
| "Invalid license key" | Run `kv key get` to check the key exists and spelling |
| "Already activated on another device" | Reset the key (Section 1 → Reset) |
| Owner not getting notifications | Check `kv key list --binding=FCM_TOKENS` — token must exist |
| Notifications stopped for everyone | Run `npx wrangler tail` — check for errors |
| Worker returns 500 | Run `npx wrangler secret list` — JWT_SECRET and FCM_SERVICE_ACCOUNT must exist |
| `wrangler deploy` auth error | Run `npx wrangler login` first |
