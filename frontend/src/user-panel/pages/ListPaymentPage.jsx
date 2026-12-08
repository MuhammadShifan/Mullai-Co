import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  FileText,
  Phone,
  ShieldCheck,
  Smartphone,
  Store,
  Truck,
} from 'lucide-react';
import { apiRequest, resolveImageUrl } from '../../utils/api';
import './CheckoutPage.css';

const QUICK_AMOUNTS = [500, 1000, 2000];

export default function ListPaymentPage() {
  const { listId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [list, setList] = useState(() => location.state?.list || null);
  const [loading, setLoading] = useState(!location.state?.list);
  const [loadError, setLoadError] = useState('');

  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [amount, setAmount] = useState(() => {
    const est = Number(location.state?.list?.estimatedBillAmount) || 0;
    return est > 0 ? String(est) : '500';
  });
  const [transactionRef, setTransactionRef] = useState('');
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState('');
  const [paidSuccess, setPaidSuccess] = useState(false);

  useEffect(() => {
    let active = true;
    const fetchList = async () => {
      try {
        if (!list) setLoading(true);
        const data = await apiRequest(`/uploaded-lists/${listId}`);
        if (!active) return;
        setList(data);
        const est = Number(data?.estimatedBillAmount) || 0;
        if (est > 0) {
          setAmount(String(est));
        }
      } catch (err) {
        if (active && !list) {
          setLoadError(err.message || 'Unable to load grocery chitty details.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchList();
    return () => {
      active = false;
    };
  }, [listId]);

  const handlePayNow = async (e) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setPayError('Please enter a valid payment amount greater than ₹0.');
      return;
    }

    try {
      setPaying(true);
      setPayError('');
      await apiRequest(`/uploaded-lists/${listId}/pay`, {
        method: 'POST',
        body: {
          paymentMethod,
          amount: numericAmount,
          transactionRef: transactionRef.trim(),
        },
      });
      setPaidSuccess(true);
      window.setTimeout(() => {
        navigate(`/upload-list?chittyId=${listId}`, { replace: true });
      }, 1100);
    } catch (err) {
      setPayError(err.message || 'Payment failed. Please try again.');
    } finally {
      setPaying(false);
    }
  };

  if (loading) {
    return (
      <div className="container py-5 text-center small text-muted">
        Loading your Grocery Chitty for online payment...
      </div>
    );
  }

  if (loadError || !list) {
    return (
      <div className="container py-5 text-center" style={{ maxWidth: 520 }}>
        <div className="mullai-card p-4 p-md-5 d-flex flex-column align-items-center gap-3">
          <h1 className="h5 fw-bold text-maroon mb-0">Grocery Chitty Not Found</h1>
          <p className="small text-muted mb-0">{loadError || 'This chitty link is invalid.'}</p>
          <Link to="/upload-list" className="btn btn-maroon rounded-3 px-4 py-2 fw-bold">
            Back to Upload List
          </Link>
        </div>
      </div>
    );
  }

  const resolvedId = list._id || list.id || listId;
  const shortCode = `#${String(resolvedId).slice(-6).toUpperCase()}`;
  const thumbUrl = resolveImageUrl(list.listImage || '');
  const lockedBillAmount = Number(list.estimatedBillAmount) || 0;
  const deliveryMode = list.deliveryMode || 'Home Delivery';

  return (
    <div className="container-xl py-4" style={{ paddingBottom: '110px' }}>
      <div className="mb-4">
        <Link
          to={`/upload-list?chittyId=${resolvedId}`}
          className="small fw-bold text-maroon text-decoration-none d-inline-flex align-items-center gap-1 mb-2"
        >
          <ArrowLeft size={15} /> Back to Counter Slip
        </Link>
        <h1 className="h3 fw-bold text-maroon mb-1">Online Chitty Payment</h1>
        <p className="small text-muted mb-0">
          Complete your online payment for Chitty <strong>{shortCode}</strong> (Online Payment
          Only — No Cash on Delivery)
        </p>
      </div>

      {paidSuccess ? (
        <div className="mullai-card p-5 text-center mx-auto" style={{ maxWidth: 560 }}>
          <div className="rounded-circle bg-leaf-green-light text-leaf-green d-inline-flex p-3 mb-3">
            <CheckCircle2 size={36} />
          </div>
          <h2 className="h4 fw-bold text-dark mb-1">Payment Confirmed!</h2>
          <p className="small text-muted mb-0">
            ₹{Number(amount).toLocaleString('en-IN')} paid via <strong>{paymentMethod}</strong>.
            Redirecting to your Digital Grocery Counter Slip...
          </p>
        </div>
      ) : (
        <form onSubmit={handlePayNow} className="row g-4 align-items-start">
          {/* Left: Amount & Online Payment Methods */}
          <div className="col-12 col-lg-7 d-flex flex-column gap-4">
            {payError && (
              <div className="alert alert-danger py-2 small fw-semibold mb-0">{payError}</div>
            )}

            {/* Amount Card */}
            <div className="mullai-card p-4 d-flex flex-column gap-3">
              <div className="d-flex align-items-center justify-content-between">
                <h2 className="h6 fw-bold text-dark mb-0">1. Payable Amount</h2>
                <span className="badge rounded-pill bg-gold text-maroon small fw-bold">
                  Online Payment Only
                </span>
              </div>

              {lockedBillAmount > 0 ? (
                <div className="p-3 rounded-3 bg-gold-light border border-warning d-flex align-items-center justify-content-between">
                  <div>
                    <div className="small text-muted fw-semibold">
                      Confirmed Wholesale Bill Amount
                    </div>
                    <div className="h4 fw-bold text-maroon mb-0">
                      ₹{lockedBillAmount.toLocaleString('en-IN')}
                    </div>
                  </div>
                  <span className="badge bg-maroon text-gold px-3 py-2 rounded-pill">
                    Store Verified
                  </span>
                </div>
              ) : (
                <div className="d-flex flex-column gap-2">
                  <label className="form-label small fw-bold mb-0">
                    Payable / Advance Amount (₹) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="Enter amount (e.g., 500)"
                    className="form-control form-control-lg fw-bold rounded-3"
                  />
                  <div className="d-flex flex-wrap gap-2 pt-1">
                    {QUICK_AMOUNTS.map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setAmount(String(val))}
                        className={`btn btn-sm rounded-pill px-3 fw-bold ${
                          Number(amount) === val ? 'btn-maroon' : 'btn-outline-maroon'
                        }`}
                      >
                        ₹{val.toLocaleString('en-IN')}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Online Payment Options */}
            <div className="mullai-card p-4 d-flex flex-column gap-3">
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                <h2 className="h6 fw-bold text-dark mb-0">2. Select Online Payment Method</h2>
                <span className="badge rounded-pill bg-maroon-light text-maroon small fw-bold">
                  No Cash on Delivery
                </span>
              </div>

              <div className="row g-3">
                {[
                  {
                    id: 'UPI',
                    label: 'UPI (GPay / PhonePe / Paytm)',
                    icon: Smartphone,
                    sub: 'UPI ID: mullaiandco@upi • Zero Fee',
                  },
                  {
                    id: 'Card',
                    label: 'Debit / Credit Card',
                    icon: CreditCard,
                    sub: 'Visa, MasterCard, RuPay',
                  },
                ].map((m) => (
                  <div key={m.id} className="col-12 col-sm-6">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod(m.id)}
                      className={`w-100 p-3 rounded-3 text-start checkout-option-card ${
                        paymentMethod === m.id ? 'is-maroon-active' : ''
                      }`}
                    >
                      <m.icon
                        size={18}
                        className={paymentMethod === m.id ? 'text-maroon mb-1' : 'text-muted mb-1'}
                      />
                      <div className="small fw-bold text-dark">{m.label}</div>
                      <div className="checkout-option-sub text-muted">{m.sub}</div>
                    </button>
                  </div>
                ))}
              </div>

              {paymentMethod === 'UPI' && (
                <div className="p-3 rounded-3 bg-light border small d-flex flex-column gap-1">
                  <div className="fw-bold text-maroon">Pay via UPI ID: mullaiandco@upi</div>
                  <div className="text-muted">
                    Scan/pay ₹{Number(amount || 0).toLocaleString('en-IN')} using GPay, PhonePe, or
                    Paytm and click &quot;Pay Now &amp; Confirm Chitty&quot; below.
                  </div>
                </div>
              )}

              <div>
                <label className="form-label small fw-semibold mb-1">
                  Transaction Reference / UTR (Optional)
                </label>
                <input
                  type="text"
                  value={transactionRef}
                  onChange={(e) => setTransactionRef(e.target.value)}
                  placeholder="e.g. UPI Ref / Last 4 digits"
                  className="form-control form-control-sm rounded-3"
                />
              </div>
            </div>
          </div>

          {/* Right: Chitty Summary Card */}
          <aside className="col-12 col-lg-5">
            <div className="mullai-card p-4 d-flex flex-column gap-3">
              <div className="d-flex align-items-center justify-content-between border-bottom pb-2">
                <h2 className="h6 fw-bold text-maroon mb-0">Chitty Summary</h2>
                <span className="badge rounded-pill bg-gold text-maroon fw-bold">{shortCode}</span>
              </div>

              <div className="d-flex align-items-start gap-3">
                {thumbUrl ? (
                  <img
                    src={thumbUrl}
                    alt="Uploaded grocery chitty"
                    className="rounded-3 border bg-light p-1 flex-shrink-0"
                    style={{ width: 76, height: 88, objectFit: 'contain' }}
                  />
                ) : (
                  <div
                    className="rounded-3 border bg-light d-flex align-items-center justify-content-center text-muted flex-shrink-0"
                    style={{ width: 76, height: 88 }}
                  >
                    <FileText size={24} />
                  </div>
                )}

                <div className="small d-flex flex-column gap-1 min-w-0">
                  <div className="fw-bold text-dark">{list.customerName}</div>
                  <div className="text-muted d-inline-flex align-items-center gap-1">
                    <Phone size={13} className="text-maroon" />
                    +91 {list.mobile}
                  </div>
                  <div>
                    <span className="badge rounded-pill bg-maroon-light text-maroon d-inline-flex align-items-center gap-1">
                      {deliveryMode === 'Store Pickup' ? <Store size={12} /> : <Truck size={12} />}
                      {deliveryMode}
                    </span>
                  </div>
                </div>
              </div>

              {list.extraItems && (
                <div className="p-2 rounded-3 bg-light border small text-muted">
                  <strong className="text-dark">Items:</strong> {list.extraItems}
                </div>
              )}

              <div className="border-top pt-3 d-flex align-items-center justify-content-between">
                <span className="small fw-bold text-dark">Total Payable ({paymentMethod})</span>
                <span className="h5 fw-bold text-maroon mb-0">
                  ₹{Number(amount || 0).toLocaleString('en-IN')}
                </span>
              </div>

              <button
                type="submit"
                disabled={paying}
                className="btn btn-maroon w-100 rounded-3 py-2 fw-bold d-flex align-items-center justify-content-center gap-2"
              >
                <ShieldCheck size={17} className="text-gold" />
                {paying ? 'Processing Payment...' : 'Pay Now & Confirm Chitty'}
              </button>
            </div>
          </aside>
        </form>
      )}
    </div>
  );
}

