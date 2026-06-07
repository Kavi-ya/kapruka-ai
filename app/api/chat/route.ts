import Anthropic from '@anthropic-ai/sdk';
import { NextRequest, NextResponse } from 'next/server';
import { SYSTEM_PROMPT } from '@/lib/mcp-tools';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

type MessageParam = {
  role: 'user' | 'assistant';
  content: string;
};

export async function POST(req: NextRequest) {
  const encoder = new TextEncoder();
  const { messages } = await req.json() as { messages: MessageParam[] };

  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: unknown) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      };

      try {
        const response = await anthropic.beta.messages.stream({
          model: 'claude-opus-4-5',
          max_tokens: 4096,
          system: SYSTEM_PROMPT,
          messages,
          betas: ['mcp-client-2025-04-04'],
          mcp_servers: [
            {
              type: 'url',
              url: 'https://mcp.kapruka.com/mcp',
              name: 'kapruka',
            }
          ],
        });

        for await (const event of response) {
          // Stream text deltas
          if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
            send({ type: 'text', text: event.delta.text });
          }

          // Tool use starts (MCP tool calls)
          if (event.type === 'content_block_start' && event.content_block.type === 'tool_use') {
            const toolNames: Record<string, string> = {
              kapruka_search_products: '🔍 Searching catalog...',
              kapruka_get_product: '📦 Fetching product details...',
              kapruka_list_categories: '🗂️ Loading categories...',
              kapruka_list_delivery_cities: '📍 Finding your city...',
              kapruka_check_delivery: '🚚 Checking delivery availability...',
              kapruka_create_order: '🛒 Creating your order...',
              kapruka_track_order: '📦 Tracking your order...',
            };
            const name = event.content_block.name;
            send({ type: 'tool_call', name, label: toolNames[name] || `⚡ ${name}...` });
          }

          // Tool result (MCP response received)
          if (event.type === 'content_block_stop') {
            send({ type: 'tool_done' });
          }
        }

        send({ type: 'done' });
        controller.close();
      } catch (error) {
        console.error('Chat API error:', error);
        // Fall back to non-MCP mode with mock data if MCP fails
        send({ type: 'text', text: "I'm having a bit of trouble connecting to Kapruka right now. Please try again in a moment! 🙏" });
        send({ type: 'done' });
        controller.close();
      }
    }
  });

  return new NextResponse(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}
