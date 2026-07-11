# School Manager — Admin Panel

A single-page admin dashboard for managing licenses, devices, and push notifications
for the School Manager app.

## Deploy Options

### Option A — Netlify (recommended, free)
1. Go to https://app.netlify.com
2. Click **"Add new site" → "Deploy manually"**
3. Drag and drop the **`admin-panel/`** folder into the upload box
4. Done — you get a URL like `https://school-manager-admin.netlify.app`

### Option B — GitHub Pages
1. Push this repo to GitHub (if not already)
2. Go to repo **Settings → Pages**
3. Source: **Deploy from a branch**
4. Branch: `main`, Folder: `/admin-panel`
5. Done — URL: `https://<your-username>.github.io/<repo>/admin-panel/`

### Option C — Local (no hosting needed)
Just open `index.html` directly in any browser. Everything works offline
(except the actual API calls to the Cloudflare Worker).

---

## First Login

| Field | Value |
|---|---|
| Worker URL | `https://school-manager-license.pavan-school-manager.workers.dev` |
| Admin Secret | Whatever you set via `npx wrangler secret put ADMIN_SECRET` |

The panel remembers your login in `localStorage` — you won't need to re-enter it.

---

## Worker — New Endpoints Added

| Method | Path | Description |
|---|---|---|
| `GET`    | `/admin/licenses`           | List all license keys |
| `POST`   | `/admin/licenses`           | Create a new license key |
| `DELETE` | `/admin/licenses/:key`      | Delete a license key |
| `GET`    | `/admin/devices`            | List all registered devices |
| `POST`   | `/admin/send-notification`  | Send FCM push notification |

All admin endpoints require: `Authorization: Bearer <ADMIN_SECRET>`

### Create License — POST Body
```json
{
  "schoolName":   "St. Mary's High School",
  "plan":         "annual",
  "durationDays": 365,
  "notes":        "WhatsApp: 9876543210",
  "licenseKey":   "SM-CUSTOM-KEY-HERE"
}
```
`plan` options: `monthly` | `quarterly` | `annual` | `lifetime` | `custom`
`licenseKey` is optional — auto-generated as `SM-XXXX-XXXX-XXXX` if omitted.

### Send Notification — POST Body
```json
{
  "target": "all",
  "title":  "Fee Reminder",
  "body":   "Please update fee collections today."
}
```
`target` options:
- `"all"` — every registered device
- `"license:SM-XXXX-XXXX-XXXX"` — one school by license key
- `"device:dev_abc123"` — one device by device ID

---

## Deploy the Worker

```bash
cd cloudflare/worker
npx wrangler deploy
```

Set secrets:
```bash
npx wrangler secret put ADMIN_SECRET
npx wrangler secret put JWT_SECRET
npx wrangler secret put FCM_SERVICE_ACCOUNT
```
