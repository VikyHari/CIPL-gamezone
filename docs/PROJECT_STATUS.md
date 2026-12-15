# Project Status

_Last updated: 2026-12-14_

## Current phase
Milestone 1 (React app + billing engine, browser storage) done. Next: AWS cloud sync.

## Completed
- Requirements (docs/REQUIREMENTS.md) and architecture (docs/ARCHITECTURE.md), approved by owner.
- React + Vite SPA: dashboard with 4 PS5 cards, live timers, start-session form (phone validation, returning-customer hint), +30 min extend, end & bill, cancel, payments (cash/UPI/card/other, partial/pending kept), invoice numbers, Sessions list, End of Day report with manual WhatsApp links, Settings (prices, grace, consoles, WhatsApp numbers, JSON backup).
- Billing engine (src/billing.js) with price snapshot per session. Rates: single ₹150/hr, ₹50/half; multi ₹100/hr, ₹60/half per player; 5-min grace; overtime in half-slot blocks.
- Reports tab (daily/monthly): revenue, collections, payment breakdown, single vs multi, console utilisation, most used/profitable, avg session, retention; CSV export and PDF via print. 30 tests pass.
- UI: console cards as full-width horizontal rows (user-approved layout).
- Deployed by owner on Vercel (cipl-five.vercel.app), static only so far.
- In-app overtime banner, alarm sound and browser notification (deduplicated).
- 27 automated tests pass (`npm test`). Manual smoke test in browser: 70-min single session billed ₹150 + ₹50 = ₹200, pending payment retained, WhatsApp link generated.

## Pending
1. AWS: S3 hosting + CloudFront, private data bucket, Lambda (login, read/write with version check). Replace src/storage.js.
2. Simple password login (hashed, in Lambda).
3. Web Push (service worker, VAPID keys, EventBridge every minute).
5. Docs: DECISIONS.md, TESTING.md, DEPLOYMENT.md, DEVELOPMENT_LOG.md.

## Known issues / notes
- Single-player half hour (₹50) vs hour (₹150) looks unusual (hour is 3x half). Owner confirmed values; editable in Settings. Re-confirm.
- Data is per-browser until the AWS step. No login yet.
- Pause/resume not built (not requested in owner's answers).
- Overtime alert fires at booked end (grace only affects billing). Confirm that this is the wanted behaviour.

## Next task
Owner must choose hosting for data sync/login/push: Vercel Pro, Vercel Hobby + free external timer, or AWS. Then build login + shared storage.
