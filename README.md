# Charmco

Charmco is a voice-first **pre-interview screening** tool for high-volume retail hiring. Candidates complete a short, realistic voice interview simulation, then recruiters get an instant AI evaluation (score + strengths + improvements + recommendation) to quickly identify top candidates for human interviews.

**Live site:** https://charmco-web-79570.web.app/  
**Demo video (≤3 min):** https://www.youtube.com/watch?v=a1hfIAc1o04

---

## What it does

- **Voice interview simulation** using an **ElevenLabs Agent**
- **Live transcript** during the conversation
- **Post-call analysis** using **Gemini** with a clear rubric:
  - Score (1–5) + label (Very poor, poor, moderate, very good, Brilliant for the role)
  - Synopsis
  - What the candidate did well
  - What to improve
  - Final recommendation (progress to human interview or not)

Demo role: **Tech Retail Specialist (flagship store)** — inspired by Apple retail (not affiliated).

---

## Tech stack

- Frontend: Vite + React, ElevenLabs React SDK
- Backend: FastAPI (Python), Gemini API
- Hosting: Firebase Hosting (frontend), Google Cloud Run (backend)

---

## Repo structure

    src/
      frontend/   # Vite + React app
      backend/    # FastAPI API

---

## Run locally

### 1) Backend (FastAPI)

Run:

    cd src/backend
    python -m venv .venv
    source .venv/bin/activate
    pip install -r requirements.txt

Create `src/backend/.env` (do not commit):

    GEMINI_API_KEY=your_key_here
    ACCESS_CODE=your_access_code_here (Quota protection access code)

Start the API:

    uvicorn app.main:app --reload --port 8000

Health check:

- http://localhost:8000/health

---

### 2) Frontend (Vite + React)

Run:

    cd src/frontend
    npm install

Create `src/frontend/.env.local` (do not commit):

    VITE_API_BASE_URL=http://localhost:8000
    VITE_ELEVEN_AGENT_ID=your_elevenlabs_agent_id

Start the frontend:

    npm run dev

Open:

- http://localhost:5173

---

## Build & deploy 

Build frontend:

    cd src/frontend
    npm run build

Deploy via Firebase Hosting:

    firebase deploy --only hosting

Backend is deployed on Google Cloud Run.

---

## License

MIT — see the `LICENSE` file.