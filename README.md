# Real-Time ISS & News Dashboard

React + Vite dashboard for live ISS tracking, news browsing, charts, and a dashboard-only AI chat assistant.

## Features

- ISS position polling every 15 seconds with a Leaflet map and last 15-point trajectory.
- Haversine speed calculation with a 30-point speed trend chart.
- Nearest location estimate, manual refresh, and resilient fallback tracking if the public ISS API is unavailable.
- People-in-space panel using the open-notify astronaut endpoint.
- Two news categories with 5 articles each, 15-minute localStorage cache, search, sort, refresh, and distribution chart filtering.
- Floating chatbot that only answers from current dashboard ISS, astronaut, and news state.
- Dark/light theme toggle, loading states, retryable errors, and toast notifications.

## Setup

```bash
npm install
cp .env.example .env
npm run dev
```

Optional `.env` values:

```bash
VITE_NEWS_API_KEY=your_newsapi_key_here
VITE_AI_TOKEN=your_huggingface_key_here
```

Without a news key, the app uses built-in demo articles so the dashboard remains usable. Without a Hugging Face token, the chatbot uses a local dashboard-only answer engine.

## Build

```bash
npm run lint
npm run build
```

## Deploy

Push the repository to GitHub, import it in Vercel, and add:

- `VITE_NEWS_API_KEY`
- `VITE_AI_TOKEN`

Then deploy with Vercel or:

```bash
vercel --prod
```
