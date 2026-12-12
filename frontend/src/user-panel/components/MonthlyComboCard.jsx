import React, { useState } from 'react';
import { Boxes, Check, ListChecks, Package, ShoppingCart, X } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { resolveImageUrl } from '../../utils/api';
import { stripEmojis } from '../../utils/text';
import './MonthlyComboCard.css';

export default function MonthlyComboCard({ combo }) {
  const { addComboToCart, getItemQuantity, updateQuantity } = useCart();
  const [itemsModalOpen, setItemsModalOpen] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const items = combo.items || [];
  const weightLabel = combo.variants?.[0]?.weight || `${items.length || 1} Items Pack`;
  const totalSellingPrice =
    Number(combo.totalSellingPrice ?? combo.totalActualPrice) ||
    items.reduce(
      (sum, it) =>
        sum + Math.max(1, Number(it.qty) || 1) * Math.max(0, Number(it.unitPrice ?? it.unitMrp) || 0),
      0
    );
  const totalMrp = Number(combo.totalMrp) || totalSellingPrice || 0;
  const comboPrice = Number(combo.comboPrice) || 0;
  const qtyInCart = getItemQuantity(combo.id, weightLabel);

  const handleAddCombo = () => {
    addComboToCart(combo);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1200);
  };

  return (
    <>
      <div className="monthly-combo-card h-100 d-flex flex-column overflow-hidden">
        <div className="monthly-combo-media">
          {combo.badge && (
            <span className="badge rounded-pill bg-gold text-maroon monthly-combo-badge shadow-sm">
              {combo.badge}
            </span>
          )}
          {combo.image ? (
            <img src={combo.image} alt={combo.nameEn} loading="lazy" decoding="async" />
          ) : (
            <div className="text-center text-maroon p-3">
              <Boxes size={40} className="mb-1" />
              <div className="small fw-bold">Monthly Maligai Pack</div>
            </div>
          )}
          <span className="monthly-combo-count">{items.length} Essential Items</span>
        </div>

        <div className="p-2 p-sm-3 d-flex flex-column flex-grow-1 justify-content-between gap-2">
          <div>
            <h3 className="small fw-bold text-dark mb-1 lh-sm">{combo.nameEn}</h3>
            {combo.nameTa && (
              <div className="font-tamil text-maroon fw-semibold mb-1" style={{ fontSize: '0.74rem' }}>
                {combo.nameTa}
              </div>
            )}
            {combo.idealFor && (
              <p className="text-muted mb-1" style={{ fontSize: '0.73rem' }}>
                {combo.idealFor}
              </p>
            )}

            {items.length > 0 && (
              <div className="text-muted" style={{ fontSize: '0.72rem', lineHeight: 1.35 }}>
                Includes:{' '}
                <span className="text-dark fw-semibold">
                  {items
                    .slice(0, 2)
                    .map((i) => `${i.name} (${i.quantityLabel})`)
                    .join(', ')}
                  {items.length > 2 ? ` +${items.length - 2} more` : ''}
                </span>
              </div>
            )}
          </div>

          <div>
            <div className="d-flex align-items-baseline flex-wrap gap-2 mb-2">
              <span className="h6 fw-bold text-maroon mb-0">₹{comboPrice}</span>
              {totalMrp > comboPrice && (
                <span className="text-muted text-decoration-line-through" style={{ fontSize: '0.75rem' }}>
                  ₹{totalMrp}
                </span>
              )}
            </div>

            <div className="d-flex flex-column gap-1">
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={() => setItemsModalOpen(true)}
                  className="btn btn-outline-secondary btn-sm rounded-3 w-100 py-1 d-flex align-items-center justify-content-center gap-1 fw-semibold"
                  style={{ fontSize: '0.75rem' }}
                >
                  <ListChecks size={14} />
                  View All {items.length} Items
                </button>
              )}

              {qtyInCart > 0 ? (
                <div className="d-flex align-items-center justify-content-between bg-maroon text-white rounded-3 px-2 py-1">
                  <button
                    type="button"
                    className="btn btn-sm text-white fw-bold px-2 py-0"
                    onClick={() => updateQuantity(combo.id, weightLabel, -1)}
                  >
                    −
                  </button>
                  <span className="small fw-bold">{qtyInCart} in Cart</span>
                  <button
                    type="button"
                    className="btn btn-sm text-white fw-bold px-2 py-0"
                    onClick={() => updateQuantity(combo.id, weightLabel, 1)}
                  >
                    +
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleAddCombo}
                  className="btn btn-maroon btn-sm rounded-3 py-1 w-100 d-flex align-items-center justify-content-center gap-1 fw-bold"
                  style={{ fontSize: '0.78rem' }}
                >
                  {justAdded ? <Check size={14} /> : <ShoppingCart size={14} />}
                  {justAdded ? 'Added to Cart!' : 'Add Full Combo'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {itemsModalOpen && (
        <div
          className="monthly-combo-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setItemsModalOpen(false)}
        >
          <div className="monthly-combo-modal" onClick={(e) => e.stopPropagation()}>
            <div className="bg-maroon text-white p-3 d-flex align-items-center justify-content-between">
              <div>
                <h4 className="h6 fw-bold mb-0">{combo.nameEn}</h4>
                <div className="small text-gold">
                  {items.length} Items • Combo Price ₹{comboPrice}
                </div>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-outline-light rounded-2"
                onClick={() => setItemsModalOpen(false)}
                aria-label="Close items list"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-3 overflow-y-auto flex-grow-1">
              <div className="list-group list-group-flush">
                {items.map((item, idx) => {
                  const qty = Math.max(1, Number(item.qty) || 1);
                  const unitSelling = Number(item.unitPrice ?? item.unitMrp) || 0;
                  const unitMrp = Number(item.unitMrp) || 0;
                  const linePrice = Math.round(unitSelling * qty * 100) / 100;
                  const lineMrp = Math.round(unitMrp * qty * 100) / 100;
                  const itemImg = resolveImageUrl(item.image);

                  return (
                    <div
                      key={`${item.name}-${idx}`}
                      className="list-group-item px-0 d-flex align-items-center justify-content-between gap-2"
                    >
                      <div className="d-flex align-items-center gap-2 min-w-0">
                        {itemImg ? (
                          <img
                            src={itemImg}
                            alt={item.name}
                            className="monthly-combo-item-thumb"
                            loading="lazy"
                            decoding="async"
                          />
                        ) : (
                          <div className="monthly-combo-item-thumb d-flex align-items-center justify-content-center text-muted">
                            <Package size={16} />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="small fw-bold text-dark">
                            {idx + 1}. {item.name}
                          </div>
                          {stripEmojis(item.tamilName) && (
                            <div className="small font-tamil text-muted">
                              {stripEmojis(item.tamilName)}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="text-end flex-shrink-0">
                        <span className="badge bg-maroon-light text-maroon">
                          {qty > 1 ? `${qty} × ` : ''}
                          {item.quantityLabel}
                        </span>
                        {linePrice > 0 && (
                          <div className="mt-1 d-flex align-items-baseline justify-content-end gap-1">
                            <span className="small fw-bold text-maroon">₹{linePrice}</span>
                            {lineMrp > linePrice && (
                              <span
                                className="text-muted text-decoration-line-through"
                                style={{ fontSize: '0.72rem' }}
                              >
                                ₹{lineMrp}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="p-3 border-top bg-light d-flex align-items-center justify-content-between gap-2">
              <div>
                <div className="d-flex align-items-baseline gap-2">
                  <span className="h6 fw-bold text-maroon mb-0">₹{comboPrice}</span>
                  {totalMrp > comboPrice && (
                    <span className="small text-muted text-decoration-line-through">
                      ₹{totalMrp}
                    </span>
                  )}
                </div>
                {totalSellingPrice > 0 && totalSellingPrice !== totalMrp && (
                  <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                    Store Wholesale Total: ₹{totalSellingPrice}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  handleAddCombo();
                  setItemsModalOpen(false);
                }}
                className="btn btn-maroon btn-sm rounded-3 px-3 py-2 fw-bold"
              >
                Add Full Combo to Cart
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

