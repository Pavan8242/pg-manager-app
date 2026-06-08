# Licensing & Subscription System — School Manager App

## Overview

This document covers the full plan for adding a subscription/licensing system to the School Manager app. The app is fully offline, so the licensing model follows the **"activate once, use offline"** pattern used by most offline software.

---

## The Problem

The app works 100% offline (all data in localStorage). You cannot check a server on every launch. But you still need to:

- Control who can use the app
- Enforce an expiry date (annual subscription)
- Prevent unauthorized use after a subscription ends

---

## The Solution: License Key + JWT Token

### How it works in simple terms

1. School pays you
2. You generate a license key and send it to them
3. School enters the key in the app **once** (requires internet at this step only)
4. App calls your server, server verifies the key and returns a **signed token**
5. App saves the token locally — works fully offline from here
6. On every launch, app checks the token expiry **locally** (no internet)
7. When subscription expires, app shows a renewal screen

---

## Full Activation Flow

```
School pays (Razorpay / UPI / Bank Transfer)
        ↓
You generate a license key from your admin panel
        ↓
You send the key via WhatsApp / Email
        ↓
School opens app → enters key on activation screen
        ↓
App sends key to YOUR server (one-time internet required)
        ↓
Server checks: Is key valid? Is it already used? Is it expired?
        ↓
Server returns a signed JWT token (contains school name + expiry date)
        ↓
App stores JWT in localStorage
        ↓
App works fully offline — checks JWT locally on every launch
        ↓
7 days before expiry → app shows renewal warning banner
        ↓
On expiry → app locks, shows renewal screen
        ↓
School pays again → you send new key → they re-activate
```

---

## Components to Build

### 1. Backend Server

A small server that does two things:

- **Store license keys** (key, school name, expiry date, used/unused status)
- **Activation endpoint** — `POST /activate`
  - Receives: license key
  - Returns: signed JWT token if valid, error if not

**Recommended options:**
| Option | Pros | Cost |
|---|---|---|
| Firebase + Cloud Functions | No server to manage, easy setup | Free tier available |
| Supabase + Edge Functions | SQL-based, easy admin UI | Free tier available |
| Node.js on Railway/Render | Full control, simple code | Free tier available |

---

### 2. Admin Panel (for you)

A simple interface where you can:

- Generate a new license key (enter school name + subscription duration)
- See all active licenses
- See which keys are used / unused / expired
- Revoke a key if needed

This can be a simple webpage, a Google Sheet with a script, or a proper dashboard.

---

### 3. App Changes

#### A. Activation Screen

- Shown when no valid token exists in localStorage
- Input field for the license key
- "Activate" button — calls your server
- Stores JWT on success, shows error on failure

#### B. Token Check on Launch

- Runs every time the app starts
- Decodes JWT locally (no internet needed)
- If valid → continue to app
- If expiring soon (within 7 days) → show warning banner
- If expired → redirect to activation screen

#### C. Renewal Warning Banner

- Shows on dashboard when license is within 7 days of expiry
- Message: "Your license expires on DD/MM/YYYY. Contact us to renew."
- Shows your WhatsApp number or email

---

## License Key Format

A license key should be:

- Easy to type (avoid confusing characters like 0/O, 1/l)
- Hard to guess
- Tied to a specific school

**Suggested format:**

```
XXXX-XXXX-XXXX-XXXX
Example: SM24-K9PL-3RVT-MW82
```

Generated on your server using a random string + stored in your database.

---

## JWT Token Structure

The token your server returns will contain:

```json
{
  "schoolName": "Sunrise Public School",
  "licenseKey": "SM24-K9PL-3RVT-MW82",
  "activatedAt": "2025-06-08",
  "expiresAt": "2026-06-08",
  "plan": "annual"
}
```

This is signed with a **secret key** only your server knows. The app can read it but cannot fake or modify it.

---

## Payment Collection

Payment is handled **outside the app** — keep it simple:

| Method                    | When to use                                                    |
| ------------------------- | -------------------------------------------------------------- |
| **UPI / Bank Transfer**   | Best for small scale, zero fees                                |
| **Razorpay Payment Link** | Send a link via WhatsApp, school pays online, you get notified |
| **Razorpay Subscription** | Auto-renewal, good when you have 50+ schools                   |

For the first 10–20 schools, manually sending a Razorpay payment link + then generating a license key is totally fine.

---

## Pricing Suggestions

| Plan     | Duration  | Suggested Price  |
| -------- | --------- | ---------------- |
| Monthly  | 1 month   | ₹299 – ₹499      |
| Annual   | 12 months | ₹2,499 – ₹3,999  |
| Lifetime | One-time  | ₹7,999 – ₹12,999 |

Annual plan with a discount over monthly is the standard SaaS model — encourages upfront payment.

---

## Security Considerations

| Risk                                | Mitigation                                                                  |
| ----------------------------------- | --------------------------------------------------------------------------- |
| User copies token to another device | Optionally bind token to device ID (Android device ID)                      |
| User manually edits localStorage    | JWT is signed — tampering breaks the signature                              |
| User sets phone date back           | Check activation date vs current date; optionally do periodic online checks |
| Key sharing between schools         | Mark key as "used" on server after first activation                         |

For a school management tool at small scale, the JWT approach is secure enough. You don't need the complexity of hardware dongles or strict DRM.

---

## Implementation Order

1. **Set up backend** (Firebase or Node.js) with a license keys table and `/activate` endpoint
2. **Build admin key generator** — simple form to create and list keys
3. **Add activation screen** to the app (shown when no token exists)
4. **Add token check** on app launch in `App.jsx`
5. **Add renewal warning banner** to the Dashboard
6. **Test end-to-end** — generate key, activate in app, verify offline usage, verify expiry

---

## Files to Create / Modify in the App

| File                           | Change                                                          |
| ------------------------------ | --------------------------------------------------------------- |
| `src/pages/ActivationPage.jsx` | New — license key entry screen                                  |
| `src/utils/license.js`         | New — JWT decode, expiry check, token storage                   |
| `src/App.jsx`                  | Modify — check license on launch, route to activation if needed |
| `src/components/Dashboard.jsx` | Modify — show renewal warning banner                            |
| `src/constants.js`             | Add — `LICENSE_SERVER_URL`, plan names                          |

---

## Notes

- The app **never requires internet during normal use** — only during the one-time activation
- If a school has no internet, they can activate using a hotspot on a phone
- License tokens should be stored under a key like `sm_license_token` in localStorage, separate from school data
- Deleting app data will require re-activation — document this for users
