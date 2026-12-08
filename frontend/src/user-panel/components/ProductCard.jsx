import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Minus, Plus } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { stripEmojis } from '../../utils/text';
import './ProductCard.css';

export default function ProductCard({ product }) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const { addToCart, updateQuantity, getItemQuantity } = useCart();

  const variant = product.variants[selectedIdx] || product.variants[0];
  const qtyInCart = getItemQuantity(product.id, variant.weight);
  const savings = variant.mrp - variant.wholesalePrice;
  const discountPct = variant.mrp > 0 ? Math.round((savings / variant.mrp) * 100) : 0;

  return (
    <div className="mullai-card product-card h-100 d-flex flex-column overflow-hidden">
      <Link
        to={`/product/${product.slug || product.id}`}
        className="position-relative d-block product-card-img-wrap overflow-hidden text-decoration-none border-bottom"
      >
        <img
          src={product.image}
          alt={product.nameEn}
          loading="lazy"
          decoding="async"
          className="w-100 h-100 object-fit-contain product-card-img"
        />

        {discountPct > 0 && (
          <span className="badge bg-gold text-uppercase product-save-badge">
            Save {discountPct}%
          </span>
        )}

        {product.inStock ? (
          <span className="badge rounded-pill bg-white text-leaf-green border product-stock-pill d-inline-flex align-items-center gap-1">
            <Check size={10} /> In Stock
          </span>
        ) : (
          <span className="badge rounded-pill bg-white text-danger border product-stock-pill">
            Out of Stock
          </span>
        )}
      </Link>

      <div className="p-2 p-sm-3 d-flex flex-column justify-content-between flex-grow-1 gap-2">
        <div className="min-w-0">
          <p className="mb-0 text-muted text-uppercase fw-semibold text-truncate product-brand">
            {product.brand}
          </p>
          <Link to={`/product/${product.slug || product.id}`} className="text-decoration-none">
            <h3 className="fw-bold text-dark mb-0 product-title">{product.nameEn}</h3>
            {stripEmojis(product.nameTa) && (
              <p className="mb-0 font-tamil text-muted product-title-ta">
                {stripEmojis(product.nameTa)}
              </p>
            )}
          </Link>
        </div>

        <div>
          {product.variants.length > 1 ? (
            <select
              value={selectedIdx}
              onChange={(e) => setSelectedIdx(Number(e.target.value))}
              aria-label={`Select weight for ${product.nameEn}`}
              className="form-select form-select-sm fw-bold product-weight-select"
            >
              {product.variants.map((v, idx) => (
                <option key={v.weight} value={idx}>
                  {v.weight} - ₹{v.wholesalePrice}
                </option>
              ))}
            </select>
          ) : (
            <div className="px-2 py-1 rounded-2 bg-light border fw-bold text-dark product-single-weight text-truncate">
              {variant.weight}
            </div>
          )}
        </div>

        <div className="d-flex align-items-center justify-content-between gap-1 pt-1 mt-auto">
          <div className="lh-sm min-w-0">
            <div className="fw-bold text-dark product-price-main">₹{variant.wholesalePrice}</div>
            {variant.mrp > variant.wholesalePrice && (
              <div className="text-muted text-decoration-line-through product-price-mrp">
                ₹{variant.mrp}
              </div>
            )}
          </div>

          {!product.inStock ? (
            <button
              type="button"
              disabled
              className="btn btn-light border btn-sm rounded-3 flex-shrink-0 text-muted product-add-btn"
            >
              Out
            </button>
          ) : qtyInCart === 0 ? (
            <button
              type="button"
              onClick={() => addToCart(product.id, variant.weight, 1)}
              className="btn btn-maroon btn-sm rounded-3 flex-shrink-0 product-add-btn"
            >
              + Add
            </button>
          ) : (
            <div className="btn-group btn-group-sm flex-shrink-0 product-qty-stepper" role="group">
              <button
                type="button"
                onClick={() => updateQuantity(product.id, variant.weight, -1)}
                className="btn btn-leaf-green px-2"
                aria-label="Decrease quantity"
              >
                <Minus size={12} />
              </button>
              <span className="btn btn-leaf-green disabled fw-bold px-2">{qtyInCart}</span>
              <button
                type="button"
                onClick={() => updateQuantity(product.id, variant.weight, 1)}
                className="btn btn-leaf-green px-2"
                aria-label="Increase quantity"
              >
                <Plus size={12} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
