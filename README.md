# 🎤 VYBE

A cinematic 3D virtual karaoke stage. Search any song, sing with time-synced lyrics,
get an honest pitch-based score, throw roses at the singer, trigger a laser show, and
compete head-to-head with friends in real rooms.

## Features

- **3D karaoke stage** (React Three Fiber) — lasers, disco ball, reactive floor, EQ wall, crowd
- **Time-synced lyrics** (LRCLIB) with auto-align + manual offset
- **Honest scoring** — real autocorrelation pitch detection (coverage + tonality + rhythm)
- **Live Vocals** — real-time mic monitoring with reverb/echo (headphones recommended)
- **Duets** — line-by-line turn assignment with per-singer scoring
- **Compete** — server-authoritative head-to-head tournaments with a winner ceremony
- **Real multiplayer rooms** — Socket.IO, server owns roster / current singer / scores
- **Laser Show** — player-controlled light modes (sweep / strobe / rave / chase)

## Project structure

```
vybe/
├── frontend/   # Vite + React + TypeScript + R3F + Zustand + Tailwind
└── backend/    # Express + Socket.IO (YouTube search, lyrics, rooms)
```

## Setup

### Backend

```bash
cd backend
npm install
cp .env.example .env      # then add your YouTube API key
npm run dev               # http://localhost:5003
```

### Frontend

```bash
cd frontend
npm install
npm run dev               # http://localhost:3002 (proxies /api to backend)
```

## Environment

The backend needs a YouTube Data API v3 key. Copy `backend/.env.example` to
`backend/.env` and set `YOUTUBE_API_KEY`. Never commit your real `.env`.

## Notes

- **Live Vocals monitoring** is off by default — enable it with headphones to avoid feedback.
- **Compete** runs server-authoritative when 2+ people join a room; solo falls back to
  single-device "pass the mic".
- Scoring measures clear, steady, well-timed singing (tonality), not exact melody-matching.
