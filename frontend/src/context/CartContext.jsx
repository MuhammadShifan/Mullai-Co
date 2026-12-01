import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { COUPON_CODES, STORE_INFO } from '../data/storeConfig';
import { useStore } from './StoreContext';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { products } = useStore();
  const [cartItems, setCartItems] = useState(() => {
    try {
      const saved = localStorage.getItem('mullai_cart');
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem('mullai_cart', JSON.stringify(cartItems));
    } catch {
      // ignore storage errors
    }
  }, [cartItems]);

  const enrichedItems = useMemo(() => {
    return cartItems
      .map((item) => {
        const product = products.find((p) => p.id === item.productId);
        if (!product) return null;
        const variant =
          product.variants.find((v) => v.weight === item.weight) || product.variants[0];
        const lineTotal = Math.round(variant.wholesalePrice * item.quantity * 100) / 100;
        const lineMrpTotal = Math.round(variant.mrp * item.quantity * 100) / 100;
        const lineSavings = Math.round((lineMrpTotal - lineTotal) * 100) / 100;
        return {
          ...item,
          product,
          variant,
          lineTotal,
          lineMrpTotal,
          lineSavings,
        };
      })
      .filter(Boolean);
  }, [cartItems, products]);

  const itemCount = useMemo(
    () => enrichedItems.reduce((sum, item) => sum + item.quantity, 0),
    [enrichedItems]
  );

  const subtotal = useMemo(
    () =>
      Math.round(enrichedItems.reduce((sum, item) => sum + item.lineTotal, 0) * 100) / 100,
    [enrichedItems]
  );

  const totalMrp = useMemo(
    () =>
      Math.round(enrichedItems.reduce((sum, item) => sum + item.lineMrpTotal, 0) * 100) / 100,
    [enrichedItems]
  );

  const wholesaleSavings = Math.round((totalMrp - subtotal) * 100) / 100;

  const couponDiscount = useMemo(() => {
    if (!appliedCoupon) return 0;
    if (subtotal < appliedCoupon.minOrder) return 0;
    if (appliedCoupon.discountType === 'flat') {
      return appliedCoupon.value;
    }
    const raw = Math.round((subtotal * appliedCoupon.value) / 100);
    return appliedCoupon.maxDiscount ? Math.min(raw, appliedCoupon.maxDiscount) : raw;
  }, [appliedCoupon, subtotal]);

  const amountForFreeDelivery = Math.max(0, STORE_INFO.freeDeliveryThreshold - subtotal);
  const freeDeliveryProgress = Math.min(
    100,
    Math.round((subtotal / STORE_INFO.freeDeliveryThreshold) * 100)
  );

  const addToCart = (productId, weight, quantity = 1) => {
    setCartItems((prev) => {
      const idx = prev.findIndex((i) => i.productId === productId && i.weight === weight);
      if (idx > -1) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + quantity };
        return next;
      }
      return [...prev, { productId, weight, quantity }];
    });
  };

  const updateQuantity = (productId, weight, delta) => {
    setCartItems((prev) =>
      prev
        .map((i) => {
          if (i.productId === productId && i.weight === weight) {
            return { ...i, quantity: i.quantity + delta };
          }
          return i;
        })
        .filter((i) => i.quantity > 0)
    );
  };

  const removeFromCart = (productId, weight) => {
    setCartItems((prev) =>
      prev.filter((i) => !(i.productId === productId && i.weight === weight))
    );
  };

  const clearCart = () => {
    setCartItems([]);
    setAppliedCoupon(null);
    setCouponError('');
  };

  const reorderItems = (items) => {
    setCartItems((prev) => {
      const next = [...prev];
      items.forEach(({ productId, weight, quantity }) => {
        const idx = next.findIndex((i) => i.productId === productId && i.weight === weight);
        if (idx > -1) {
          next[idx] = { ...next[idx], quantity: next[idx].quantity + quantity };
        } else {
          next.push({ productId, weight, quantity });
        }
      });
      return next;
    });
    setIsCartOpen(true);
  };

  const applyCoupon = (code) => {
    const normalized = code.trim().toUpperCase();
    if (!normalized) {
      setCouponError('Please enter a coupon code');
      return false;
    }
    const found = COUPON_CODES.find((c) => c.code === normalized);
    if (!found) {
      setCouponError('Invalid coupon. Try MULLAI50 or THANJAVUR10');
      return false;
    }
    if (subtotal < found.minOrder) {
      setCouponError(`Minimum order ₹${found.minOrder} required for ${found.code}`);
      return false;
    }
    setAppliedCoupon(found);
    setCouponError('');
    return true;
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponError('');
  };

  const getItemQuantity = (productId, weight) => {
    const found = cartItems.find((i) => i.productId === productId && i.weight === weight);
    return found ? found.quantity : 0;
  };

  return (
    <CartContext.Provider
      value={{
        cartItems: enrichedItems,
        itemCount,
        subtotal,
        totalMrp,
        wholesaleSavings,
        couponDiscount,
        appliedCoupon,
        couponError,
        amountForFreeDelivery,
        freeDeliveryProgress,
        isCartOpen,
        setIsCartOpen,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        reorderItems,
        applyCoupon,
        removeCoupon,
        getItemQuantity,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
};

