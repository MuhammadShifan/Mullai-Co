import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, GripVertical, MessageCircle, RotateCcw, Send, X } from 'lucide-react';
import { apiRequest, resolveImageUrl } from '../../utils/api';
import { useCart } from '../../context/CartContext';
import './MullaiAssistant.css';

const SESSION_ID_KEY = 'mullai_chat_session_id';
const TIMESTAMPS_KEY = 'mullai_msg_timestamps';
const COOLDOWN_UNTIL_KEY = 'mullai_cooldown_until';
const POS_STORAGE_KEY = 'mullai_ai_pos';
const EDGE_MARGIN = 12;
const DRAG_THRESHOLD_PX = 6;
const MAX_MESSAGES_PER_WINDOW = 4;
const COOLDOWN_WINDOW_MS = 2 * 60 * 1000;

const readStoredPosition = () => {
  try {
    const raw = localStorage.getItem(POS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.x === 'number' && typeof parsed?.y === 'number') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
};

const clampToViewport = (x, y, width = 164, height = 56) => {
  if (typeof window === 'undefined') return { x, y };
  const maxX = Math.max(EDGE_MARGIN, window.innerWidth - width - EDGE_MARGIN);
  const maxY = Math.max(EDGE_MARGIN, window.innerHeight - height - EDGE_MARGIN);
  return {
    x: Math.min(Math.max(EDGE_MARGIN, x), maxX),
    y: Math.min(Math.max(EDGE_MARGIN, y), maxY),
  };
};

const RATE_LIMIT_MESSAGE =
  'Mullai ippa konjam busy-aa irukku! 2 minutes kalichu thirumba message pannunga.';

const getOrCreateSessionId = () => {
  try {
    const existing = localStorage.getItem(SESSION_ID_KEY);
    if (existing) return existing;
    const created =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `mullai-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(SESSION_ID_KEY, created);
    return created;
  } catch {
    return `mullai-${Date.now()}`;
  }
};

const readStoredCooldownUntil = () => {
  try {
    const val = Number(localStorage.getItem(COOLDOWN_UNTIL_KEY) || 0);
    return val > Date.now() ? val : 0;
  } catch {
    return 0;
  }
};

const readRecentTimestamps = (now = Date.now()) => {
  try {
    const raw = localStorage.getItem(TIMESTAMPS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((ts) => typeof ts === 'number' && now - ts < COOLDOWN_WINDOW_MS);
  } catch {
    return [];
  }
};

const saveRecentTimestamps = (timestamps) => {
  try {
    localStorage.setItem(TIMESTAMPS_KEY, JSON.stringify(timestamps));
  } catch {
    // ignore storage errors
  }
};

const saveCooldownUntil = (untilMs) => {
  try {
    if (untilMs > 0) {
      localStorage.setItem(COOLDOWN_UNTIL_KEY, String(untilMs));
    } else {
      localStorage.removeItem(COOLDOWN_UNTIL_KEY);
    }
  } catch {
    // ignore storage errors
  }
};

const formatCountdown = (totalSeconds) => {
  const safe = Math.max(0, totalSeconds);
  const mins = String(Math.floor(safe / 60)).padStart(2, '0');
  const secs = String(safe % 60).padStart(2, '0');
  return `${mins}:${secs}`;
};

const QUICK_CHIPS = [
  'Rice & Oil prices',
  '₹1000 monthly maligai combo',
  'Free delivery details',
  'Biryani ingredients list',
];

const INITIAL_MESSAGE = {
  id: 'welcome',
  role: 'assistant',
  text: 'Vanakkam! Naan Mullai — unga Mullai & Co wholesale grocery helper. Rice, oil, monthly maligai combo, or Thanjavur delivery pathi enna venumnalum Tamil, Tanglish, or English-la kelunga!',
  products: [],
};

export default function MullaiAssistant() {
  const { addToCart, itemCount, isCartOpen } = useCart();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [addedKey, setAddedKey] = useState('');
  const [sessionId] = useState(() => getOrCreateSessionId());
  const [cooldownUntil, setCooldownUntil] = useState(() => readStoredCooldownUntil());
  const [remainingSeconds, setRemainingSeconds] = useState(() => {
    const until = readStoredCooldownUntil();
    return until > Date.now() ? Math.ceil((until - Date.now()) / 1000) : 0;
  });
  const [pos, setPos] = useState(() => readStoredPosition());
  const [isDragging, setIsDragging] = useState(false);

  const bodyRef = useRef(null);
  const launcherRef = useRef(null);
  const dragStateRef = useRef({ active: false, startX: 0, startY: 0, originX: 0, originY: 0, moved: false });
  const suppressClickRef = useRef(false);

  const isCooldown = cooldownUntil > Date.now() && remainingSeconds > 0;
  const hasStickyCart = itemCount > 0 && !isCartOpen;

  // Keep dragged position clamped within viewport on resize
  useEffect(() => {
    const handleResize = () => {
      setPos((prev) => {
        if (!prev) return prev;
        const w = launcherRef.current?.offsetWidth || 164;
        const h = launcherRef.current?.offsetHeight || 56;
        const clamped = clampToViewport(prev.x, prev.y, w, h);
        try {
          localStorage.setItem(POS_STORAGE_KEY, JSON.stringify(clamped));
        } catch {
          // ignore storage errors
        }
        return clamped;
      });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const handlePointerMove = (e) => {
      const ds = dragStateRef.current;
      if (!ds.active) return;

      const dx = e.clientX - ds.startX;
      const dy = e.clientY - ds.startY;
      if (!ds.moved && Math.hypot(dx, dy) > DRAG_THRESHOLD_PX) {
        ds.moved = true;
        setIsDragging(true);
      }

      if (ds.moved) {
        const w = launcherRef.current?.offsetWidth || 164;
        const h = launcherRef.current?.offsetHeight || 56;
        const clamped = clampToViewport(ds.originX + dx, ds.originY + dy, w, h);
        setPos(clamped);
      }
    };

    const handlePointerUp = () => {
      const ds = dragStateRef.current;
      if (!ds.active) return;
      ds.active = false;
      setIsDragging(false);

      if (ds.moved) {
        suppressClickRef.current = true;
        setPos((current) => {
          if (current) {
            try {
              localStorage.setItem(POS_STORAGE_KEY, JSON.stringify(current));
            } catch {
              // ignore storage errors
            }
          }
          return current;
        });
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 60);
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, []);

  const handleLauncherPointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    const rect = launcherRef.current?.getBoundingClientRect();
    const originX = pos ? pos.x : rect ? rect.left : window.innerWidth - 180;
    const originY = pos ? pos.y : rect ? rect.top : window.innerHeight - 140;

    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      originX,
      originY,
      moved: false,
    };
  };

  const handleLauncherClick = () => {
    if (suppressClickRef.current || dragStateRef.current.moved) {
      suppressClickRef.current = false;
      return;
    }
    setIsOpen(true);
  };

  const getDrawerInlineStyle = () => {
    if (!pos || typeof window === 'undefined') return undefined;
    const isDesktop = window.innerWidth >= 640;
    const targetW = isDesktop ? 350 : Math.min(window.innerWidth * 0.85, 330);
    const targetH = isDesktop
      ? 540
      : Math.min(Math.max(window.innerHeight * 0.68, 460), 580);
    const drawerW = Math.min(targetW, window.innerWidth - EDGE_MARGIN * 2);
    const drawerH = Math.min(targetH, window.innerHeight - EDGE_MARGIN * 2);
    const btnW = 164;
    const btnH = 56;

    const rawLeft = pos.x > window.innerWidth / 2 ? pos.x + btnW - drawerW : pos.x;
    const rawTop = pos.y > window.innerHeight / 2 ? pos.y + btnH - drawerH : pos.y;

    const left = Math.min(Math.max(EDGE_MARGIN, rawLeft), window.innerWidth - drawerW - EDGE_MARGIN);
    const top = Math.min(Math.max(EDGE_MARGIN, rawTop), window.innerHeight - drawerH - EDGE_MARGIN);

    return {
      left: `${left}px`,
      top: `${top}px`,
      right: 'auto',
      bottom: 'auto',
      width: `${drawerW}px`,
      height: `${drawerH}px`,
    };
  };

  useEffect(() => {
    if (!cooldownUntil) {
      setRemainingSeconds(0);
      return undefined;
    }

    const updateTimer = () => {
      const diffMs = cooldownUntil - Date.now();
      if (diffMs <= 0) {
        setCooldownUntil(0);
        setRemainingSeconds(0);
        saveCooldownUntil(0);
        saveRecentTimestamps([]);
      } else {
        setRemainingSeconds(Math.ceil(diffMs / 1000));
      }
    };

    updateTimer();
    const interval = window.setInterval(updateTimer, 1000);
    return () => window.clearInterval(interval);
  }, [cooldownUntil]);

  useEffect(() => {
    if (isOpen && bodyRef.current) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
    }
  }, [messages, isLoading, isOpen, isCooldown]);

  const startCooldown = (seconds = 120, replyText = RATE_LIMIT_MESSAGE) => {
    const until = Date.now() + seconds * 1000;
    setCooldownUntil(until);
    setRemainingSeconds(seconds);
    saveCooldownUntil(until);
    saveRecentTimestamps([]);
    setMessages((prev) => [
      ...prev,
      {
        id: `bot-limit-${Date.now()}`,
        role: 'assistant',
        text: replyText,
        products: [],
      },
    ]);
  };

  const sendMessage = async (rawText) => {
    const trimmed = String(rawText || '').trim();
    if (!trimmed || isLoading || isCooldown) return;

    const now = Date.now();
    const recentTimestamps = readRecentTimestamps(now);

    const userMsg = {
      id: `user-${now}`,
      role: 'user',
      text: trimmed,
      products: [],
    };

    if (recentTimestamps.length >= MAX_MESSAGES_PER_WINDOW) {
      setMessages((prev) => [...prev, userMsg]);
      setInputValue('');
      startCooldown(120, RATE_LIMIT_MESSAGE);
      return;
    }

    saveRecentTimestamps([...recentTimestamps, now]);

    const historyPayload = messages
      .filter((m) => m.id !== 'welcome')
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');
    setIsLoading(true);

    try {
      const data = await apiRequest('/chat', {
        method: 'POST',
        body: { message: trimmed, history: historyPayload, sessionId },
      });

      if (data?.rateLimited) {
        startCooldown(data.retryAfterSeconds || 120, data.reply || RATE_LIMIT_MESSAGE);
        return;
      }

      const botMsg = {
        id: `bot-${Date.now()}`,
        role: 'assistant',
        text:
          data?.reply ||
          'Mullai ippo konjam busy-aa irukku! Konjam neram kalichu try pannunga, illana catalog-la search panni order pannunga.',
        products: Array.isArray(data?.products) ? data.products : [],
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `bot-err-${Date.now()}`,
          role: 'assistant',
          text: 'Mullai ippo konjam busy-aa irukku! Konjam neram kalichu try pannunga, illana catalog-la search panni order pannunga.',
          products: [],
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(inputValue);
  };

  const handleClear = () => {
    setMessages([INITIAL_MESSAGE]);
    setInputValue('');
  };

  const handleQuickAdd = (product) => {
    const firstVariant = product?.variants?.[0];
    const weight = firstVariant?.weight || firstVariant?.weightLabel || '';
    const productId = product?.id || product?._id;
    if (!productId || !weight) return;

    addToCart(productId, weight, 1);
    const key = `${productId}-${weight}`;
    setAddedKey(key);
    window.setTimeout(() => {
      setAddedKey((prev) => (prev === key ? '' : prev));
    }, 1200);
  };

  return (
    <>
      {!isOpen && (
        <button
          ref={launcherRef}
          type="button"
          className={`mullai-launcher ${hasStickyCart ? 'has-sticky-cart' : ''} ${
            isDragging ? 'is-dragging' : ''
          }`}
          style={
            pos
              ? { left: `${pos.x}px`, top: `${pos.y}px`, right: 'auto', bottom: 'auto' }
              : undefined
          }
          onPointerDown={handleLauncherPointerDown}
          onClick={handleLauncherClick}
          aria-label="Ask Mullai shopping assistant (drag to move)"
        >
          <span className="mullai-launcher-grip" aria-hidden="true">
            <GripVertical size={14} />
          </span>
          <span className="mullai-launcher-icon">
            <img src="/aiLogo.png" alt="Mullai AI" className="mullai-mascot-img" />
          </span>
          <span>Ask Mullai</span>
        </button>
      )}

      {isOpen && (
        <section
          className={`mullai-chat-window ${hasStickyCart ? 'has-sticky-cart' : ''}`}
          style={getDrawerInlineStyle()}
          aria-label="Mullai Shopping Assistant"
        >
          <header className="mullai-chat-header">
            <div className="d-flex align-items-center gap-2">
              <div className="mullai-avatar">
                <img src="/aiLogo.png" alt="Mullai AI" className="mullai-avatar-img" />
                <span className="mullai-online-dot" title="Online" />
              </div>
              <div>
                <div className="mullai-header-title">Mullai</div>
                <div className="mullai-header-subtitle">Mullai &amp; Co Shopping Helper</div>
              </div>
            </div>

            <div className="d-flex align-items-center gap-1">
              <button
                type="button"
                className="mullai-header-btn"
                onClick={handleClear}
                title="Clear chat"
                aria-label="Clear chat"
              >
                <RotateCcw size={15} />
              </button>
              <button
                type="button"
                className="mullai-header-btn"
                onClick={() => setIsOpen(false)}
                title="Close chat"
                aria-label="Close chat"
              >
                <X size={16} />
              </button>
            </div>
          </header>

          <div className="mullai-chat-body" ref={bodyRef}>
            {messages.map((msg, idx) => (
              <div
                key={msg.id}
                className={`mullai-msg-row ${msg.role === 'user' ? 'is-user' : 'is-bot'}`}
              >
                <div className={msg.role === 'assistant' ? 'mullai-bot-msg-wrap' : ''}>
                  {msg.role === 'assistant' && (
                    <span className="mullai-bot-avatar">
                      <img src="/aiLogo.png" alt="Mullai AI" className="mullai-mascot-img" />
                    </span>
                  )}
                  <div className="mullai-msg-bubble">
                  <div>{msg.text}</div>

                  {msg.role === 'assistant' && msg.products?.length > 0 && (
                    <div className="mullai-products-list">
                      {msg.products.map((product) => {
                        const firstVariant = product.variants?.[0];
                        const weight = firstVariant?.weight || firstVariant?.weightLabel || '';
                        const price = firstVariant?.wholesalePrice ?? 0;
                        const pid = product.id || product._id;
                        const key = `${pid}-${weight}`;
                        const isAdded = addedKey === key;
                        const imgSrc = resolveImageUrl(product.image || product.images?.[0] || '');

                        return (
                          <div key={pid} className="mullai-mini-card">
                            {imgSrc ? (
                              <img
                                src={imgSrc}
                                alt={product.nameEn || product.englishName}
                                className="mullai-mini-thumb"
                                loading="lazy"
                                decoding="async"
                              />
                            ) : (
                              <div className="mullai-mini-thumb d-flex align-items-center justify-content-center text-muted">
                                <MessageCircle size={16} />
                              </div>
                            )}

                            <div className="mullai-mini-info">
                              <Link
                                to={
                                  product.isCombo
                                    ? '/monthly-combos'
                                    : `/product/${product.slug || pid}`
                                }
                                className="mullai-mini-title"
                                onClick={() => setIsOpen(false)}
                              >
                                {product.nameEn || product.englishName}
                              </Link>
                              <div className="mullai-mini-meta">
                                {weight ? `${weight} • ` : ''}
                                <span className="mullai-mini-price">₹{price}</span>
                              </div>
                            </div>

                            <button
                              type="button"
                              className={`mullai-mini-add-btn ${isAdded ? 'is-added' : ''}`}
                              onClick={() => handleQuickAdd(product)}
                            >
                              {isAdded ? 'Added ✓' : '+ Add'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  </div>
                </div>

                {idx === 0 && messages.length === 1 && (
                  <div className="mullai-chips-wrap">
                    {QUICK_CHIPS.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        className="mullai-chip-btn"
                        onClick={() => sendMessage(chip)}
                        disabled={isCooldown || isLoading}
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {isLoading && (
              <div className="mullai-msg-row is-bot">
                <div className="mullai-msg-bubble mullai-typing" aria-label="Mullai is typing">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            )}
          </div>

          {isCooldown && (
            <div className="mullai-cooldown-banner" role="status" aria-live="polite">
              <Clock size={14} />
              <span>
                Mullai cooling down — try again in{' '}
                <strong>{formatCountdown(remainingSeconds)}</strong>
              </span>
            </div>
          )}

          <form className="mullai-chat-footer" onSubmit={handleSubmit}>
            <input
              type="text"
              className="mullai-chat-input"
              placeholder={
                isCooldown
                  ? `Paused (${formatCountdown(remainingSeconds)})...`
                  : 'Ask in Tamil, Tanglish, or English...'
              }
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              disabled={isLoading || isCooldown}
            />
            <button
              type="submit"
              className="mullai-send-btn"
              disabled={!inputValue.trim() || isLoading || isCooldown}
              aria-label="Send message"
            >
              <Send size={15} />
            </button>
          </form>
        </section>
      )}
    </>
  );
}

