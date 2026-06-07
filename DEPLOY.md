# Kavi — Kapruka AI Shopping Assistant
## Deploy to Vercel in 5 Minutes

### What You're Deploying
A full-screen AI shopping chat powered by Claude + the official Kapruka MCP server.

**Key architecture win:** Uses Anthropic's native `mcp-client-2025-04-04` beta — Claude connects directly to `https://mcp.kapruka.com/mcp` via streamable-http. No manual tool wrappers, no proxy routes. Claude discovers and calls all 7 Kapruka tools natively, just like Claude Desktop does.

**Features:**
- 🤖 AI agent "Kavi" — warm, witty, Sri Lankan-culture-aware
- 🔌 Native MCP integration via Anthropic SDK beta
- 🛒 Multi-item cart with quantity controls
- 🚚 Real-time delivery checking before confirming
- 💳 Guest checkout → direct payment URL
- 🇱🇰 Sinhala + Tanglish language support
- 📍 Order tracking
- 🎁 Gift messaging in checkout
- 🎨 Immersive dark-gold full-screen UI

---

## Step 1: Push to GitHub

```bash
cd kapruka-ai
git init
git add .
git commit -m "Kavi AI Shopping — Kapruka hackathon entry"
git remote add origin https://github.com/YOUR_USERNAME/kapruka-ai.git
git push -u origin main
```

## Step 2: Deploy to Vercel

### Option A: Vercel CLI (fastest)
```bash
npm i -g vercel
vercel
# Framework: Next.js (auto-detected), all defaults are fine
```

### Option B: Vercel Dashboard
1. Go to https://vercel.com/new
2. Import your GitHub repo
3. Framework: **Next.js** (auto-detected)
4. Click **Deploy**

## Step 3: Add Environment Variables

In Vercel Dashboard → Your Project → Settings → Environment Variables:

| Variable | Value |
|----------|-------|
| `ANTHROPIC_API_KEY` | `sk-ant-api03-...` from console.anthropic.com |

Click **Redeploy** after saving.

## Step 4: Custom Domain (Optional)
Vercel → Settings → Domains → Add `kavi.yourdomain.com`

---

## Local Development

```bash
cd kapruka-ai
echo "ANTHROPIC_API_KEY=sk-ant-YOUR_KEY" > .env.local
npm install
npm run dev
# Open http://localhost:3000
```

---

## Architecture

```
User Browser
     │
     ▼
Next.js App (Vercel)
     │
     └── /app/api/chat/route.ts  ← Streaming endpoint
              │
              └── Anthropic API (claude-opus-4-5)
                   + betas: ['mcp-client-2025-04-04']
                   + mcp_servers: [{ url: 'https://mcp.kapruka.com/mcp' }]
                        │
                        └── Kapruka MCP Server (streamable-http)
                             ├── kapruka_search_products
                             ├── kapruka_get_product
                             ├── kapruka_list_categories
                             ├── kapruka_list_delivery_cities
                             ├── kapruka_check_delivery
                             ├── kapruka_create_order
                             └── kapruka_track_order
```

**Why this is the right approach:** The Anthropic SDK's native MCP client (`mcp-client-2025-04-04` beta) handles the full MCP lifecycle — tool discovery, SSE parsing, session management, retries. We pass the MCP server URL and the SDK does everything else. No manual JSON-RPC, no tool schema duplication.

## Key Files

| File | Purpose |
|------|---------|
| `app/page.tsx` | Main chat UI — full screen, cart state, streaming |
| `app/api/chat/route.ts` | Streaming endpoint with native MCP integration |
| `lib/mcp-tools.ts` | Kavi's system prompt + personality |
| `components/MessageBubble.tsx` | Rich message rendering (products, cards, orders) |
| `components/ProductCard.tsx` | Product carousel with add-to-cart |
| `components/CartSidebar.tsx` | Slide-out cart with checkout trigger |

## What Judges Will See

1. **Native MCP** — Claude calls Kapruka tools directly, no wrapper overhead
2. **Live tool status** — "🔍 Searching catalog..." shown as Claude works
3. **Product carousels** — Claude extracts product JSON from tool results, UI renders as cards
4. **Full checkout loop** — cart → delivery check → order → payment URL
5. **Sinhala** — toggle to සිං, Kavi fully switches to Sinhala
6. **Gift messages** — collected during checkout
7. **Multi-item cart** — add multiple products, adjust quantities
