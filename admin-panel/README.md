# PG Manager — Admin Panel

A single-page admin dashboard for managing licenses, devices, and push notifications
for the PG Manager app.

## Deploy Options

### Option A — Netlify (recommended, free)
1. Go to https://app.netlify.com
2. Click **"Add new site" → "Deploy manually"**
3. Drag and drop the **`admin-panel/`** folder into the upload box
4. Done — you get a URL like `https://pg-manager-admin.netlify.app`

### Option B — GitHub Pages
1. Push this repo to GitHub
2. Go to repo **Settings → Pages**
3. Source: **Deploy from a branch**, Branch: `main`, Folder: `/admin-panel`
4. Done

### Option C — Local (no hosting needed)
Open `index.html` directly in any browser. API calls to the Cloudflare Worker still work.

---

## First Login

| Field | Value |
|---|---|
| Worker URL | Your deployed Cloudflare Worker URL (e.g. `https://pg-manager-license.<subdomain>.workers.dev`) |
| Admin Secret | Whatever you set via `npx wrangler secret put ADMIN_SECRET` |

The panel remembers your login in `localStorage`.

---

## Worker Endpoints

| Method | Path | Description |
|---|---|---|
| `POST` | `/activate` | Activate a license key |
| `POST` | `/register-token` | Register FCM push token |
| `GET` | `/health` | Health check |
| `GET` | `/admin/licenses` | List all license keys |
| `POST` | `/admin/licenses` | Create a new license key |
| `DELETE` | `/admin/licenses/:key` | Delete a license key |
| `GET` | `/admin/devices` | List all registered devices |
| `POST` | `/admin/send-notification` | Send FCM push notification |

All `/admin/*` endpoints require: `Authorization: Bearer <ADMIN_SECRET>`

### Create License — POST Body
```json
{
  "propertyName": "Green Valley PG",
  "plan":         "annual",
  "durationDays": 365,
  "notes":        "WhatsApp: 9876543210",
  "licenseKey":   "PGM-CUSTOM-KEY"
}
```
`licenseKey` is optional — auto-generated as `PGM-XXXX-XXXX-XXXX` if omitted.

### Send Notification — POST Body
```json
{
  "target": "all",
  "title":  "Rent Reminder",
  "body":   "Please update rent collections for this month."
}
```
`target` options:
- `"all"` — every registered device
- `"license:PGM-XXXX-XXXX-XXXX"` — one property by license key
- `"device:dev_abc123"` — one device by device ID

---

## Deploy the Worker

```powershell
cd cloudflare/worker
npx wrangler deploy
```

Set secrets:
```powershell
npx wrangler secret put ADMIN_SECRET
npx wrangler secret put JWT_SECRET
npx wrangler secret put FCM_SERVICE_ACCOUNT
```
