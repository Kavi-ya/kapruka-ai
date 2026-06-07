'use client';
import { ProductCarousel } from './ProductCard';

interface Product {
  id: string;
  name: string;
  price: number;
  currency?: string;
  image?: string;
  url?: string;
  category?: string;
  in_stock?: boolean;
}

interface OrderConfirm {
  payment_url: string;
  order_id: string;
  total: number;
  items?: Product[];
}

interface DeliveryCheck {
  available: boolean;
  date: string;
  city: string;
  fee: number;
  message: string;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  products?: Product[];
  orderConfirm?: OrderConfirm;
  deliveryCheck?: DeliveryCheck;
  toolCalls?: string[];
  timestamp: Date;
}

interface MessageBubbleProps {
  message: Message;
  onAddToCart: (product: Product) => void;
  onViewDetails: (productId: string) => void;
}

function parseMarkdown(text: string): string {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`(.*?)`/g, '<code style="background:rgba(212,168,83,0.15);color:var(--gold);padding:1px 5px;border-radius:4px;font-size:0.9em">$1</code>')
    .replace(/\n/g, '<br>');
}

export function MessageBubble({ message, onAddToCart, onViewDetails }: MessageBubbleProps) {
  const isUser = message.role === 'user';

  // Extract clean text (remove code blocks)
  const cleanText = message.content
    .replace(/```products[\s\S]*?```/g, '')
    .replace(/```product-detail[\s\S]*?```/g, '')
    .replace(/```order-confirm[\s\S]*?```/g, '')
    .replace(/```delivery-check[\s\S]*?```/g, '')
    .trim();

  return (
    <div
      className="msg-bubble"
      style={{
        display: 'flex',
        justifyContent: isUser ? 'flex-end' : 'flex-start',
        marginBottom: 4,
        alignItems: 'flex-end',
        gap: 10,
      }}
    >
      {/* Avatar */}
      {!isUser && (
        <div style={{
          width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
          background: 'linear-gradient(135deg, var(--gold) 0%, var(--gold2) 100%)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 16, fontWeight: 700, color: 'var(--bg)',
          marginBottom: 4,
        }}>
          K
        </div>
      )}

      <div style={{ maxWidth: '75%', display: 'flex', flexDirection: 'column', gap: 8 }}>
        {/* Text bubble */}
        {cleanText && (
          <div style={{
            background: isUser
              ? 'linear-gradient(135deg, var(--gold) 0%, var(--gold2) 100%)'
              : 'var(--surface)',
            color: isUser ? 'var(--bg)' : 'var(--text)',
            borderRadius: isUser ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
            padding: '12px 16px',
            fontSize: 14.5,
            lineHeight: 1.6,
            border: isUser ? 'none' : '1px solid var(--border)',
            boxShadow: isUser ? '0 4px 16px rgba(212,168,83,0.3)' : 'none',
            fontWeight: isUser ? 500 : 400,
          }}
            dangerouslySetInnerHTML={{ __html: parseMarkdown(cleanText) }}
          />
        )}

        {/* Product carousel */}
        {message.products && message.products.length > 0 && (
          <div style={{ maxWidth: 700 }}>
            <ProductCarousel
              products={message.products}
              onAddToCart={onAddToCart}
              onViewDetails={onViewDetails}
            />
          </div>
        )}

        {/* Delivery check result */}
        {message.deliveryCheck && (
          <div style={{
            background: message.deliveryCheck.available ? 'rgba(76,175,125,0.1)' : 'rgba(232,69,69,0.1)',
            border: `1px solid ${message.deliveryCheck.available ? 'var(--green)' : 'var(--red)'}`,
            borderRadius: 12, padding: '14px 16px',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <span style={{ fontSize: 20 }}>{message.deliveryCheck.available ? '✅' : '❌'}</span>
              <span style={{ fontWeight: 600, color: message.deliveryCheck.available ? 'var(--green)' : 'var(--red)', fontSize: 15 }}>
                {message.deliveryCheck.available ? 'Delivery Available!' : 'Not Available'}
              </span>
            </div>
            <div style={{ fontSize: 13, color: 'var(--text2)', lineHeight: 1.6 }}>
              <div>📍 <strong style={{ color: 'var(--text)' }}>{message.deliveryCheck.city}</strong></div>
              <div>📅 <strong style={{ color: 'var(--text)' }}>{message.deliveryCheck.date}</strong></div>
              {message.deliveryCheck.fee > 0 && (
                <div>🚚 Delivery fee: <strong style={{ color: 'var(--gold)' }}>LKR {message.deliveryCheck.fee}</strong></div>
              )}
              {message.deliveryCheck.message && (
                <div style={{ marginTop: 6, color: 'var(--text3)', fontStyle: 'italic' }}>{message.deliveryCheck.message}</div>
              )}
            </div>
          </div>
        )}

        {/* Order confirmation */}
        {message.orderConfirm && (
          <div style={{
            background: 'linear-gradient(135deg, rgba(212,168,83,0.15) 0%, rgba(212,168,83,0.05) 100%)',
            border: '1px solid var(--gold)',
            borderRadius: 16, padding: '20px',
            textAlign: 'center',
          }}>
            <div style={{ fontSize: 32, marginBottom: 8 }}>🎉</div>
            <div style={{ fontFamily: 'Playfair Display, serif', fontSize: 18, fontWeight: 700, color: 'var(--gold)', marginBottom: 4 }}>
              Order Created!
            </div>
            <div style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 4 }}>
              Order #{message.orderConfirm.order_id}
            </div>
            <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--text)', marginBottom: 16 }}>
              LKR {message.orderConfirm.total?.toLocaleString()}
            </div>
            <a
              href={message.orderConfirm.payment_url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-gold"
              style={{ display: 'inline-block', padding: '12px 32px', fontSize: 15, textDecoration: 'none', borderRadius: 12 }}
            >
              Pay Now →
            </a>
            <div style={{ fontSize: 12, color: 'var(--text3)', marginTop: 10 }}>
              ⚡ Price locked for 60 minutes
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function TypingIndicator() {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, marginBottom: 4 }}>
      <div style={{
        width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
        background: 'linear-gradient(135deg, var(--gold) 0%, var(--gold2) 100%)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 16, fontWeight: 700, color: 'var(--bg)',
      }}>
        K
      </div>
      <div style={{
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderRadius: '18px 18px 18px 4px',
        padding: '14px 18px',
        display: 'flex', gap: 5, alignItems: 'center',
      }}>
        {[0,1,2].map(i => (
          <div key={i} className="typing-dot" style={{
            width: 8, height: 8, borderRadius: '50%',
            background: 'var(--gold)',
            animationDelay: `${i * 0.2}s`,
          }} />
        ))}
      </div>
    </div>
  );
}
