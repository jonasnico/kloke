# ⚡ Quizzer

A multiplayer trivia quiz app built with Astro, React, and Cloudflare PartyServer. Solo and real-time multiplayer modes, powered by the Open Trivia Database.

**Live site**: [jonasnico.github.io/quizzer](https://jonasnico.github.io/quizzer)

---

## Stack

| Layer | Tech |
|---|---|
| Frontend | Astro + React (TypeScript) |
| Styling | Modern plain CSS (`@layer`, `light-dark()`, `color-mix()`, nesting, `:has()`) |
| Multiplayer | [PartyServer](https://github.com/cloudflare/partykit/tree/main/packages/partyserver) + `partysocket` (WebSockets on Cloudflare Durable Objects) |
| Questions API | [Open Trivia Database](https://opentdb.com/) |
| Frontend hosting | GitHub Pages (static) |
| Multiplayer server | Cloudflare Workers + Durable Objects (`wrangler`) |

---

## Getting Started

### Prerequisites

- Node.js 22+
- pnpm (`npm install -g pnpm`)
- A free [Cloudflare account](https://dash.cloudflare.com/) (for deploying multiplayer)

### Installation

```bash
git clone https://github.com/jonasnico/quizzer.git
cd quizzer
pnpm install
```

### Environment

In local development, the multiplayer client automatically defaults to `localhost:1999`. You can optionally override it in `.env`:

```bash
PUBLIC_PARTYKIT_HOST=localhost:1999
```

---

## Running Locally

Multiplayer requires **two** terminals running simultaneously.

**Terminal 1 — Astro frontend:**

```bash
pnpm dev
# → http://localhost:4321/quizzer
```

**Terminal 2 — PartyServer (Wrangler):**

```bash
pnpm party:dev
# → http://localhost:1999
```

Solo quiz works with only Terminal 1. Terminal 2 is needed for the `/multiplayer` route.

---

## Deploying to Production

### Multiplayer Server — Cloudflare Workers

Deploy the multiplayer server to your Cloudflare account:

```bash
# Log in once
pnpm exec wrangler login

# Deploy (uses wrangler.jsonc)
pnpm party:deploy
```

After deploying, Wrangler will output your Worker URL:

```
https://quizzer.YOUR-SUBDOMAIN.workers.dev
```

### Frontend — GitHub Pages

The frontend deploys automatically on every push to `main` via GitHub Actions.

Set the `PUBLIC_PARTYKIT_HOST` variable in your GitHub repo so the production build knows where your Cloudflare Worker lives:

1. Go to your repo → **Settings → Variables and secrets → Actions**
2. Under **Variables** (not secrets), set:
   - Name: `PUBLIC_PARTYKIT_HOST`
   - Value: `quizzer.YOUR-SUBDOMAIN.workers.dev` (host only, without `https://`)

Then push to `main` — GitHub Actions will rebuild the frontend with the production host baked in.

---

## Project Structure

```
quizzer/
├── party/
│   └── index.ts          # PartyServer Worker (multiplayer game logic)
├── src/
│   ├── components/
│   │   ├── QuizConfig.astro       # Solo quiz config (Astro)
│   │   ├── QuizGame.tsx           # Solo quiz gameplay (React)
│   │   ├── QuizReview.tsx         # Solo answer review (React)
│   │   ├── MultiplayerApp.tsx     # Multiplayer connection + routing (React)
│   │   ├── MultiplayerLobby.tsx   # Multiplayer lobby + settings (React)
│   │   ├── MultiplayerGame.tsx    # Multiplayer gameplay + timer (React)
│   │   └── MultiplayerResults.tsx # Multiplayer final standings (React)
│   ├── layouts/
│   │   └── Layout.astro           # Global page shell + nav
│   ├── pages/
│   │   ├── index.astro            # Home / solo quiz config
│   │   ├── quiz.astro             # Solo quiz gameplay
│   │   ├── review.astro           # Solo answer review
│   │   └── multiplayer.astro      # Multiplayer lobby + game
│   ├── types/
│   │   └── index.ts               # Shared types (solo + multiplayer)
│   └── utils/
│       ├── api.ts                 # OpenTDB API client
│       └── styles.ts              # Shared UI style helpers
├── wrangler.jsonc                 # Cloudflare Worker + Durable Object config
└── astro.config.mjs
```

---

## Multiplayer Flow

1. **Host** visits `/multiplayer`, enters name → creates a room → gets a 6-character code
2. **Players** enter name + room code → join the lobby
3. Host configures the quiz (questions, category, difficulty, type) and starts the game
4. All players see the **same question simultaneously** with a **20-second countdown**
5. Answering early locks in your answer; timer expiry reveals the answer for everyone
6. Brief disconnects (e.g. switching tabs) keep your spot and score for 30 seconds and auto-reconnect
7. After each question: correct answer revealed + live leaderboard shown
8. Host advances to the next question; final podium after all questions

---

## Available Scripts

```bash
pnpm dev              # Start Astro dev server
pnpm build            # Production build
pnpm preview          # Preview the build locally
pnpm party:dev        # Start local PartyServer via Wrangler (port 1999)
pnpm party:deploy     # Deploy PartyServer to Cloudflare Workers
```

