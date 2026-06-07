# Kavi — Kapruka AI Shopping Assistant
## 100% Free to Deploy — No Paid API Keys Needed

### Tech Stack
- **AI:** Groq (free tier — llama-3.3-70b) — get key at console.groq.com, no credit card
- **MCP:** Kapruka MCP server (free public endpoint at mcp.kapruka.com)
- **Hosting:** Vercel (free hobby tier)
- **Framework:** Next.js 16

---

## Step 0: Get Your Free Groq API Key (2 minutes)

1. Go to **https://console.groq.com**
2. Sign up with Google / GitHub (no credit card)
3. Go to **API Keys** → **Create API Key**
4. Copy your key (`gsk_...`)

That's your only key. Free tier includes 30 req/min — plenty for a demo.

---

## Step 1: Push to GitHub

```bash
cd kapruka-ai
git init
git add .
git commit -m "Kavi AI Shopping — Kapruka hackathon"
git remote add origin https://github.com/YOUR_USERNAME/kapruka-ai.git
git push -u origin main
```

---

## Step 2: Deploy to Vercel

### Option A: CLI (fastest)
```bash
npm i -g vercel
vercel
```

### Option B: Dashboard
1. Go to **https://vercel.com/new**
2. Import your GitHub repo
3. Framework: **Next.js** (auto-detected)
4. Click **Deploy**

---

## Step 3: Add the API Key

Vercel Dashboard → Your Project → **Settings** → **Environment Variables**:

| Name | Value |
|------|-------|
| `GROQ_API_KEY` | `gsk_your_key_from_console.groq.com` |

Then **Redeploy** (Deployments tab → ⋯ → Redeploy).

---

## Local Development

```bash
cd kapruka-ai

# Create .env.local with your free Groq key
echo "GROQ_API_KEY=gsk_your_key_here" > .env.local

npm install
npm run dev
# Open http://localhost:3000
```

---

## Architecture

```
Browser → Next.js (Vercel free) → Groq API (free)
                                       ↕ tool calls
                               Kapruka MCP (free public)
                               mcp.kapruka.com/mcp
```

**How it works:**
1. User message → Next.js API route
2. Groq (Llama 3.3 70B) decides which Kapruka tools to call
3. Tools call `https://mcp.kapruka.com/mcp` via JSON-RPC
4. Results go back to Groq for a natural response
5. Streamed back to the browser word-by-word

**Cost: $0.00** — Groq free tier + Vercel free tier + Kapruka public MCP.

---

## Features

| Feature | Status |
|---------|--------|
| Product search with image carousels | ✅ |
| Multi-item cart | ✅ |
| Delivery date checking | ✅ |
| Guest checkout → payment URL | ✅ |
| Gift messaging | ✅ |
| Order tracking | ✅ |
| Sinhala language support (සිංහල) | ✅ |
| Tanglish support | ✅ |
| Full-screen immersive UI | ✅ |
| Live tool-call status | ✅ |
