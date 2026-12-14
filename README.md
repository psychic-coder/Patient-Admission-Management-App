# Patient Admission Management App

An MVP for creating, viewing, searching, editing, discharging, and deleting patient admission records. It uses a React + Vite frontend, a FastAPI backend, and MongoDB Atlas for persistence. The app intentionally keeps its structure simple and does not include authentication.

## Tech stack

- **Frontend:** React (JavaScript), Vite, Tailwind CSS, React Router, plain `fetch`
- **Backend:** Python, FastAPI, Pydantic, PyMongo async client
- **Database:** MongoDB Atlas

## Deployment links

- **Live Frontend URL:** `https://<your-frontend-domain>`
- **Live Backend API URL:** `https://<your-backend-domain>`

### Screenshots

- **Mobile:** Add screenshot at `docs/screenshots/mobile.png`
- **Tablet:** Add screenshot at `docs/screenshots/tablet.png`
- **Desktop:** Add screenshot at `docs/screenshots/desktop.png`

## Local setup

### 1. Configure and run the backend

From the project root:

```bash
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

Set `MONGODB_URI` in `backend/.env` to a MongoDB Atlas connection string. Then start the API:

```bash
uvicorn app.main:app --reload
```

The backend runs at `http://localhost:8000`. Its default database is `patient_db`. The configured `CORS_ORIGINS` must include the frontend origin, normally `http://localhost:5173`.

### 2. Configure and run the frontend

In a second terminal, from the project root:

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`). Set `VITE_API_URL` in `frontend/.env` to the backend base URL if it differs from `http://localhost:8000`.

## Environment variables

| Variable | Example/default | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | Set in `backend/.env` | MongoDB Atlas connection string; see [backend/.env.example](backend/.env.example). |
| `DB_NAME` | `patient_db` | MongoDB database name. |
| `CORS_ORIGINS` | `http://localhost:5173` | Comma-separated list of allowed frontend origins. |
| `VITE_API_URL` | `http://localhost:8000` | Backend base URL used by the frontend; see [frontend/.env.example](frontend/.env.example). |

## REST API

All routes are under `/api`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Health check. |
| `GET` | `/api/options` | Dropdown values for genders, wards, departments/doctors, and statuses. |
| `GET` | `/api/patients` | List patients; optional `search`, `ward`, `department`, and `doctor` filters. |
| `POST` | `/api/patients` | Create a patient admission. |
| `GET` | `/api/patients/{id}` | Fetch one patient for editing. |
| `PUT` | `/api/patients/{id}` | Replace editable patient fields. |
| `PATCH` | `/api/patients/{id}/discharge` | Discharge an admitted patient. |
| `DELETE` | `/api/patients/{id}` | Delete a patient record. |

## Validation assumptions

- Patient names are trimmed, limited to 100 characters, and contain ASCII letters with single spaces allowed between words (for example, `Anita Rao`).
- Age must be an integer from 0 through 120, inclusive.
- Gender, ward, department, doctor, and status values come from `/api/options`; a doctor must belong to the selected department.
- Admission dates use `YYYY-MM-DD`, must be valid calendar dates, and cannot be in the future. The backend evaluates “today” in the `Asia/Kolkata` timezone; the frontend uses the browser's local calendar date.
