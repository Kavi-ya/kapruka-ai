'use client';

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

interface ProductCardProps {
  product: Product;
  onAddToCart: (product: Product) => void;
  onViewDetails: (productId: string) => void;
}

export function ProductCard({ product, onAddToCart, onViewDetails }: ProductCardProps) {
  const formattedPrice = new Intl.NumberFormat('en-LK', {
    style: 'currency', currency: product.currency || 'LKR',
    minimumFractionDigits: 0,
  }).format(product.price);

  return (
    <div className="product-card rich-card" style={{ width: 200, cursor: 'pointer' }}>
      <div
        style={{ height: 160, overflow: 'hidden', background: 'var(--surface2)', position: 'relative' }}
        onClick={() => onViewDetails(product.id)}
      >
        {product.image ? (
          <img
            src={product.image}
            alt={product.name}
            style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.3s ease' }}
            onMouseEnter={e => (e.currentTarget.style.transform = 'scale(1.05)')}
            onMouseLeave={e => (e.currentTarget.style.transform = 'scale(1)')}
            onError={e => { e.currentTarget.style.display = 'none'; }}
          />
        ) : (
          <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40 }}>
            🎁
          </div>
        )}
        {product.category && (
          <div style={{
            position: 'absolute', top: 8, left: 8,
            background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)',
            borderRadius: 6, padding: '2px 8px', fontSize: 11,
            color: 'var(--gold)', fontWeight: 500,
          }}>
            {product.category}
          </div>
        )}
        {product.in_stock === false && (
          <div style={{
            position: 'absolute', inset: 0,
            background: 'rgba(0,0,0,0.6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: 'var(--text2)', fontSize: 12, fontWeight: 600,
          }}>
            Out of Stock
          </div>
        )}
      </div>
      <div style={{ padding: '12px 14px 14px' }}>
        <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text)', lineHeight: 1.3, marginBottom: 6, minHeight: 32 }}>
          {product.name.length > 45 ? product.name.slice(0, 45) + '…' : product.name}
        </div>
        <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--gold)', marginBottom: 10 }}>
          {formattedPrice}
        </div>
        <button
          className="btn-gold"
          style={{ width: '100%', padding: '7px 0', fontSize: 13 }}
          onClick={() => onAddToCart(product)}
          disabled={product.in_stock === false}
        >
          Add to Cart 🛒
        </button>
      </div>
    </div>
  );
}

interface ProductCarouselProps {
  products: Product[];
  onAddToCart: (product: Product) => void;
  onViewDetails: (productId: string) => void;
}

export function ProductCarousel({ products, onAddToCart, onViewDetails }: ProductCarouselProps) {
  return (
    <div className="carousel-track" style={{ paddingBottom: 8 }}>
      {products.map((product, i) => (
        <div key={product.id} className="carousel-item animate-fadeUp" style={{ animationDelay: `${i * 60}ms` }}>
          <ProductCard product={product} onAddToCart={onAddToCart} onViewDetails={onViewDetails} />
        </div>
      ))}
    </div>
  );
}
