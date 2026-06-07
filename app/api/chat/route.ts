import { NextRequest, NextResponse } from 'next/server';
import { SYSTEM_PROMPT, KAPRUKA_TOOLS } from '@/lib/mcp-tools';

const MCP_URL = 'https://mcp.kapruka.com/mcp';

// ── MCP helpers ───────────────────────────────────────────────────────────────
let mcpSessionId: string | null = null;

async function mcpPost(body: object, sessionId?: string) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' };
  if (sessionId) headers['Mcp-Session-Id'] = sessionId;

  const res = await fetch(MCP_URL, { method: 'POST', headers, body: JSON.stringify(body) });

  // Grab session id from response headers if present
  const sid = res.headers.get('mcp-session-id') || res.headers.get('Mcp-Session-Id');
  if (sid) mcpSessionId = sid;

  const text = await res.text();

  // Parse SSE or JSON
  if (text.trim().startsWith('data:') || text.includes('\ndata:')) {
    const lines = text.split('\n').filter(l => l.startsWith('data:'));
    for (const line of [...lines].reverse()) {
      try {
        const parsed = JSON.parse(line.slice(5).trim());
        if (parsed?.result !== undefined) return parsed.result;
      } catch { /* skip */ }
    }
    return null;
  }
  try { const j = JSON.parse(text); return j?.result ?? j; }
  catch { return { raw: text }; }
}

async function ensureSession() {
  if (mcpSessionId) return mcpSessionId;
  await mcpPost({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'kavi', version: '1.0' } } });
  return mcpSessionId;
}

async function callTool(name: string, args: Record<string, unknown>): Promise<string> {
  try {
    const sid = await ensureSession();
    const result = await mcpPost({ jsonrpc: '2.0', id: Date.now(), method: 'tools/call', params: { name, arguments: args } }, sid ?? undefined);
    if (!result) return JSON.stringify({ error: 'No result from MCP' });
    if (result.content) {
      const content = Array.isArray(result.content) ? result.content : [result.content];
      return content.map((c: { text?: string; type?: string }) => c.text ?? JSON.stringify(c)).join('\n');
    }
    return JSON.stringify(result);
  } catch (err) {
    console.error(`MCP tool error (${name}):`, err);
    return JSON.stringify({ error: String(err) });
  }
}

// ── Groq chat ─────────────────────────────────────────────────────────────────
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL = 'llama-3.3-70b-versatile'; // free, fast, supports tool use

async function groqStream(messages: object[], tools: object[], signal: AbortSignal): Promise<Response> {
  return fetch(GROQ_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
    body: JSON.stringify({ model: GROQ_MODEL, messages, tools, tool_choice: 'auto', stream: true, max_tokens: 2048 }),
    signal,
  });
}

async function groqNoStream(messages: object[], tools: object[]): Promise<{ choices: Array<{ message: { role: string; content: string | null; tool_calls?: Array<{ id: string; function: { name: string; arguments: string } }> } }> }> {
  const res = await fetch(GROQ_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
    body: JSON.stringify({ model: GROQ_MODEL, messages, tools, tool_choice: 'auto', max_tokens: 2048 }),
  });
  return res.json();
}

// ── Route ─────────────────────────────────────────────────────────────────────
type ChatMessage = { role: string; content: string };

export async function POST(req: NextRequest) {
  const encoder = new TextEncoder();
  const { messages } = await req.json() as { messages: ChatMessage[] };

  const abortController = new AbortController();
  req.signal.addEventListener('abort', () => abortController.abort());

  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: unknown) => {
        try { controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`)); } catch { /* closed */ }
      };

      try {
        const systemMsg = { role: 'system', content: SYSTEM_PROMPT };
        let conversation: object[] = [systemMsg, ...messages];

        // Agentic loop — Groq → tool calls → Groq → tool calls → ... → final answer
        for (let turn = 0; turn < 8; turn++) {
          const response = await groqNoStream(conversation, KAPRUKA_TOOLS);
          const msg = response.choices?.[0]?.message;
          if (!msg) break;

          conversation.push(msg);

          const toolCalls = msg.tool_calls;
          if (!toolCalls || toolCalls.length === 0) {
            // Final answer — stream it character by character for effect
            const text = msg.content ?? '';
            const words = text.split(' ');
            for (const word of words) {
              send({ type: 'text', text: word + ' ' });
              await new Promise(r => setTimeout(r, 8));
            }
            break;
          }

          // Execute tool calls
          const toolResults = [];
          for (const tc of toolCalls) {
            const name = tc.function.name;
            let args: Record<string, unknown> = {};
            try { args = JSON.parse(tc.function.arguments || '{}'); } catch { /* skip */ }

            const toolLabels: Record<string, string> = {
              kapruka_search_products: '🔍 Searching catalog...',
              kapruka_get_product: '📦 Fetching product details...',
              kapruka_list_categories: '🗂️ Loading categories...',
              kapruka_list_delivery_cities: '📍 Finding your city...',
              kapruka_check_delivery: '🚚 Checking delivery...',
              kapruka_create_order: '🛒 Creating your order...',
              kapruka_track_order: '📦 Tracking order...',
            };
            send({ type: 'tool_call', name, label: toolLabels[name] || `⚡ ${name}...` });

            const result = await callTool(name, args);
            send({ type: 'tool_done' });

            toolResults.push({ role: 'tool', tool_call_id: tc.id, content: result });
          }
          conversation = [...conversation, ...toolResults];
        }

        send({ type: 'done' });
        controller.close();
      } catch (err) {
        console.error('Chat error:', err);
        send({ type: 'text', text: "Something went wrong — please try again! 🙏" });
        send({ type: 'done' });
        controller.close();
      }
    }
  });

  return new NextResponse(stream, {
    headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' },
  });
}
