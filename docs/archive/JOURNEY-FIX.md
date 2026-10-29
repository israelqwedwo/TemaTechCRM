# V6.2 Journey Fix

Fixed the blank My TTI Journey/Admin Dashboard crash caused by `StatCard` being referenced by `JourneyPanel` without being defined.

If your local `.env` contains `NODE_ENV=production`, remove that line for development or change it to:

`NODE_ENV=development`

Then restart Vite (`Ctrl+C`, `npm run dev`).
