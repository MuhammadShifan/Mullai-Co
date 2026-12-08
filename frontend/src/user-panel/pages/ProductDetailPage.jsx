import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Truck,
  Zap,
} from 'lucide-react';
import { STORE_INFO } from '../../data/storeConfig';
import { useCart } from '../../context/CartContext';
import { useStore } from '../../context/StoreContext';
import ProductCard from '../components/ProductCard';
import './ProductDetailPage.css';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { products } = useStore();
  const product = products.find((p) => p.slug === id || p.id === id);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const { cartItems, addToCart, updateQuantity, setIsCartOpen } = useCart();

  useEffect(() => {
    setActiveImgIdx(0);
    setSelectedIdx(0);
    setQty(1);
  }, [id]);

  if (!product) {
    const galleryImages =
    product.images && product.images.length > 0
      ? product.images
      : product.image
      ? [product.image]
      : [];
  const mainImage = galleryImages[activeImgIdx] || galleryImages[0] || '';

  return (
      <div className="container py-5 text-center">
        <h1 className="h4 fw-bold text-maroon">Product Not Found</h1>
        <p className="small text-muted mt-2">
          The requested grocery item could not be found in our Thanjavur catalog.
        </p>
        <Link to="/products" className="btn btn-maroon rounded-3 px-4 py-2 mt-3">
          Back to Products
        </Link>
      </div>
    );
  }

  const variant = product.variants[selectedIdx] || product.variants[0];
  const savings = variant.mrp - variant.wholesalePrice;
  const discountPct = Math.round((savings / variant.mrp) * 100);

  const relatedProducts = products.filter(
    (p) => p.category === product.category && p.id !== product.id
  ).slice(0, 4);

  const handleAdd = () => {
    addToCart(product.id, variant.weight, qty);
    setIsCartOpen(true);
  };

  const handleBuyNow = () => {
    if (!product.inStock) return;
    const existing = cartItems.find(
      (i) => i.productId === product.id && i.weight === variant.weight
    );
    if (existing) {
      const delta = qty - existing.quantity;
      if (delta !== 0) {
        updateQuantity(product.id, variant.weight, delta);
      }
    } else {
      addToCart(product.id, variant.weight, qty);
    }
    setIsCartOpen(false);
    navigate('/checkout');
  };

  const galleryImages =
    product.images && product.images.length > 0
      ? product.images
      : product.image
      ? [product.image]
      : [];
  const mainImage = galleryImages[activeImgIdx] || galleryImages[0] || '';

  return (
    <div className="container-xl py-4 d-flex flex-column gap-5">
      <div>
        <Link
          to="/products"
          className="d-inline-flex align-items-center gap-1 small fw-bold text-muted text-decoration-none mb-3 product-back-link"
        >
          <ArrowLeft size={15} />
          Back to All Groceries
        </Link>

        <div className="mullai-card p-3 p-md-5">
          <div className="row g-4 align-items-start">
            <div className="col-12 col-md-5">
              <div className="position-relative rounded-4 overflow-hidden border bg-white p-3 p-md-4 product-detail-img-wrap">
                {mainImage && (
                  <img
                    src={mainImage}
                    alt={product.nameEn}
                    className="w-100 h-100 object-fit-contain"
                  />
                )}
                <span className="badge rounded-pill bg-gold product-detail-save-badge">
                  Save {discountPct}% (₹{savings} off)
                </span>
              </div>

              {galleryImages.length > 1 && (
                <div className="d-flex align-items-center gap-2 mt-3">
                  {galleryImages.map((imgUrl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveImgIdx(idx)}
                      className={`btn p-1 bg-white rounded-3 overflow-hidden product-detail-thumb-btn ${
                        activeImgIdx === idx ? 'is-active' : ''
                      }`}
                      aria-label={`View product image ${idx + 1}`}
                    >
                      <img
                        src={imgUrl}
                        alt={`${product.nameEn} view ${idx + 1}`}
                        loading="lazy"
                        decoding="async"
                        className="w-100 h-100 object-fit-contain"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="col-12 col-md-7 d-flex flex-column gap-3">
              <div className="d-flex flex-wrap align-items-center gap-2">
                <span className="badge bg-maroon-light text-maroon text-uppercase">
                  {product.brand}
                </span>
                {product.inStock ? (
                  <span className="badge bg-leaf-green-light text-leaf-green d-inline-flex align-items-center gap-1">
                    <Check size={13} /> In Stock at Thanjavur Store
                  </span>
                ) : (
                  <span className="badge bg-danger-subtle text-danger">
                    Currently Out of Stock
                  </span>
                )}
              </div>

              <div>
                <h1 className="h3 fw-bold text-dark mb-1">{product.nameEn}</h1>
                <p className="fs-6 font-tamil fw-semibold text-muted mb-0">{product.nameTa}</p>
              </div>

              <div className="py-3 border-top border-bottom d-flex flex-wrap align-items-baseline gap-3">
                <div>
                  <span className="d-block fw-bold text-uppercase text-maroon product-detail-price-label">
                    Mullai Wholesale Price
                  </span>
                  <span className="fs-2 fw-bold text-dark">₹{variant.wholesalePrice}</span>
                </div>
                <span className="text-muted text-decoration-line-through">
                  MRP ₹{variant.mrp}
                </span>
                <span className="badge bg-leaf-green-light text-leaf-green">
                  You save ₹{savings}
                </span>
              </div>

              <div>
                <p className="small fw-bold text-dark mb-2">
                  Select Pack Weight: <span className="text-maroon">{variant.weight}</span>
                </p>
                <div className="d-flex flex-wrap gap-2">
                  {product.variants.map((v, idx) => (
                    <button
                      key={v.weight}
                      type="button"
                      onClick={() => setSelectedIdx(idx)}
                      className={`btn btn-sm rounded-3 px-3 py-2 fw-bold ${
                        idx === selectedIdx ? 'btn-maroon' : 'btn-light border text-dark'
                      }`}
                    >
                      {v.weight} — ₹{v.wholesalePrice}
                    </button>
                  ))}
                </div>
              </div>

              <p className="small text-muted mb-0 product-detail-desc">{product.description}</p>

              <div className="row g-2 small">
                <div className="col-12 col-sm-6">
                  <div className="p-2 rounded-3 bg-light border d-flex align-items-center gap-2">
                    <MapPin size={16} className="text-maroon flex-shrink-0" />
                    <span>
                      Origin: <strong>{product.origin}</strong>
                    </span>
                  </div>
                </div>
                <div className="col-12 col-sm-6">
                  <div className="p-2 rounded-3 bg-light border d-flex align-items-center gap-2">
                    <Truck size={16} className="text-leaf-green flex-shrink-0" />
                    <span>
                      <strong>
                        {product.deliveryInfo || `Free Delivery above ₹${STORE_INFO.freeDeliveryThreshold}`}
                      </strong>
                    </span>
                  </div>
                </div>
              </div>

              <div className="d-flex flex-wrap align-items-center gap-2 gap-sm-3 pt-2">
                <div className="btn-group product-qty-group" role="group">
                  <button
                    type="button"
                    disabled={!product.inStock}
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="btn btn-light border px-3"
                    aria-label="Decrease quantity"
                  >
                    <Minus size={15} />
                  </button>
                  <span className="btn btn-light border disabled fw-bold text-dark px-3">
                    {qty}
                  </span>
                  <button
                    type="button"
                    disabled={!product.inStock}
                    onClick={() => setQty((q) => q + 1)}
                    className="btn btn-light border px-3"
                    aria-label="Increase quantity"
                  >
                    <Plus size={15} />
                  </button>
                </div>

                <div className="d-flex flex-wrap flex-grow-1 gap-2">
                  <button
                    type="button"
                    disabled={!product.inStock}
                    onClick={handleAdd}
                    className="btn btn-outline-maroon flex-grow-1 rounded-3 py-2 px-3 fw-bold d-inline-flex align-items-center justify-content-center gap-2 product-action-btn"
                  >
                    <ShoppingCart size={17} />
                    {product.inStock
                      ? `Add to Cart • ₹${variant.wholesalePrice * qty}`
                      : 'Out of Stock'}
                  </button>

                  {product.inStock && (
                    <button
                      type="button"
                      onClick={handleBuyNow}
                      className="btn btn-buy-now flex-grow-1 rounded-3 py-2 px-3 fw-bold d-inline-flex align-items-center justify-content-center gap-2 product-action-btn"
                    >
                      <Zap size={17} />
                      {`Buy Now • ₹${variant.wholesalePrice * qty}`}
                    </button>
                  )}
                </div>
              </div>

              <p className="text-muted mb-0 d-flex align-items-center gap-1 product-detail-guarantee">
                <ShieldCheck size={15} className="text-leaf-green" />
                {product.qualityNote ||
                  '100% Genuine Quality • Packed fresh at Kollupettai Street, Thanjavur'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {relatedProducts.length > 0 && (
        <section>
          <h2 className="h5 fw-bold text-maroon mb-3">Related Items</h2>
          <div className="row row-cols-2 row-cols-md-3 row-cols-lg-4 g-2 g-md-3">
            {relatedProducts.map((p) => (
              <div key={p.id} className="col">
                <ProductCard product={p} />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
