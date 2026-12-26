# RoadCare — Full-stack pothole reporting website

A beginner-friendly demo using **React + Vite** for the frontend and **Python Flask + SQLite** for the backend.

## Features
- Submit road-condition / pothole reports
- Enter a location or attach GPS coordinates using browser permission
- Optional road photo upload (PNG/JPG/JPEG/WEBP, up to 5 MB)
- View reports and their status
- Map pins for reports with GPS coordinates (OpenStreetMap)
- Demo admin status update: Reported → Acknowledged → In Progress → Resolved

## Requirements
- Python 3.10 or newer
- Node.js 18 or newer
- Internet connection for map tiles and frontend dependencies

## 1. Start the backend (Flask)

Open a terminal in the `RoadCare/backend` folder.

Windows:
```bat
py -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
python app.py
```

The backend runs at `http://127.0.0.1:5000`.

If `py` does not work, try `python` instead. If PowerShell blocks activation, run:
```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\venv\Scripts\Activate.ps1
```

## 2. Start the frontend (keep backend running)

Open a **second terminal** in `RoadCare/frontend`.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.

## 3. Demo admin key

The default demo key is `change-this-demo-key`. Enter it under any report's **Admin: update status** section to update its status.

For a local demo, you can change `ADMIN_KEY` in `backend/.env.example` before copying it to `.env`, or set the environment variable before starting Flask. Do not deploy this demo admin-key approach publicly; add proper authentication and authorization first.

## Project structure
```text
RoadCare/
  backend/
    app.py
    requirements.txt
    .env.example
    uploads/          (created automatically)
    roadcare.db       (created automatically)
  frontend/
    index.html
    package.json
    vite.config.js
    src/
      main.jsx
      App.jsx
      style.css
```

## Notes
- SQLite database is created automatically on first backend start.
- GPS is optional. Users can type a location instead.
- GPS access requires the browser permission prompt; localhost is treated as a secure context.
- This is a student project prototype, not an official government reporting service.
- Before public deployment, add user accounts, secure admin authentication, validation/rate limiting, HTTPS, and privacy controls. Avoid publishing personal information in reports.
