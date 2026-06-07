# Kavi 🇱🇰 — Kapruka AI Shopping Assistant

> A full-screen AI shopping chat for Kapruka, Sri Lanka's #1 gifting platform.

**Live demo:** deploy your own in 5 minutes — see [DEPLOY.md](./DEPLOY.md)

## Features

- 💬 Immersive full-screen chat UI (dark gold aesthetic)
- 🔍 AI-powered product discovery via Kapruka MCP
- 🛒 Multi-item cart with quantity controls
- 🚚 Real-time delivery availability checking
- 💳 Guest checkout → direct payment URL
- 🎁 Gift messaging support
- 📦 Order tracking
- 🇱🇰 Sinhala (සිංහල) + Tanglish language support
- ⚡ Streaming responses with live tool-call status

## Quick Start

```bash
# 1. Get a free Groq API key at console.groq.com (no credit card)
# 2. Clone and run:
git clone https://github.com/YOUR_USERNAME/kapruka-ai
cd kapruka-ai
echo "GROQ_API_KEY=gsk_your_key" > .env.local
npm install && npm run dev
```

## Tech Stack

| Layer | Tech | Cost |
|-------|------|------|
| Frontend | Next.js 16 + Tailwind v4 | Free |
| AI | Groq (Llama 3.3 70B) | Free tier |
| Shopping | Kapruka MCP (`mcp.kapruka.com/mcp`) | Free |
| Hosting | Vercel | Free hobby tier |

**Total cost to run: $0**

## Deploy

See [DEPLOY.md](./DEPLOY.md) for step-by-step Vercel deployment instructions.
