# Campus Tour

Campus navigation project built with Vue 3, Vite, Express, and SQLite.

## Quick Start

### Windows

Run:

```powershell
.\start.bat
```

### macOS / Linux

Run:

```bash
bash start.sh
```

The startup scripts will:

- check `node` and `npm`
- install missing dependencies
- initialize the SQLite database if needed
- start both backend and frontend services

## Manual Start

Backend:

```bash
cd BackEnd
npm install
npm run dev
```

Frontend:

```bash
npm install
npm run dev
```

## URLs

- Frontend: `http://localhost:5173`
- Admin: `http://localhost:5173/admin`
- Backend: `http://localhost:3000`

If port `5173` is already in use, Vite will automatically choose another available port.
