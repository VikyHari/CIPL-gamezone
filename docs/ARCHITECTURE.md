# Architecture (DRAFT – awaiting approval)

## Stack
- Frontend: React SPA (Vite), hosted on S3 + CloudFront (HTTPS).
- Data: one private S3 bucket holding JSON (settings.json, one sessions file per day `days/YYYY-MM-DD.json`).
- API: one AWS Lambda (Function URL) – verifies login token, reads/writes S3. No AWS keys in the browser.
- Login: single account; password stored hashed (Lambda env var), returns a short-lived signed token.
- Concurrency: each file has a version number; Lambda rejects stale writes so two devices can't overwrite each other.
- Timers: computed from stored `startedAt` timestamps on every device (not a running counter), so any device shows correct remaining time.
- WhatsApp: `wa.me` links with pre-filled text, manual send (2–3 recipients configured in Settings).

## Billing rules (confirmed)
- Single player: price per hour (1 slot); half slot has its own price.
- Multiplayer: fixed console price per hour; half slot own price; joysticks recorded only.
- Booked in slots (1h / 30min multiples). Early finish = pay full booked slots.
- Grace 5 min (editable). Overtime = half-slot blocks at half-slot price (any time past grace up to 30 min = 1 block).
- No tax. Money stored as integer rupees/paise.
- Price snapshot saved in each session at start.
- Optional extras toggled by checkbox in Settings (peak/weekend pricing etc.) – details TBD.

## Data model (sketch)
settings: cafeName, prices{single{hour,half}, multi{hour,half}}, graceMinutes, consoles[4]{id,name,joysticks}, whatsappRecipients[], toggles.
session: id, consoleId, customer{name,phone}, players, joysticks, mode, game, notes, startedAt, bookedMinutes, priceSnapshot, events[], endedAt, overtimeBlocks, total, payment{method,status,paid}.

## Overtime alerts
Each open device checks every second against startedAt+booked+grace; shows red card, banner, sound, browser notification (deduped per session id). Web Push for closed-app alerts: APPROVED (final answer: yes). Service worker + VAPID keys (Lambda env vars only) + push subscriptions stored in S3. An EventBridge schedule runs a Lambda every minute, finds sessions past booked end + grace, and sends one push per session (flag `overtimeNotified` prevents duplicates). Android/desktop Chrome work directly; iPhone needs the app added to the home screen.

## End of day
Report built in browser from the day's file; one button per recipient opens WhatsApp with the summary (names, phones, console, times, amounts, payment status, totals).
