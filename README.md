# Patient Admission Management App

An MVP patient admission management app. The backend uses FastAPI and MongoDB Atlas; the frontend can use the configured API URL in its environment file.

## Backend setup

1. Create a virtual environment and install the dependencies:

   ```bash
   cd backend
   python -m venv venv
   source venv/bin/activate
   pip install -r requirements.txt
   ```

2. Copy `.env.example` to `.env` and set `MONGODB_URI` to your MongoDB Atlas connection string.
3. Start the API:

   ```bash
   uvicorn app.main:app --reload
   ```

The API listens on `http://localhost:8000`. Configure allowed frontend origins with the comma-separated `CORS_ORIGINS` setting.

## Frontend configuration

Copy `frontend/.env.example` to `frontend/.env` and adjust the API URL if needed. Start the Vite development server with:

```bash
cd frontend
npm install
npm run dev
```
