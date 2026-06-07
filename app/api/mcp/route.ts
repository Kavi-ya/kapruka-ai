import { NextRequest, NextResponse } from 'next/server';

const MCP_ENDPOINT = 'https://mcp.kapruka.com/mcp';

// Proxy MCP tool calls to Kapruka
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    
    const response = await fetch(MCP_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json, text/event-stream',
      },
      body: JSON.stringify(body),
    });

    const text = await response.text();
    
    // Handle SSE or JSON
    let data;
    if (text.includes('data:')) {
      // Parse SSE
      const lines = text.split('\n').filter(l => l.startsWith('data:'));
      const messages = lines.map(l => {
        try { return JSON.parse(l.slice(5).trim()); } catch { return null; }
      }).filter(Boolean);
      data = messages[messages.length - 1] || { error: 'No data' };
    } else {
      try { data = JSON.parse(text); } catch { data = { result: text }; }
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error('MCP proxy error:', error);
    return NextResponse.json({ error: 'MCP proxy failed', details: String(error) }, { status: 500 });
  }
}
