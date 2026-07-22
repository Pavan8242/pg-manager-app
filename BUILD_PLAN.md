# PG Manager — Professional Build Plan (SaaS Multi-Tenant)

**Target:** Commercial SaaS product for PG/hostel/rental property owners across India  
**Architecture:** Fully online, multi-tenant, React Native mobile app (iOS + Android)  
**Timeline:** 8-10 weeks to MVP, 12-14 weeks to production-ready v1

---

## Executive Summary

**What we're building:** A complete property management SaaS with:
- **Owner app** (manage multiple properties, rooms, tenants, rent, expenses)
- **Tenant app** (view rent history, pay online, download receipts, raise issues)
- **Master admin panel** (manage all PG owners, billing, analytics)
- **Backend:** Supabase (Postgres + Auth + Storage + Realtime)
- **Payments:** Cashfree (1.6% UPI, 1.9% cards)
- **WhatsApp:** Interakt API (₹0.89/msg India, auto-reminders)
- **Mobile:** React Native (not Capacitor — RN gives better performance for a commercial product)

**Why these choices:**
- **Supabase over Cloudflare D1:** Better for multi-tenancy, free tier = 500MB DB + 1GB storage (plenty for 100+ PG owners), built-in auth/RLS, real-time subs
- **React Native over Capacitor:** You need iOS too eventually, RN gives true native performance, easier to hire RN devs later
- **Cashfree over Razorpay:** Slightly cheaper (1.6% vs 2% UPI), better Indian market focus, instant settlements
- **Interakt for WhatsApp:** ₹919/mo base + ₹0.89/msg (cheapest BSP for India), utility messages only (rent reminders)

---

## Cost Breakdown (Monthly Running Costs)

### Free Tier (0-10 PG owners, ~200 tenants)
| Service | Free Tier | Cost |
|---|---|---|
| Supabase | 500MB DB + 1GB storage | ₹0 |
| Cloudflare Workers | 100K req/day | ₹0 |
| Interakt WhatsApp | Pay per message only | ₹0 base |
| WhatsApp messages | 200 tenants × 1 msg/mo | ~₹180/mo |
| Cashfree | No monthly fee | ₹0 |
| **Total** | | **₹180/mo** |

### Paid Tier (10-50 PG owners, ~1000 tenants)
| Service | Usage | Cost |
|---|---|---|
| Supabase Pro | Unlimited DB, 100GB storage | $25/mo (₹2,100) |
| Interakt | Base platform fee | ₹919/mo |
| WhatsApp messages | 1000 × 1 reminder/mo | ~₹890/mo |
| Cashfree | Transaction fees only | ₹0 monthly |
| **Total** | | **₹3,909/mo** (~$47) |

**Revenue model suggestion:** Charge PG owners ₹499-999/mo per property → break-even at 5-8 paid customers.

---

## Phase-by-Phase Plan


### PHASE 0: Foundation & Setup (Week 1) — YOU + ME

**What YOU do:**
1. **Supabase account**
   - Sign up at supabase.com
   - Create a new project (choose Mumbai region for India)
   - Save Project URL + anon key + service_role key (send to me securely)
   
2. **Cashfree account**
   - Sign up at cashfree.com/en/payment-gateway
   - Complete KYC (requires: PAN, bank account, business docs)
   - Get test + live API keys
   - **Note:** KYC takes 2-3 days, do this first

3. **Interakt WhatsApp API** (optional for Phase 1, can add later)
   - Sign up at interakt.shop
   - Connect your business WhatsApp number
   - Get API key
   - Approve message templates (rent reminder, payment confirmation)
   - **Cost:** ₹919/mo + ₹0.89/msg

4. **React Native dev environment**
   - Install Node.js 18+ (nodejs.org)
   - Install Android Studio + Android SDK
   - Install Xcode (if you have a Mac for iOS testing)
   - Or just use Expo Go app on your phone (easier for testing)

**What I do:**
1. Set up Supabase database schema (30+ tables for multi-tenancy)
2. Configure Row Level Security (RLS) policies
3. Create React Native project with Expo
4. Set up file structure + navigation
5. Integrate Supabase auth
6. Create master admin panel (Next.js web app)

**Deliverable:** Working login system (owner/tenant/admin roles)

---


### PHASE 1: Core Owner App (Weeks 2-3) — ME

**What I build:**
1. **Property Management**
   - Add/edit multiple properties (name, address, total rooms)
   - Property selector/switcher in header
   
2. **Room Management**
   - Room CRUD (room no, floor, type, sharing: 1/2/3/4/5/6, rent amount, deposit)
   - Room status: Occupied / Vacant / Maintenance
   - Bulk import rooms via CSV
   
3. **Tenant Management**
   - Full tenant profile (20+ fields)
   - Document upload (up to 5 docs per tenant, any format)
   - Automatic compression (images → WebP, PDFs → optimized)
   - Room assignment + check-in/check-out dates
   - Search + filters (by room, status, payment pending)
   
4. **Dashboard**
   - Occupied rooms / vacant rooms / total rent collected this month
   - Pending rent list
   - Recent tenant activity

**What YOU do:**
- Test each feature as I finish
- Give feedback on UI/UX
- Provide sample tenant data (10-15 dummy records)

**Deliverable:** Owner can manage properties, rooms, and tenants fully

---

### PHASE 2: Rent & Payments (Week 4) — ME

**What I build:**
1. **Rent Tracking**
   - Monthly rent records auto-generated for all occupied rooms
   - Mark as paid (cash/UPI/bank transfer)
   - Partial payment support
   - Late fee calculation (configurable days + amount)
   
2. **Cashfree Integration**
   - Generate payment link for a tenant
   - Send link via WhatsApp/SMS
   - Webhook to auto-mark paid when tenant pays
   - Receipt generation (PDF with property branding)
   
3. **Payment History**
   - Tenant-wise payment ledger
   - Month-wise rent collection report
   - Pending/overdue dashboard

**What YOU do:**
- Get Cashfree test API keys ready
- Test payment flow end-to-end (use test cards)
- Verify receipts look professional

**Deliverable:** Complete rent collection workflow with online payments

---


### PHASE 3: Expenses & Reports (Week 5) — ME

**What I build:**
1. **Expense Tracking**
   - Add expenses (staff salary, electricity, maintenance, etc.)
   - Category + subcategory system
   - Attach bills (photos/PDFs)
   - Month-wise expense summary
   
2. **Reports**
   - Monthly P&L (total rent - total expenses)
   - Occupancy report (room-wise, month-wise)
   - Tenant list with payment status
   - Expense breakdown by category
   - Export all reports to PDF/Excel
   
3. **Analytics Dashboard**
   - Revenue trends (last 6 months)
   - Occupancy % over time
   - Top expense categories

**What YOU do:**
- Add 2-3 months of dummy expense data
- Check if reports make sense for your use case
- Request any additional report you need

**Deliverable:** Complete financial tracking + business insights

---

### PHASE 4: Tenant App (Week 6) — ME

**What I build:**
1. **Tenant Login**
   - Mobile number + OTP (via Supabase Auth)
   - Profile view (read-only except photo)
   
2. **Tenant Features**
   - View rent history (all months)
   - Current due amount + due date
   - Pay now button → Cashfree payment link
   - Download receipts (all past payments)
   - View/download documents (Aadhaar, agreement, etc.)
   
3. **Notifications**
   - In-app notification bell (rent due, payment received)
   - Push notifications (via Expo push service — free)

**What YOU do:**
- Create 5-10 test tenant accounts
- Test from tenant perspective
- Check payment flow from their side

**Deliverable:** Tenants can view their data + pay rent via app

---


### PHASE 5: WhatsApp Automation (Week 7) — ME

**WhatsApp Pricing Decision:**

| Option | Cost | Use Case | Best For |
|---|---|---|---|
| **wa.me deep links** | ₹0 | You tap → opens WA → you send | Starting out (v1) |
| **Interakt API** | ₹919/mo + ₹0.89/msg | Fully automated sends | When you have 20+ tenants |
| **Wati** | $49/mo (~₹4,100) | Enterprise, teams | NOT for your scale |
| **Twilio WhatsApp** | ₹0 base + ~₹8/msg | Pay per msg, no monthly | Low volume (<100 msgs/mo) |

**My recommendation:** Start with **wa.me links** (costs ₹0, works day 1). Once you have 10+ paying customers switch to Interakt. The code switch takes 30 minutes.

**What I build (wa.me phase):**
1. Rent reminder button per tenant → opens WA with pre-filled message
2. Payment link sharing via WA
3. Receipt sharing via WA

**What I build (Interakt phase, when you're ready):**
1. Auto-reminder on rent due date (5 days before, on due date, 5 days after)
2. Payment confirmation message
3. Welcome message on check-in
4. Template management UI for owner

**What YOU do (for Interakt):**
- Create Interakt account
- Submit 3 message templates to Meta for approval (takes 24-48 hours)
- Connect your WhatsApp business number
- Share API key with me

**Template examples (I'll help you write these):**
```
Rent Reminder:
"Hi {{name}}, your rent of ₹{{amount}} for {{month}} at {{property_name}} is due on {{due_date}}. 
Pay now: {{payment_link}}"

Payment Confirmation:
"✅ Payment received! ₹{{amount}} for {{month}} at {{property_name}}. 
Download receipt: {{receipt_link}}"
```

**Deliverable:** Auto WhatsApp reminders + confirmations

---

### PHASE 6: Maintenance & Notices (Week 8) — ME

**What I build:**
1. **Maintenance Requests**
   - Tenant raises issue (photo + description)
   - Owner sees all open requests
   - Status tracking (open → in progress → resolved)
   - Cost tracking per request
   
2. **Property Notices**
   - Owner posts notice to all tenants or specific rooms
   - Push notification on notice
   - Notice history
   
3. **Agreement Management**
   - Upload agreement template
   - Auto-fill tenant details
   - Generate agreement PDF
   - Send to tenant for acknowledgment

**Deliverable:** Complete communication module

---


### PHASE 7: Master Admin Panel (Week 9) — ME

**Web app (Next.js) for YOU to manage the entire SaaS:**

1. **Owner Management**
   - All registered PG owners
   - Properties per owner
   - Subscription status (trial/active/expired)
   - Block/unblock owner
   
2. **Billing**
   - Set subscription plans (monthly/quarterly/annual)
   - Generate invoices
   - Payment tracking
   - Auto-reminders for expired subscriptions
   
3. **Analytics**
   - Total properties / rooms / tenants across platform
   - Revenue dashboard
   - Owner activity logs
   - Payment gateway analytics
   
4. **Support**
   - In-app support tickets from owners
   - Broadcast announcements to all owners

**Deliverable:** Full admin control panel

---

### PHASE 8: Polish & Testing (Week 10) — YOU + ME

**What YOU do:**
1. End-to-end testing (owner + tenant flows)
2. Add real data (at least 1 property with 10-15 actual tenants)
3. Test on multiple Android devices
4. Collect feedback from 2-3 PG owner friends (beta testers)

**What I do:**
1. Bug fixes from your testing
2. Performance optimization
3. Offline mode for basic viewing (rent history, tenant list)
4. Error handling + user-friendly messages
5. Loading states + skeleton screens
6. App icon + splash screen
7. Play Store listing assets (screenshots, description)

**Deliverable:** Production-ready app

---

### PHASE 9: Deployment (Week 11-12) — YOU + ME

**What YOU do:**
1. **Google Play Developer Account**
   - One-time $25 fee
   - Create developer account
   - Complete merchant verification
   
2. **Apple Developer Account** (if iOS)
   - $99/year
   - Complete enrollment
   
3. **Domain + branding**
   - Buy domain (e.g., pgmanager.app)
   - Logo + brand colors (I can reuse school app blue if you want)
   
4. **Legal**
   - Privacy policy
   - Terms of service
   - Refund policy
   - (I have templates, you customize for your business)

**What I do:**
1. Build production APK
2. Submit to Play Store
3. Deploy admin panel to Vercel (free)
4. Set up custom domain
5. Configure Cashfree production keys
6. Switch Supabase to production mode
7. Enable Interakt production (if ready)
8. Set up error tracking (Sentry — free tier)
9. Set up analytics (Mixpanel — free tier)

**Deliverable:** Live app on Play Store

---


## Technical Architecture

### Database Schema (Supabase Postgres)

**Multi-tenancy model:** Every table has `owner_id` column + RLS policies

```
┌─────────────────┐
│     owners      │ ← PG owner accounts
├─────────────────┤
│ id              │
│ email           │
│ phone           │
│ subscription    │ (plan, expires_at)
│ created_at      │
└─────────────────┘
         ↓
┌─────────────────┐
│   properties    │ ← Properties owned by each owner
├─────────────────┤
│ id              │
│ owner_id        │ FK → owners.id
│ name            │
│ address         │
│ total_rooms     │
└─────────────────┘
         ↓
┌─────────────────┐
│      rooms      │
├─────────────────┤
│ id              │
│ property_id     │ FK → properties.id
│ room_no         │
│ floor           │
│ sharing_type    │ (1,2,3,4,5,6,7)
│ rent_amount     │
│ deposit_amount  │
│ status          │ (occupied/vacant/maintenance)
└─────────────────┘
         ↓
┌─────────────────┐
│     tenants     │
├─────────────────┤
│ id              │
│ property_id     │
│ room_id         │ FK → rooms.id
│ phone           │ (login credential)
│ name            │
│ email           │
│ check_in_date   │
│ check_out_date  │ (nullable)
│ rent_amount     │
│ deposit_paid    │
│ ... (20+ fields)│
└─────────────────┘
         ↓
┌─────────────────┐
│   rent_records  │ ← Monthly rent tracking
├─────────────────┤
│ id              │
│ tenant_id       │ FK → tenants.id
│ month           │ (YYYY-MM)
│ due_date        │
│ amount          │
│ paid_amount     │
│ paid_date       │
│ payment_mode    │
│ transaction_id  │ (Cashfree order_id)
│ status          │ (pending/partial/paid/overdue)
└─────────────────┘

┌─────────────────┐
│    documents    │ ← Tenant documents (Supabase Storage)
├─────────────────┤
│ id              │
│ tenant_id       │
│ type            │ (aadhaar/agreement/photo/other)
│ file_url        │ (Supabase Storage path)
│ file_size       │
│ uploaded_at     │
└─────────────────┘

┌─────────────────┐
│    expenses     │
├─────────────────┤
│ id              │
│ property_id     │
│ category        │
│ amount          │
│ date            │
│ receipt_url     │
│ note            │
└─────────────────┘

┌─────────────────┐
│  maintenance    │ ← Tenant issues
├─────────────────┤
│ id              │
│ tenant_id       │
│ property_id     │
│ room_id         │
│ title           │
│ description     │
│ photo_url       │
│ status          │
│ cost            │
│ created_at      │
│ resolved_at     │
└─────────────────┘
```

**Total tables:** ~30 (I'll create full schema with indexes, constraints, RLS policies)

---


### App Architecture (React Native)

```
src/
├── screens/
│   ├── owner/
│   │   ├── Dashboard.tsx
│   │   ├── Properties.tsx
│   │   ├── Rooms.tsx
│   │   ├── Tenants.tsx
│   │   ├── RentCollection.tsx
│   │   ├── Expenses.tsx
│   │   ├── Reports.tsx
│   │   ├── Maintenance.tsx
│   │   └── Settings.tsx
│   ├── tenant/
│   │   ├── Home.tsx
│   │   ├── RentHistory.tsx
│   │   ├── Documents.tsx
│   │   └── Maintenance.tsx
│   └── auth/
│       ├── Login.tsx
│       ├── OTP.tsx
│       └── Onboarding.tsx
├── components/
│   ├── ui/ (buttons, cards, inputs, modals)
│   └── domain/ (RoomCard, TenantCard, PaymentCard, etc.)
├── hooks/
│   ├── useAuth.ts
│   ├── useSupabase.ts
│   ├── useCashfree.ts
│   └── useWhatsApp.ts
├── services/
│   ├── supabase.ts
│   ├── cashfree.ts
│   ├── whatsapp.ts
│   └── storage.ts
├── types/
│   ├── models.ts (Property, Room, Tenant, etc.)
│   └── api.ts
└── utils/
    ├── date.ts
    ├── money.ts
    ├── validation.ts
    └── pdf.ts
```

**State management:** Zustand (lightweight, perfect for React Native)  
**Navigation:** React Navigation v6 (tab + stack navigators)  
**Forms:** React Hook Form + Zod validation  
**UI:** React Native Paper (Material Design, same blue theme)  
**PDF:** react-native-pdf + react-native-html-to-pdf  
**Camera:** expo-camera (document scanning)  
**Image compression:** expo-image-manipulator  

---

### Security

1. **Row Level Security (RLS)** on all Supabase tables
   - Owners see only their data
   - Tenants see only their own records
   - Admin sees everything
   
2. **API security**
   - Supabase service_role key only in backend functions
   - anon key in mobile app (safe, RLS protects data)
   
3. **Payment security**
   - Cashfree webhooks verified via signature
   - No card/bank details stored (Cashfree handles PCI compliance)
   
4. **File upload**
   - Max 5MB per file
   - Allowed: images, PDFs only
   - Auto virus scan via Supabase Storage policies
   - Compression before upload (images → WebP 80% quality)

---


## Pricing Model Recommendation

### For PG Owners (Your Customers)

| Plan | Price | Features |
|---|---|---|
| **Free Trial** | ₹0 for 15 days | 1 property, 10 rooms, all features |
| **Starter** | ₹499/mo | 1 property, 50 rooms, unlimited tenants |
| **Growth** | ₹999/mo | 3 properties, 150 rooms, priority support |
| **Pro** | ₹1,999/mo | 10 properties, unlimited rooms, white-label |

**Why this pricing works:**
- PG owners already pay ₹500-1000/mo for accounting software
- Your app saves them 10-15 hours/month (rent collection + reminders)
- Break-even at 5 paid customers (₹2,500 revenue vs ₹180 operating cost)
- 20 paid customers = ₹10K revenue vs ₹1K operating cost = ₹9K profit/mo

**Payment collection:** Via Cashfree subscription links (auto-retry on failure)

---

## What You Need to Provide

### Before We Start
- [ ] Supabase account + project (Mumbai region)
- [ ] Cashfree test account + API keys
- [ ] Google Play Developer account ($25 one-time)
- [ ] Apple Developer account ($99/year) — if iOS
- [ ] Domain name (optional, can use pgmanager.app subdomain)
- [ ] Business logo (PNG, 512×512px)

### During Development (as we go)
- [ ] Test each feature on Android phone
- [ ] Provide feedback on UI/UX
- [ ] Sample tenant data (10-15 dummy records)
- [ ] Real rent amounts/due dates for testing
- [ ] WhatsApp message templates (I'll help write these)
- [ ] 2-3 beta tester PG owners (friends/network)

### For Launch
- [ ] Privacy policy + Terms (I have templates, you customize)
- [ ] Play Store listing text (I'll draft, you approve)
- [ ] App icon in multiple sizes (I can design if needed)
- [ ] 5-8 screenshots for Play Store (I'll create these)
- [ ] Cashfree production keys (after KYC approval)
- [ ] Interakt production account (if using WhatsApp API)

---


## Risk Mitigation

### Technical Risks

1. **Supabase free tier limits**
   - Risk: Exceed 500MB DB / 1GB storage
   - Mitigation: Image compression + document size limits + monitoring
   - Fallback: Upgrade to Pro ($25/mo) when you have 10+ customers
   
2. **Cashfree KYC delay**
   - Risk: Takes 3-5 days, blocks payment testing
   - Mitigation: Start KYC on Day 1, use test mode until approved
   
3. **WhatsApp template rejection**
   - Risk: Meta rejects your message templates
   - Mitigation: I'll write templates following Meta guidelines, fallback to wa.me links
   
4. **React Native learning curve**
   - Risk: You can't debug issues yourself
   - Mitigation: Expo makes it easy, I'll add detailed error messages, provide debugging guide

### Business Risks

1. **Low initial adoption**
   - Mitigation: Start with 5 beta users (your network), get testimonials, iterate fast
   
2. **Competition (existing PG software)**
   - Your edge: Mobile-first, tenant app, WhatsApp auto, modern UX, affordable pricing
   
3. **Payment gateway issues**
   - Mitigation: Cashfree has 99.9% uptime SLA, instant settlements, 24/7 support

---

## Post-Launch Roadmap (v2, v3)

### Version 2 (Month 3-4)
- iOS app (same React Native code, just build for iOS)
- Staff management (multiple logins per property)
- Visitor management (gate register)
- Biometric attendance
- Multi-language (Hindi, Telugu, Tamil)

### Version 3 (Month 5-6)
- Owner web dashboard (view data on laptop)
- Advanced reports (tenant turnover, revenue projections)
- Tenant rating system
- Automatic late fee deduction
- Integration with accounting software (Tally, Zoho Books)

### Future Ideas
- AI chatbot for tenant queries
- Property listing marketplace (vacant rooms)
- Background verification integration
- Smart lock integration
- Electric meter reading via OCR

---


## Why React Native (Not Capacitor)

Since you asked about mobile app vs web, here's the honest comparison:

| Factor | React Native | Capacitor (Web → APK) |
|---|---|---|
| Performance | ✅ Native components, 60fps | ❌ WebView, slower on low-end phones |
| iOS support | ✅ Same code, native look | ⚠️ Works but feels like web |
| File size | ✅ 15-25 MB | ❌ 30-40 MB (bundles entire web engine) |
| Developer pool | ✅ Huge (easy to hire) | ❌ Smaller community |
| Camera/scanner | ✅ Native performance | ⚠️ Works but slower |
| Offline mode | ✅ Easy with AsyncStorage | ✅ Easy with localStorage |
| Updates | ⚠️ Play Store approval | ✅ OTA updates possible |
| Your case | **✅ BEST CHOICE** | ❌ School app was OK because offline |

**For PG Manager:** React Native wins because:
1. You need iOS eventually (landlords use iPhones too)
2. Tenant-facing app needs polish (RN looks more professional)
3. Document scanning needs native camera performance
4. Online-first = no WebView caching issues
5. Easier to scale team later (more RN devs than Capacitor)

**School Manager used Capacitor** because:
- Offline-first (WebView caching was fine)
- Android-only market (small schools)
- You already had React code
- Faster to ship (reuse web skills)

For a **commercial SaaS product**, React Native is the industry standard.

---

## Timeline Summary

| Phase | Duration | Your Work | My Work |
|---|---|---|---|
| 0. Foundation | 1 week | Setup accounts | DB schema + auth |
| 1. Owner App | 2 weeks | Test + feedback | Properties/rooms/tenants |
| 2. Payments | 1 week | Cashfree testing | Integration + receipts |
| 3. Expenses | 1 week | Add dummy data | Reports + analytics |
| 4. Tenant App | 1 week | Test as tenant | Login + payment + docs |
| 5. WhatsApp | 1 week | Get Interakt ready | Auto-reminders |
| 6. Maintenance | 1 week | Define workflows | Issues + notices |
| 7. Admin Panel | 1 week | Test admin flows | Web dashboard |
| 8. Polish | 1 week | End-to-end testing | Bug fixes + UX |
| 9. Launch | 1-2 weeks | Play Store setup | Deployment |
| **TOTAL** | **10-12 weeks** | **~20 hours** | **~200 hours** |

**Your time commitment:** 2-3 hours/week during dev, 10-15 hours during testing/launch.

---


## Starting Phase 0 — Your Immediate Action List

These are things that take time outside code (KYC, approvals, account setups).
**Start all of these today** — they run in parallel while I build.

### This Week
- [ ] **Day 1:** Create Supabase account at supabase.com, create project (Mumbai region), save keys
- [ ] **Day 1:** Start Cashfree KYC (goes live in 3-5 days — longest blocker)
- [ ] **Day 2:** Install Android Studio + Node.js on your machine
- [ ] **Day 3:** Install Expo Go app on your Android phone (for testing without building APK)
- [ ] **Day 3:** Create Google Play Developer account ($25) — needed for final publish

### Optional (When Ready for WhatsApp)
- [ ] Sign up at interakt.shop, connect WhatsApp number
- [ ] Draft 3 message templates with my help
- [ ] Submit to Meta for approval (24-48 hours)

---

**Once you have the Supabase project URL + keys, let me know and I'll start Phase 0 immediately.**

The PgManagerApp folder in your repo can stay as a reference for reusable patterns (CSS variables, the Cloudflare worker pattern, backup logic). The new React Native app will be a fresh project.

---

*Document created: July 2026*  
*This is a living document — will be updated as we progress through phases.*
