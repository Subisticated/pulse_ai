# ⚡ Pulse AI — Autonomous Monitoring Frontend

> **Enterprise-grade, single-page dashboard for the Pulse AI autonomous agent.**  
> Judges open ONE URL and watch an AI agent detect, investigate, and resolve incidents — zero human intervention.

![Pulse AI Dashboard](./public/screenshot.png)

---

## 🚀 Quick Start (Local)

```bash
# 1. Clone / enter directory
cd pulse-frontend-demo

# 2. Install dependencies
npm install

# 3. Configure backend URL
cp .env.local.example .env.local
# Edit NEXT_PUBLIC_BACKEND_URL to point to your running backend

# 4. Start dev server
npm run dev
# → http://localhost:3000
```

Requires the [Pulse Backend](../pulse-backend) running on `http://localhost:8080`.

---

## 📦 Tech Stack

| Layer | Technology |
|---|---|
| Framework | **Next.js 15** (App Router, Turbopack) |
| Language | **TypeScript** (strict) |
| Styling | **Tailwind CSS v4** |
| Animation | **Framer Motion** |
| Charts | **Recharts** |
| Icons | **Lucide React** |
| Real-time | **Native WebSocket** (auto-reconnect) |
| Deploy | **Vercel** (zero-config) |

---

## 🏗️ Architecture

```
src/
├── app/
│   ├── layout.tsx          # Root layout + SEO metadata
│   ├── page.tsx            # Entry → Dashboard
│   └── globals.css         # Dark design system
├── components/
│   ├── Dashboard.tsx       # Main orchestrator
│   ├── TopNav.tsx          # Header with live status
│   ├── RCACard.tsx         # AI Root Cause Analysis card
│   ├── panels/
│   │   ├── LeftPanel.tsx   # System status + scenario triggers
│   │   ├── CenterPanel.tsx # Agent thought stream ⭐
│   │   ├── RightPanel.tsx  # Metrics charts
│   │   └── BottomPanel.tsx # Incident timeline + demo progress
│   └── ui/
│       ├── GlassCard.tsx   # Glassmorphism card
│       ├── PulseButton.tsx # Button variants
│       └── StatusDot.tsx   # Animated status indicator
├── hooks/
│   ├── useDashboardData.ts # Polls all backend APIs every 5s
│   ├── useWebSocket.ts     # WS with auto-reconnect
│   └── useAgentSimulation.ts # 90-sec Judge Mode demo engine
└── lib/
    ├── types.ts            # All TypeScript interfaces
    ├── api.ts              # Backend API client
    └── utils.ts            # Formatters + constants
```

---

## 🎯 Features

### Judge Mode ⭐⭐⭐⭐⭐
Click **"Start Autonomous Demo"** → watch the full 90-second flow:
1. **Normal Traffic** — System operating at baseline
2. **Payment Failure** — Chaos scenario injected via `/chaos/payment_failure`
3. **Detection** — AI agent detects 34.7% error spike
4. **Investigation** — Parallel tool calls: `FetchLogs()`, `FetchMetrics()`, `FetchIncidents()`
5. **Decision** — Root cause identified with 92% confidence
6. **Action** — PagerDuty alert + circuit breaker activated
7. **Recovery** — Error rate falling, latency recovering
8. **Resolved** — MTTR: 90 seconds. Zero human intervention.

### Test Agent Yourself
Select any scenario from the left panel:
- 🟢 Normal Traffic
- 🔴 Payment Failure
- 🟡 Latency Spike
- 🟠 Auth Storm
- 🔴 Cascade Failure

The agent responds autonomously with real reasoning.

### Real-time Everything
- WebSocket connected to backend (`/ws`) — auto-reconnects
- Metrics polled every 5 seconds
- Incidents update instantly via WS push
- Agent thought stream with typing animation

### AI RCA Cards
For any active incident, click "Analyze" to trigger Groq Llama-3.1:
- Root cause with confidence score
- Evidence list
- Suggested fix
- Re-analyze button

---

## 🌐 Deploy to Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Set environment variables in Vercel dashboard:
# NEXT_PUBLIC_BACKEND_URL = https://your-backend.fly.dev
# NEXT_PUBLIC_WS_URL      = wss://your-backend.fly.dev/ws
```

Or connect your GitHub repo to Vercel for automatic deployments.

---

## 🔌 Backend API Reference

| Endpoint | Method | Description |
|---|---|---|
| `/api/v1/health` | GET | Backend health check |
| `/api/v1/metrics` | GET | Aggregated time-series metrics |
| `/api/v1/incidents` | GET | Incident list with filtering |
| `/api/v1/incidents/:id/resolve` | PATCH | Resolve an incident |
| `/api/v1/rca` | POST | AI root cause analysis |
| `/api/v1/topology` | GET | Service dependency graph |
| `/chaos/:scenario` | POST | Trigger chaos scenario |
| `/chaos/status` | GET | Current chaos state |
| `ws://host/ws` | WS | Real-time incident + metrics push |

---

## 🎨 Design System

- **Background**: `#09090b` (near-black) with subtle grid pattern
- **Glassmorphism** cards: `bg-white/[0.03]` + `backdrop-blur`
- **Radial glow**: Blue/violet gradient from top center
- **Typography**: Inter (Google Fonts)
- **Animations**: Framer Motion for thought entries, progress bars, card transitions
- **Color palette**: Zinc/Slate base, Red/Amber/Emerald/Blue/Violet accents

---

## 📋 Environment Variables

| Variable | Default | Description |
|---|---|---|
| `NEXT_PUBLIC_BACKEND_URL` | `http://localhost:8080` | Go backend URL |
| `NEXT_PUBLIC_WS_URL` | `ws://localhost:8080/ws` | WebSocket URL |
