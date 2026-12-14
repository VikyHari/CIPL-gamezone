# CIPL Gaming Zone

Gaming café manager: React single-page app (4 PS5 consoles), billing by 30-minute slots, overtime alerts, manual WhatsApp reports.

## Run
```
npm install
npm run dev     # http://localhost:5173
npm test
npm run build
```
Current milestone stores data in the browser (localStorage). Cloud sync via S3 + Lambda, login and Web Push are next. See `docs/PROJECT_STATUS.md`.
