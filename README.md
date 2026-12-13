# KLOKE

Solo and real-time multiplayer trivia powered by [Open Trivia Database](https://opentdb.com/).

**Live:** [jonasnico.github.io/kloke](https://jonasnico.github.io/kloke)

## Stack

- **Frontend:** Astro + React (TypeScript), plain CSS
- **Multiplayer:** Cloudflare Workers + Durable Objects (`partyserver` / `partysocket`)
- **Hosting:** GitHub Pages (frontend) + Cloudflare Workers (multiplayer)

## Local Development

Requires Node.js 26+ and pnpm.

```bash
pnpm install
pnpm dev          # Frontend → http://localhost:4321/kloke
pnpm party:dev    # Multiplayer server → http://localhost:1999
```

Solo mode works with just `pnpm dev`. Run `pnpm party:dev` in a second terminal for `/multiplayer`.

## Deployment

- **Frontend:** Deploys automatically to GitHub Pages on push to `main`. Set `PUBLIC_PARTYKIT_HOST` (host only, without `https://`) under **Settings → Secrets and variables → Actions → Variables**.
- **Multiplayer:** Run `pnpm exec wrangler login` once, then `pnpm party:deploy`.

