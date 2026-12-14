# Requirements – Gaming Café Management System

Status: **Phase 2 – Requirements gathering (in progress)**
Source of truth for scope: the master prompt (sections 1–22). This file records *confirmed* business rules only. Anything marked `OPEN` must be answered by the owner before it is built. No billing rule is assumed.

## 1. Scope summary (from master prompt)
Consoles & controllers, customers (by phone), sessions (single/multiplayer, pause/resume/extend/end/cancel), backend-tracked timers and overtime alerts (in-app, browser, WhatsApp), admin-configurable dynamic pricing with price snapshot per session, automatic itemised billing and payments, WhatsApp Business notifications, live dashboard, entry/exit occupancy tracking, daily/monthly reports (CSV/PDF), settings, RBAC (Admin/Staff).

## 2. Confirmed answers
- A1 (OPEN-1): 4 consoles, all PS5.
- A2 (OPEN-2): 6–8 joysticks per console (exact count per console to be set in app settings).
- A3 (OPEN-3): One account only (single login, no separate Admin/Staff roles). Single café.
- A4 (OPEN-4): India only (₹, IST).
- A5 (OPEN-5): Cloud-hosted static site, openable from anywhere. Single Page Application in React.
- A6 (OPEN-6): No WhatsApp Business account. No backend, no database requested.
- A7: At end of day, send the day's data (booking person names, phone numbers, etc.) by WhatsApp message to 2–3 people.

- A8: User switches between devices as needed. Data must be stored in cloud, AWS S3 bucket, minimum cost.
- A9: Prices are entered by the owner on a Settings page (no fixed prices in code).
- A10: Pricing plan: Single player = one price per person; Multiplayer = price per player. Extras (joystick charge, peak/weekend rates) are optional, toggled by checkbox in Settings.
- A11: Time billed in slots: 1 full hour = 1 slot; half slot (30 min) also supported. Whether smaller units/rounding exist: OPEN.
- A12: Grace period before overtime: 5–7 minutes (exact value configurable in Settings; default OPEN: 5 or 7).
- A13: No GST/tax. Simple bill, no tax fields.
- A14: Manual WhatsApp (wa.me link) acceptable? Not yet confirmed.

- A15 (APPROVED): Architecture = React SPA on S3+CloudFront, private S3 JSON data, one Lambda Function URL proxy with login check.
- A16: Grace period = 5 minutes, editable in Settings.
- A17: Manual WhatsApp (wa.me link per recipient) approved.
- A18: Half slot (30 min) has its own price set in Settings (not auto 50%).
- A19: Early end: customer pays the full booked slot.
- A20 (CONFIRMED): Overtime beyond the 5-min grace is billed in half slots at the half-hour price; any time over grace, up to 30 min, = one half slot (30+ min over = 2 half slots, and so on).
- A21 (CONFIRMED): Multiplayer = one fixed price per hour for the whole console regardless of player count. Joysticks are recorded only, never charged. (Supersedes the earlier per-player statement.)
- A22 (CONFIRMED): Overtime notification when time is over: in-app alarm + browser notification + Web Push when app is closed (approved). Architecture approved.

- A23: Café name: "CIPL gaming zone".
- A24: Starting prices: single player ₹150 (hour). Multiplayer "₹100 for each player" – CONTRADICTS A21 (fixed console price); awaiting clarification. Half-hour prices not yet given.
- A25: No optional extras in v1 (no peak/weekend pricing, discounts, custom charges).
- A26: WhatsApp recipients entered in Settings. Login = one simple password. AWS account available. GitHub push to VikyHari/CIPL-gamezone approved.

## 2a. Conflicts with master prompt (need owner decision)
The master prompt required a backend scheduler, database, RBAC and WhatsApp Business API. A1–A7 remove these. Consequences:
- C1: Overtime alerts only work while the app is open in a browser (no server to track time). Closing the tab/phone sleeping = no alert.
- C2: Data lives in the browser (localStorage/IndexedDB) of one device. Opening from another device shows different/empty data. No sync.
- C3: Without Business API, WhatsApp cannot be sent automatically. Only `wa.me` click-to-send links (staff taps Send for each recipient) are possible.
- C4: Single login in a frontend-only app is not real security (anyone can read the code). Treat as a convenience lock only.
- C6 (new): A browser app must not hold AWS keys. Writing to S3 safely needs a tiny proxy (AWS Lambda Function URL) that checks the login and reads/writes one private JSON file in S3. Awaiting approval.
- C5: Clearing browser data loses records unless we add export/backup.

## 3. Open questions (asked in groups)

### Group 1 – Business basics (asked)
- OPEN-1: Number of consoles now, and types (PS5 / PS4 / Xbox / PC / other)?
- OPEN-2: Joysticks per console, and is there a shared spare pool?
- OPEN-3: Number of staff accounts and admins? One café location or several?
- OPEN-4: Currency/locale (assumed INR ₹, India, IST) – confirm.
- OPEN-5: Deployment: one café PC on the local network, or cloud-hosted?
- OPEN-6: Is a WhatsApp Business API account (Meta Cloud API or a provider such as Twilio/Gupshup) already available?

### Group 2 – Pricing & billing (pending)
Rounding of time (per minute vs. 15/30-min blocks), grace period before overtime, overtime rate, multiplayer pricing model, joystick charges, peak hours, weekend rates, GST.

### Group 3 – Operations (pending)
Pause rules, early-end refunds, advance booking/reservations, opening hours, notification timings.

## 4. Non-functional (draft)
Accurate money (integer paise), audit log of all session changes, backend scheduler survives restarts, secrets in env vars only, mobile-friendly staff UI.
