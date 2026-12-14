# Project Status

_Last updated: 2026-12-14_

## Current phase
Milestone 1 (React app + billing engine, browser storage) done. Next: AWS cloud sync.

## Completed
- Requirements (docs/REQUIREMENTS.md) and architecture (docs/ARCHITECTURE.md), approved by owner.
- React + Vite SPA: dashboard with 4 PS5 cards, live timers, start-session form (phone validation, returning-customer hint), +30 min extend, end & bill, cancel, payments (cash/UPI/card/other, partial/pending kept), invoice numbers, Sessions list, End of Day report with manual WhatsApp links, Settings (prices, grace, consoles, WhatsApp numbers, JSON backup).
- Billing engine (src/billing.js) with price snapshot per session. Rates: single ₹150/hr, ₹50/half; multi ₹100/hr, ₹60/half per player; 5-min grace; overtime in half-slot blocks.
- In-app overtime banner, alarm sound and browser notification (deduplicated).
- 27 automated tests pass (`npm test`). Manual smoke test in browser: 70-min single session billed ₹150 + ₹50 = ₹200, pending payment retained, WhatsApp link generated.

## Pending
1. AWS: S3 hosting + CloudFront, private data bucket, Lambda (login, read/write with version check). Replace src/storage.js.
2. Simple password login (hashed, in Lambda).
3. Web Push (service worker, VAPID keys, EventBridge every minute).
4. Daily/monthly reports with CSV/PDF, console utilization (reports currently show daily summary only).
5. Docs: DECISIONS.md, TESTING.md, DEPLOYMENT.md, DEVELOPMENT_LOG.md.

## Known issues / notes
- Single-player half hour (₹50) vs hour (₹150) looks unusual (hour is 3x half). Owner confirmed values; editable in Settings. Re-confirm.
- Data is per-browser until the AWS step. No login yet.
- Pause/resume not built (not requested in owner's answers).
- Overtime alert fires at booked end (grace only affects billing). Confirm that this is the wanted behaviour.

## Next task
Set up AWS (needs owner to run the setup; I never handle credentials).
