import React, { useEffect, useRef } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { Clock, MapPin, MessageCircle, ShieldCheck, ShoppingBag } from 'lucide-react';
import { STORE_INFO } from '../../data/storeConfig';
import './OrderConfirmationPage.css';

const CONFETTI_COLORS = ['#7A1C1C', '#FACC15', '#16A34A', '#991B1B', '#FDE047'];

export default function OrderConfirmationPage() {
  const { orderId } = useParams();
  const location = useLocation();
  const order = location.state?.order;
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const dpr = window.devicePixelRatio || 1;
    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const particles = Array.from({ length: 75 }, () => ({
      x: window.innerWidth * (0.2 + Math.random() * 0.6),
      y: window.innerHeight * 0.28 + (Math.random() - 0.5) * 40,
      vx: (Math.random() - 0.5) * 11,
      vy: -Math.random() * 10 - 3,
      size: 6 + Math.random() * 6,
      rotation: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.25,
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      alpha: 1,
    }));

    let frameId = 0;
    const startTime = performance.now();

    const tick = (now) => {
      const elapsed = now - startTime;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      let alive = false;
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.28;
        p.vx *= 0.99;
        p.rotation += p.vr;
        if (elapsed > 1700) {
          p.alpha = Math.max(0, p.alpha - 0.025);
        }
        if (p.alpha > 0 && p.y < window.innerHeight + 40) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size * 0.55);
          ctx.restore();
        }
      }

      if (alive && elapsed < 3400) {
        frameId = window.requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      }
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [orderId]);

  const totalAmount = order?.payableAmount ?? order?.total ?? 0;
  const formattedAddress = order?.customer
    ? [
      order.customer.doorNumber,
      order.customer.street,
      order.customer.landmark ? `Landmark: ${order.customer.landmark}` : '',
      order.customer.pincode ? `Thanjavur - ${order.customer.pincode}` : '',
    ]
      .filter(Boolean)
      .join(', ')
    : order?.address || STORE_INFO.address;

  const whatsappText = encodeURIComponent(
    `Vanakkam Mullai & Co! I just placed Order #${orderId}${order ? ` (Total: ₹${totalAmount}, ${order.deliveryType})` : ''
    }. Please share live status.`
  );

  return (
    <div className="container py-5 order-confirm-container">
      <canvas ref={canvasRef} className="order-confirm-confetti-canvas" aria-hidden="true" />
      <div className="mullai-card order-confirm-card p-4 p-md-5 text-center d-flex flex-column gap-4">
        <div className="order-confirm-badge-wrap">
          <span className="order-confirm-ring" />
          <span className="order-confirm-ring is-delayed" />
          <div className="order-confirm-icon">
            <svg viewBox="0 0 36 36" className="order-confirm-check-svg" aria-hidden="true">
              <path d="M8 18.5 L15 25.5 L28 11.5" className="order-confirm-check-path" />
            </svg>
          </div>
        </div>

        <div className="order-confirm-stagger-1">
          <span className="badge rounded-pill bg-gold text-uppercase mb-2">Order Confirmed</span>
          <h1 className="h3 fw-bold text-dark">Nandri! Your Grocery Order is Received</h1>
          <p className="small text-muted mb-0">
            Order ID: <strong className="text-maroon">{orderId}</strong>
          </p>
        </div>

        {order && (
          <div className="order-confirm-stagger-2 text-start bg-light rounded-4 border p-4 d-flex flex-column gap-3">
            <div className="row g-3 small">
              <div className="col-12 col-sm-6 d-flex align-items-start gap-2">
                <Clock size={16} className="text-maroon flex-shrink-0 mt-1" />
                <div>
                  <span className="text-muted d-block">Delivery Mode</span>
                  <strong className="text-dark">{order.deliveryType}</strong>
                </div>
              </div>
              <div className="col-12 col-sm-6 d-flex align-items-start gap-2">
                <MapPin size={16} className="text-maroon flex-shrink-0 mt-1" />
                <div>
                  <span className="text-muted d-block">Destination</span>
                  <strong className="text-dark">{formattedAddress}</strong>
                </div>
              </div>
            </div>

            <div className="border-top pt-3 d-flex flex-column gap-2">
              <p className="small fw-bold text-maroon text-uppercase mb-0">Items Ordered</p>
              {(order.items || []).map((item, idx) => (
                <div key={idx} className="small text-dark">
                  {item.englishName || item.productId} ({item.weightLabel || item.weight}) ×{' '}
                  {item.quantity}
                </div>
              ))}
              <div className="d-flex justify-content-between fw-bold text-dark pt-2 border-top">
                <span>
                  Total ({order.paymentMethod === 'COD' ? 'Online Payment' : order.paymentMethod})
                </span>
                <span className="text-maroon">₹{totalAmount}</span>
              </div>
            </div>
          </div>
        )}

        {order && (
          <div
            className="order-confirm-stagger-2 text-start rounded-4 p-3 p-md-4"
            style={{
              background: 'linear-gradient(135deg, #fdf2f2 0%, #fef9e7 100%)',
              border: '1.5px solid #facc15',
            }}
          >
            {order.otpVerified ? (
              <div className="d-flex align-items-center gap-2 text-leaf-green fw-bold">
                <ShieldCheck size={20} />
                <span>✓ Handover Verified</span>
              </div>
            ) : order.paymentStatus === 'Paid' ? (
              <div className="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3">
                <div>
                  <div className="d-flex align-items-center gap-2 fw-bold text-maroon mb-1">
                    <ShieldCheck size={18} />
                    <span>Payment Verified • WhatsApp Security OTP Sent</span>
                  </div>
                  <p className="small text-dark mb-0">
                    Security OTP has been sent to your WhatsApp (
                    <strong>+91 {order.customer?.mobile || 'XXXXXXXXXX'}</strong>). Share your Name
                    and this OTP at the Kollupettai Store Counter (Store Pickup) or with our Delivery
                    Partner.
                  </p>
                </div>
              </div>
            ) : (
              <div>
                <div className="d-flex align-items-center gap-2 fw-bold text-maroon mb-1">
                  <ShieldCheck size={18} />
                  <span>Payment Submitted • Verification Pending</span>
                </div>
                <p className="small text-dark mb-0">
                  Our billing team is verifying your UPI UTR (
                  <strong>{order.utrNumber || 'Submitted'}</strong>). Once verified, your 4-digit
                  Handover Security OTP will be sent to your WhatsApp (
                  <strong>+91 {order.customer?.mobile || 'XXXXXXXXXX'}</strong>).
                </p>
              </div>
            )}
          </div>
        )}

        <div className="order-confirm-stagger-3 d-flex flex-wrap align-items-center justify-content-center gap-3">
          <a
            href={`https://wa.me/${STORE_INFO.whatsappNumber}?text=${whatsappText}`}
            target="_blank"
            rel="noreferrer"
            className="btn btn-leaf-green rounded-3 px-4 py-2 d-inline-flex align-items-center gap-2"
          >
            <MessageCircle size={16} />
            Track on WhatsApp
          </a>
          <Link
            to="/products"
            className="btn btn-outline-maroon rounded-3 px-4 py-2 d-inline-flex align-items-center gap-2"
          >
            <ShoppingBag size={16} />
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
