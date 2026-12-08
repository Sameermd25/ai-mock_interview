# Rehearse: AI Mock Interview Platform

A MERN app where users practise job interviews with an AI interviewer.

## Features
- Sign up and sign in (hashed passwords, JWT)
- Questions generated for any role, level and interview type, optionally from a job description
- Answer by typing, or by voice (Chrome and Edge); questions can be read aloud
- Per-answer score, strengths, improvements and a sample answer
- Final report with overall score and what to practise next
- Dashboard with history, score chart and resume
- Light and dark theme, responsive layout

## Tech stack
MongoDB + Mongoose, Express 5, React + Vite, Node.js, Tailwind CSS 4.
LLM: Google Gemini (default) or Groq, through their OpenAI-compatible APIs.

## Setup
You need **Node.js 20.19+ or 22.12+** and **MongoDB** (installed locally, or a free MongoDB Atlas cluster).

### 1. Backend
```bash
cd server
npm install
cp .env.example .env      # Windows: copy .env.example .env
```
Edit `server/.env`:
- `MONGO_URI`: keep the default for local MongoDB, or paste your Atlas connection string
- `JWT_SECRET`: any random text of 32+ characters
- `LLM_API_KEY`: a Gemini key from https://aistudio.google.com/apikey

For Groq instead, set `LLM_PROVIDER=groq` and use a key from https://console.groq.com/keys.

```bash
npm run dev
```

### 2. Frontend (second terminal)
```bash
cd client
npm install
npm run dev
```
Open http://localhost:5173

Without an API key the app runs in **demo mode**: fixed questions and length-based scores, marked by a banner.

## Tests
With MongoDB running: `cd server && npm test`.
The tests use a stand-in for the AI, so they need no key.

## Folder structure
```
server/src
  config/      environment settings
  models/      User, Interview
  routes/      auth, interviews
  services/    llm.js (API call), interviewer.js (prompts and validation)
  middleware/  auth, errors
client/src
  pages/       Landing, AuthPage, Dashboard, NewInterview, Interview
  components/  Layout, Feedback, Report, ui
  context/     AuthContext
  lib/         api client, voice input
```

## API
| Method | Route | Purpose |
|---|---|---|
| POST | /api/auth/register, /api/auth/login | Create account, sign in |
| GET | /api/auth/me | Current user |
| GET, POST | /api/interviews | List, create |
| GET, DELETE | /api/interviews/:id | View, delete |
| POST | /api/interviews/:id/questions/:questionId/answer | Score an answer |
| POST | /api/interviews/:id/finish | Build the report |

## How the AI part works
1. The server builds a prompt and asks the model to reply in JSON.
2. The reply is validated; a badly shaped reply is retried once.
3. User text is wrapped as data, to reduce the risk of prompt injection (it does not remove it).
4. The overall score is calculated in code from the per-question scores.
5. The API key stays on the server and is never sent to the browser.

## Troubleshooting
- **Could not start the server (MongoDB)**: start MongoDB, or check `MONGO_URI` (Atlas also needs your IP allowed).
- **AI service rejected the request**: check the key. Model names change; set `LLM_MODEL` to one your account lists. The server log shows the provider's error.
- **Rate limit reached**: free tiers have limits; wait and retry.

## Before deploying
Set `CLIENT_URL` on the server and `VITE_API_URL` (ending in `/api`) for the client build, use HTTPS,
and configure your host to serve `index.html` for all client routes.
