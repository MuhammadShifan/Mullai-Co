import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Minus, Plus } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import './ProductCard.css';

export default function ProductCard({ product }) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const { addToCart, updateQuantity, getItemQuantity } = useCart();

  const variant = product.variants[selectedIdx] || product.variants[0];
  const qtyInCart = getItemQuantity(product.id, variant.weight);
  const savings = variant.mrp - variant.wholesalePrice;
  const discountPct = Math.round((savings / variant.mrp) * 100);

  return (
    <div className="mullai-card product-card h-100 d-flex flex-column overflow-hidden">
      <Link
        to={`/product/${product.id}`}
        className="position-relative d-block product-card-img-wrap overflow-hidden text-decoration-none border-bottom"
      >
        <img
          src={product.image}
          alt={product.nameEn}
          loading="lazy"
          className="w-100 h-100 object-fit-contain product-card-img"
        />

        <div className="product-card-badges d-flex align-items-start justify-content-between gap-2">
          <span className="badge bg-gold text-uppercase product-save-badge">
            Save {discountPct}%
          </span>
          {product.badge && (
            <span className="badge bg-maroon product-tag-badge">{product.badge}</span>
          )}
        </div>

        {product.inStock ? (
          <span className="badge rounded-pill bg-white text-leaf-green border product-stock-pill d-inline-flex align-items-center gap-1">
            <Check size={12} /> In Stock
          </span>
        ) : (
          <span className="badge rounded-pill bg-white text-danger border product-stock-pill">
            Out of Stock
          </span>
        )}
      </Link>

      <div className="p-3 d-flex flex-column justify-content-between flex-grow-1 gap-2">
        <div>
          <p className="mb-0 text-muted text-uppercase fw-semibold product-brand">
            {product.brand}
          </p>
          <Link to={`/product/${product.id}`} className="text-decoration-none">
            <h3 className="h6 fw-bold text-dark mb-1 product-title">{product.nameEn}</h3>
            <p className="mb-0 font-tamil text-muted product-title-ta">{product.nameTa}</p>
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
                  {v.weight} — ₹{v.wholesalePrice} (MRP ₹{v.mrp})
                </option>
              ))}
            </select>
          ) : (
            <div className="px-2 py-1 rounded-3 bg-light border small fw-bold text-dark">
              {variant.weight}
            </div>
          )}
        </div>

        <div className="d-flex align-items-end justify-content-between gap-2 pt-1">
          <div>
            <span className="badge bg-maroon-light text-maroon product-wholesale-pill mb-1">
              Wholesale Price
            </span>
            <div className="d-flex align-items-baseline gap-2">
              <span className="fs-5 fw-bold text-dark">₹{variant.wholesalePrice}</span>
              <span className="small text-muted text-decoration-line-through">
                ₹{variant.mrp}
              </span>
            </div>
          </div>

          {!product.inStock ? (
            <button
              type="button"
              disabled
              className="btn btn-light border btn-sm rounded-3 px-3 py-2 flex-shrink-0 text-muted"
            >
              Out of Stock
            </button>
          ) : qtyInCart === 0 ? (
            <button
              type="button"
              onClick={() => addToCart(product.id, variant.weight, 1)}
              className="btn btn-maroon btn-sm rounded-3 px-3 py-2 flex-shrink-0"
            >
              + Add
            </button>
          ) : (
            <div className="btn-group btn-group-sm flex-shrink-0" role="group">
              <button
                type="button"
                onClick={() => updateQuantity(product.id, variant.weight, -1)}
                className="btn btn-leaf-green"
                aria-label="Decrease quantity"
              >
                <Minus size={14} />
              </button>
              <span className="btn btn-leaf-green disabled fw-bold">{qtyInCart}</span>
              <button
                type="button"
                onClick={() => updateQuantity(product.id, variant.weight, 1)}
                className="btn btn-leaf-green"
                aria-label="Increase quantity"
              >
                <Plus size={14} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
