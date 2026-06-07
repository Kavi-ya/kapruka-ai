'use client';
import { useState, useRef, useEffect, useCallback } from 'react';
import { MessageBubble, TypingIndicator, Message } from '@/components/MessageBubble';
import { CartSidebar } from '@/components/CartSidebar';

interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  image?: string;
}

interface Product {
  id: string;
  name: string;
  price: number;
  currency?: string;
  image?: string;
  url?: string;
  category?: string;
}

const SUGGESTIONS = [
  "🎂 Birthday cake for mom",
  "💐 Send flowers to Colombo",
  "🎁 Gift hamper under LKR 5000",
  "🍫 Chocolate box delivery",
  "📦 Track my order",
  "🧸 Soft toys for kids",
];

const SINHALA_SUGGESTIONS = [
  "🎂 අම්මාට cake එකක්",
  "💐 Colombo flowers",
  "🎁 Birthday gift ideas",
];

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '0',
      role: 'assistant',
      content: `**Hey there! I'm Kavi** 👋

Your personal shopping guide for **Kapruka** — Sri Lanka's #1 gifting platform.

Whether you're sending a birthday cake to Kandy, roses to Colombo, or a surprise hamper to your loved ones anywhere in Sri Lanka — I've got you covered. 🇱🇰

**What are we shopping for today?**`,
      timestamp: new Date(),
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartBounce, setCartBounce] = useState(false);
  const [lang, setLang] = useState<'en' | 'si' | 'ta'>('en');
  const [toolStatus, setToolStatus] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => { scrollToBottom(); }, [messages, isLoading, scrollToBottom]);

  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);

  const addToCart = useCallback((product: Product) => {
    setCart(prev => {
      const existing = prev.find(i => i.id === product.id);
      if (existing) {
        return prev.map(i => i.id === product.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, { id: product.id, name: product.name, price: product.price, quantity: 1, image: product.image }];
    });
    setCartBounce(true);
    setTimeout(() => setCartBounce(false), 600);

    // Notify chat
    const confirmMsg: Message = {
      id: Date.now().toString(),
      role: 'assistant',
      content: `✅ **Added to cart!** ${product.name}\n\nYour cart now has ${cart.length + 1 > 0 ? cart.reduce((s,i) => s+i.quantity, 0) + 1 : 1} item(s). Want to add anything else, or shall we head to checkout? 🛒`,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, confirmMsg]);
  }, [cart]);

  const viewDetails = useCallback((productId: string) => {
    sendMessage(`Tell me more about product ${productId}`);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const checkoutFromCart = useCallback(() => {
    if (cart.length === 0) return;
    setCartOpen(false);
    const cartSummary = cart.map(i => `${i.quantity}x ${i.name} (LKR ${i.price.toLocaleString()})`).join(', ');
    sendMessage(`I want to checkout with: ${cartSummary}. Total items: ${cartCount}. Please guide me through the checkout process.`);
  }, [cart, cartCount]); // eslint-disable-line react-hooks/exhaustive-deps

  const parseAIResponse = useCallback((text: string) => {
    let products: Product[] | undefined;
    let orderConfirm: Message['orderConfirm'];
    let deliveryCheck: Message['deliveryCheck'];

    // Extract products block
    const productsMatch = text.match(/```products\n([\s\S]*?)```/);
    if (productsMatch) {
      try {
        const data = JSON.parse(productsMatch[1]);
        products = Array.isArray(data) ? data : data.products || [];
      } catch { /* skip */ }
    }

    // Extract order confirm
    const orderMatch = text.match(/```order-confirm\n([\s\S]*?)```/);
    if (orderMatch) {
      try { orderConfirm = JSON.parse(orderMatch[1]); } catch { /* skip */ }
    }

    // Extract delivery check
    const deliveryMatch = text.match(/```delivery-check\n([\s\S]*?)```/);
    if (deliveryMatch) {
      try { deliveryCheck = JSON.parse(deliveryMatch[1]); } catch { /* skip */ }
    }

    return { products, orderConfirm, deliveryCheck };
  }, []);

  const sendMessage = useCallback(async (text?: string) => {
    const messageText = text || input.trim();
    if (!messageText || isLoading) return;

    setInput('');
    setToolStatus('');

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: messageText,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);

    const apiMessages = [...messages, userMsg].map(m => ({
      role: m.role,
      content: m.content,
    }));

    try {
      abortRef.current = new AbortController();

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: apiMessages }),
        signal: abortRef.current.signal,
      });

      const reader = response.body!.getReader();
      const decoder = new TextDecoder();

      let assistantText = '';
      const assistantId = (Date.now() + 1).toString();

      // Add empty message to stream into
      setMessages(prev => [...prev, {
        id: assistantId,
        role: 'assistant',
        content: '',
        timestamp: new Date(),
      }]);

      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          try {
            const event = JSON.parse(line.slice(6));

            if (event.type === 'text') {
              assistantText += event.text;
              const { products, orderConfirm, deliveryCheck } = parseAIResponse(assistantText);
              setMessages(prev => prev.map(m => m.id === assistantId
                ? { ...m, content: assistantText, products, orderConfirm, deliveryCheck }
                : m
              ));
            } else if (event.type === 'tool_call') {
              const toolNames: Record<string, string> = {
                kapruka_search_products: '🔍 Searching catalog...',
                kapruka_get_product: '📦 Fetching product details...',
                kapruka_list_categories: '🗂️ Loading categories...',
                kapruka_list_delivery_cities: '📍 Finding your city...',
                kapruka_check_delivery: '🚚 Checking delivery...',
                kapruka_create_order: '🛒 Creating your order...',
                kapruka_track_order: '📦 Tracking order...',
              };
              setToolStatus(toolNames[event.name] || `⚡ ${event.name}...`);
            } else if (event.type === 'tool_result') {
              setToolStatus('');
            } else if (event.type === 'done') {
              setToolStatus('');
            }
          } catch { /* skip malformed events */ }
        }
      }
    } catch (error) {
      if ((error as Error).name !== 'AbortError') {
        setMessages(prev => [...prev, {
          id: Date.now().toString(),
          role: 'assistant',
          content: "Oops! Something went wrong. Please try again 😅",
          timestamp: new Date(),
        }]);
      }
    } finally {
      setIsLoading(false);
      setToolStatus('');
    }
  }, [input, isLoading, messages, parseAIResponse]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const getLangGreeting = () => {
    if (lang === 'si') return 'සිංහලෙන් කතා කරන්න...';
    if (lang === 'ta') return 'தமிழில் பேசுங்கள்...';
    return 'Ask Kavi anything — gifts, delivery, tracking...';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', position: 'relative', overflow: 'hidden' }}>

      {/* Background */}
      <div style={{
        position: 'fixed', inset: 0, zIndex: 0,
        background: 'radial-gradient(ellipse 80% 60% at 50% -10%, rgba(212,168,83,0.12) 0%, transparent 60%), radial-gradient(ellipse 60% 40% at 80% 80%, rgba(212,168,83,0.06) 0%, transparent 50%), var(--bg)',
      }} />

      {/* Top bar */}
      <header style={{
        position: 'relative', zIndex: 10,
        background: 'rgba(12,10,9,0.8)', backdropFilter: 'blur(16px)',
        borderBottom: '1px solid var(--border)',
        padding: '0 24px',
        height: 64,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        flexShrink: 0,
      }}>
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 40, height: 40, borderRadius: 12,
            background: 'linear-gradient(135deg, var(--gold) 0%, var(--gold2) 100%)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 20, fontWeight: 900, color: 'var(--bg)',
            boxShadow: '0 4px 16px rgba(212,168,83,0.4)',
          }}>K</div>
          <div>
            <div style={{ fontSize: 17, fontWeight: 700, fontFamily: 'Playfair Display, serif', color: 'var(--text)', lineHeight: 1.2 }}>
              Kavi
            </div>
            <div style={{ fontSize: 11, color: 'var(--text3)', letterSpacing: '0.05em' }}>
              KAPRUKA AI • POWERED BY CLAUDE
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {/* Language selector */}
          <div style={{ display: 'flex', background: 'var(--surface)', borderRadius: 10, padding: 3, border: '1px solid var(--border)', gap: 2 }}>
            {(['en', 'si', 'ta'] as const).map(l => (
              <button
                key={l}
                className={`lang-btn ${lang === l ? 'active' : ''}`}
                style={{
                  padding: '4px 10px', fontSize: 12, fontWeight: 600,
                  background: lang === l ? 'var(--gold)' : 'transparent',
                  color: lang === l ? 'var(--bg)' : 'var(--text3)',
                  border: 'none', borderRadius: 7, cursor: 'pointer',
                }}
                onClick={() => setLang(l)}
              >
                {l === 'en' ? 'EN' : l === 'si' ? 'සිං' : 'தமி'}
              </button>
            ))}
          </div>

          {/* Cart button */}
          <button
            onClick={() => setCartOpen(true)}
            style={{
              position: 'relative', background: 'var(--surface)', border: '1px solid var(--border)',
              borderRadius: 12, padding: '8px 16px', cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: 8,
              color: 'var(--text)', transition: 'all 0.2s ease',
            }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--gold)'; e.currentTarget.style.color = 'var(--gold)'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text)'; }}
          >
            <span style={{ fontSize: 18, animation: cartBounce ? 'cartBounce 0.4s ease' : 'none' }}>🛒</span>
            <span style={{ fontSize: 14, fontWeight: 600 }}>Cart</span>
            {cartCount > 0 && (
              <div style={{
                background: 'var(--gold)', color: 'var(--bg)',
                borderRadius: '50%', width: 20, height: 20,
                fontSize: 11, fontWeight: 700,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                {cartCount}
              </div>
            )}
          </button>
        </div>
      </header>

      {/* Messages area */}
      <div style={{ flex: 1, overflowY: 'auto', position: 'relative', zIndex: 5 }}>
        <div style={{ maxWidth: 820, margin: '0 auto', padding: '24px 20px 12px' }}>
          {messages.map(msg => (
            <div key={msg.id} style={{ marginBottom: 16 }}>
              <MessageBubble
                message={msg}
                onAddToCart={addToCart}
                onViewDetails={viewDetails}
              />
            </div>
          ))}

          {/* Tool status */}
          {toolStatus && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16,
              padding: '10px 16px', background: 'rgba(212,168,83,0.08)',
              border: '1px solid rgba(212,168,83,0.2)', borderRadius: 12,
            }}>
              <div style={{
                width: 16, height: 16, border: '2px solid var(--gold)',
                borderTopColor: 'transparent', borderRadius: '50%',
                animation: 'spin-slow 0.8s linear infinite', flexShrink: 0,
              }} />
              <span style={{ fontSize: 13, color: 'var(--gold)', fontWeight: 500 }}>{toolStatus}</span>
            </div>
          )}

          {isLoading && !toolStatus && <TypingIndicator />}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Suggestions row */}
      {messages.length <= 2 && !isLoading && (
        <div style={{
          position: 'relative', zIndex: 5,
          padding: '8px 20px',
          display: 'flex', gap: 8, overflowX: 'auto',
          maxWidth: 860, margin: '0 auto', width: '100%',
          scrollbarWidth: 'none',
        }}>
          {(lang === 'si' ? SINHALA_SUGGESTIONS : SUGGESTIONS).map(s => (
            <button key={s} className="chip" onClick={() => sendMessage(s)} style={{ flexShrink: 0 }}>
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Input area */}
      <div style={{
        position: 'relative', zIndex: 5, flexShrink: 0,
        background: 'rgba(12,10,9,0.9)', backdropFilter: 'blur(16px)',
        borderTop: '1px solid var(--border)',
        padding: '16px 20px 20px',
      }}>
        <div style={{ maxWidth: 820, margin: '0 auto' }}>
          <div
            className="input-glow"
            style={{
              display: 'flex', alignItems: 'flex-end', gap: 12,
              background: 'var(--surface)', borderRadius: 16,
              border: '1px solid var(--border)', padding: '12px 14px 12px 18px',
              transition: 'all 0.2s ease',
            }}
          >
            <textarea
              ref={inputRef}
              value={input}
              onChange={e => {
                setInput(e.target.value);
                e.target.style.height = 'auto';
                e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
              }}
              onKeyDown={handleKeyDown}
              placeholder={getLangGreeting()}
              rows={1}
              style={{
                flex: 1, background: 'none', border: 'none', outline: 'none',
                color: 'var(--text)', fontSize: 15, lineHeight: 1.5, resize: 'none',
                fontFamily: 'DM Sans, sans-serif', minHeight: 24, maxHeight: 120,
              }}
            />
            <button
              onClick={() => sendMessage()}
              disabled={!input.trim() || isLoading}
              className="btn-gold"
              style={{
                width: 44, height: 44, borderRadius: 12, flexShrink: 0,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 18, opacity: !input.trim() || isLoading ? 0.4 : 1,
                cursor: !input.trim() || isLoading ? 'not-allowed' : 'pointer',
              }}
            >
              {isLoading ? (
                <div style={{ width: 18, height: 18, border: '2px solid var(--bg)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin-slow 0.8s linear infinite' }} />
              ) : '→'}
            </button>
          </div>
          <div style={{ textAlign: 'center', marginTop: 10, fontSize: 11, color: 'var(--text3)' }}>
            Kavi can make mistakes · <a href="https://kapruka.com" target="_blank" style={{ color: 'var(--gold)', textDecoration: 'none' }}>kapruka.com</a> · All payments processed securely
          </div>
        </div>
      </div>

      {/* Cart sidebar */}
      <CartSidebar
        items={cart}
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        onUpdateQuantity={(id, qty) => setCart(prev => prev.map(i => i.id === id ? { ...i, quantity: qty } : i))}
        onRemove={(id) => setCart(prev => prev.filter(i => i.id !== id))}
        onCheckout={checkoutFromCart}
      />
    </div>
  );
}
