import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, MapPin, MessageCircle, Phone } from 'lucide-react';
import { STORE_INFO } from '../../data/storeConfig';
import { useStore } from '../../context/StoreContext';
import './Footer.css';

export default function Footer() {
  const { categories } = useStore();
  return (
    <footer className="bg-maroon mt-5 mullai-footer">
      <div className="container-xl py-5">
        <div className="row g-4">
          {/* Brand Column */}
          <div className="col-12 col-sm-6 col-lg-3">
            <div className="d-flex align-items-center gap-2 mb-3">
              <img
                src="/logo.png"
                alt="Mullai & Co Logo"
                className="mullai-footer-logo flex-shrink-0"
              />
              <div>
                <h3 className="h6 fw-bold mb-0 text-white">{STORE_INFO.nameEn}</h3>
                <p className="small font-tamil text-gold mb-0">{STORE_INFO.nameTa}</p>
              </div>
            </div>
            <p className="fw-bold text-uppercase text-gold mb-2 mullai-footer-tagline">
              {STORE_INFO.tagline}
            </p>
            <p className="small mullai-footer-copy mb-0">
              Thanjavur&apos;s trusted departmental &amp; wholesale grocery store delivering fresh
              Cauvery Delta grains, dals, chekku oils, and monthly maligai kits at wholesale rates.
            </p>
          </div>

          {/* Categories */}
          <div className="col-12 col-sm-6 col-lg-3">
            <h4 className="small fw-bold text-uppercase text-gold mb-3">Shop Categories</h4>
            <ul className="list-unstyled small d-flex flex-column gap-2 mb-0">
              {categories.filter((c) => c.id !== 'monthly-combos').map((cat) => (
                <li key={cat.id}>
                  <Link to={`/products?category=${cat.id}`} className="mullai-footer-link">
                    {cat.nameEn}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  to="/products?category=monthly-combos"
                  className="mullai-footer-link fw-semibold"
                >
                  Monthly Maligai Combos
                </Link>
              </li>
            </ul>
          </div>

          {/* Quick Links & Legal */}
          <div className="col-12 col-sm-6 col-lg-3">
            <h4 className="small fw-bold text-uppercase text-gold mb-3">
              Customer Care &amp; Policies
            </h4>
            <ul className="list-unstyled small d-flex flex-column gap-2 mb-0">
              <li>
                <Link to="/upload-list" className="mullai-footer-link">
                  Upload Handwritten List
                </Link>
              </li>
              <li>
                <Link to="/my-orders" className="mullai-footer-link">
                  My Orders &amp; 1-Click Reorder
                </Link>
              </li>
              <li>
                <Link to="/contact" className="mullai-footer-link">
                  Store Info &amp; Thanjavur Map
                </Link>
              </li>
              <li>
                <Link to="/privacy-policy" className="mullai-footer-link">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="mullai-footer-link">
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link to="/refund-policy" className="mullai-footer-link">
                  Refund &amp; Return Policy
                </Link>
              </li>
            </ul>
          </div>

          {/* Store Details */}
          <div className="col-12 col-sm-6 col-lg-3">
            <h4 className="small fw-bold text-uppercase text-gold mb-3">
              Visit Our Thanjavur Store
            </h4>
            <div className="small d-flex flex-column gap-2 mullai-footer-copy">
              <p className="d-flex align-items-start gap-2 mb-0">
                <MapPin size={16} className="text-gold flex-shrink-0 mt-1" />
                <span>{STORE_INFO.address}</span>
              </p>
              <p className="d-flex align-items-center gap-2 mb-0">
                <Clock size={16} className="text-gold flex-shrink-0" />
                <span>Open Daily: {STORE_INFO.timings}</span>
              </p>
              <p className="d-flex align-items-center gap-2 mb-0">
                <Phone size={16} className="text-gold flex-shrink-0" />
                <span>{STORE_INFO.phone}</span>
              </p>
              <div className="pt-2">
                <a
                  href={`https://wa.me/${STORE_INFO.whatsappNumber}?text=${encodeURIComponent(
                    'Vanakkam Mullai & Co! I would like to place a grocery order.'
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-leaf-green btn-sm d-inline-flex align-items-center gap-2 rounded-3 px-3 py-2"
                >
                  <MessageCircle size={16} />
                  Order / Support on WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mullai-footer-bottom py-3 px-3 text-center small">
        © {new Date().getFullYear()} {STORE_INFO.nameEn} ({STORE_INFO.nameTa}), Thanjavur. All
        rights reserved.
      </div>
    </footer>
  );
}
