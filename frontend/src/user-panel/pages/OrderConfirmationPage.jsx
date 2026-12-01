import React from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2, Clock, MapPin, MessageCircle, ShoppingBag } from 'lucide-react';
import { STORE_INFO } from '../../data/storeConfig';
import './OrderConfirmationPage.css';

export default function OrderConfirmationPage() {
  const { orderId } = useParams();
  const location = useLocation();
  const order = location.state?.order;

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
    `Vanakkam Mullai & Co! I just placed Order #${orderId}${
      order ? ` (Total: ₹${totalAmount}, ${order.deliveryType})` : ''
    }. Please share live status.`
  );

  return (
    <div className="container py-5 order-confirm-container">
      <div className="mullai-card p-4 p-md-5 text-center d-flex flex-column gap-4">
        <div className="order-confirm-icon mx-auto d-flex align-items-center justify-content-center">
          <CheckCircle2 size={38} />
        </div>

        <div>
          <span className="badge rounded-pill bg-gold text-uppercase mb-2">Order Confirmed</span>
          <h1 className="h3 fw-bold text-dark">Nandri! Your Maligai Order is Received</h1>
          <p className="small text-muted mb-0">
            Order ID: <strong className="text-maroon">{orderId}</strong>
          </p>
        </div>

        {order && (
          <div className="text-start bg-light rounded-4 border p-4 d-flex flex-column gap-3">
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
                <span>Total ({order.paymentMethod})</span>
                <span className="text-maroon">₹{totalAmount}</span>
              </div>
            </div>
          </div>
        )}

        <div className="d-flex flex-wrap align-items-center justify-content-center gap-3">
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
