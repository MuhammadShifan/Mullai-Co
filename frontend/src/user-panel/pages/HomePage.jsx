import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BadgePercent,
  Camera,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Package,
  ShieldCheck,
  Store,
  Truck,
} from 'lucide-react';
import { HERO_SLIDES, STORE_INFO } from '../../data/storeConfig';
import { useStore } from '../../context/StoreContext';
import ProductCard from '../components/ProductCard';
import MonthlyComboCard from '../components/MonthlyComboCard';
import './HomePage.css';

export default function HomePage() {
  const { products, combos } = useStore();
  const [activeSlide, setActiveSlide] = useState(0);
  const swipeStartRef = useRef(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6000);
    return () => clearTimeout(timer);
  }, [activeSlide]);

  const goToNextSlide = () => {
    setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
  };

  const goToPrevSlide = () => {
    setActiveSlide((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  };

  const handleTouchStart = (e) => {
    const touch = e.touches?.[0];
    if (!touch) return;
    swipeStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (e) => {
    if (!swipeStartRef.current) return;
    const touch = e.changedTouches?.[0];
    if (!touch) return;
    const dx = touch.clientX - swipeStartRef.current.x;
    const dy = touch.clientY - swipeStartRef.current.y;
    swipeStartRef.current = null;

    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) goToNextSlide();
      else goToPrevSlide();
    }
  };

  const handleMouseDown = (e) => {
    swipeStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseUp = (e) => {
    if (!swipeStartRef.current) return;
    const dx = e.clientX - swipeStartRef.current.x;
    const dy = e.clientY - swipeStartRef.current.y;
    swipeStartRef.current = null;

    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) goToNextSlide();
      else goToPrevSlide();
    }
  };

  const wholesaleDeals = products.filter((p) => p.isFeaturedDeal);
  const monthlyCombos = products.filter((p) => p.isMonthlyCombo);
  const slide = HERO_SLIDES[activeSlide];

  return (
    <div className="d-flex flex-column gap-5 pb-4">
      {/* Hero Banner Slider */}
      <section className="container-xl pt-3">
        <div
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
          className={`position-relative rounded-4 overflow-hidden text-white shadow hero-banner hero-slide-${activeSlide}`}
        >
          <div className="row align-items-center g-4 p-4 p-md-5 hero-inner">
            <div className="col-12 col-md-7 d-flex flex-column gap-3">
              <div>
                <span className="badge rounded-pill bg-gold text-uppercase hero-badge">
                  {slide.badge} <span className="d-none d-sm-inline">• {slide.accentTag}</span>
                </span>
              </div>

              <h1 className="display-6 fw-bold mb-0">{slide.titleEn}</h1>
              <p className="fs-5 font-tamil fw-semibold text-gold mb-0">{slide.titleTa}</p>
              <p className="small hero-subtitle mb-0">{slide.subtitle}</p>

              <div className="d-flex flex-wrap align-items-center gap-3 pt-2">
                <Link
                  to={slide.ctaLink}
                  className="btn btn-gold rounded-3 px-4 py-2 d-inline-flex align-items-center gap-2 shadow-sm"
                >
                  {slide.ctaText}
                  <ArrowRight size={16} />
                </Link>
                <Link
                  to={slide.secondaryLink}
                  className="btn hero-secondary-btn rounded-3 px-4 py-2 fw-bold"
                >
                  {slide.secondaryText}
                </Link>
              </div>
            </div>

            <div className="d-none d-md-block col-md-5">
              <div className="position-relative rounded-4 overflow-hidden shadow-lg hero-img-frame">
                <img
                  src={slide.image}
                  alt={slide.titleEn}
                  loading="eager"
                  decoding="async"
                  className="w-100 h-100 object-fit-cover"
                />
                <div className="hero-img-caption d-flex align-items-center justify-content-between px-3 py-2">
                  <span className="fw-semibold text-white">Kollupettai Street, Thanjavur</span>
                  <span className="fw-bold text-gold">{slide.accentTag}</span>
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={goToPrevSlide}
            className="d-flex btn hero-arrow-btn hero-arrow-left align-items-center justify-content-center"
            aria-label="Previous slide"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            onClick={goToNextSlide}
            className="d-flex btn hero-arrow-btn hero-arrow-right align-items-center justify-content-center"
            aria-label="Next slide"
          >
            <ChevronRight size={18} />
          </button>

          <div className="hero-dots d-flex align-items-center gap-2">
            {HERO_SLIDES.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setActiveSlide(idx)}
                className={`hero-dot ${idx === activeSlide ? 'is-active' : ''}`}
                aria-label={`Go to slide ${idx + 1}`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Trust Strip */}
      <section className="container-xl">
        <div className="row g-3">
          {[
            { icon: BadgePercent, title: 'Wholesale Rates', sub: 'Save 15%–30% on every item' },
            { icon: Truck, title: 'Free Thanjavur Delivery', sub: `On orders above ₹${STORE_INFO.freeDeliveryThreshold}` },
            { icon: Store, title: 'Store Pickup Ready', sub: 'Kollupettai Street, Keelavasal' },
            { icon: ShieldCheck, title: 'Fresh Delta Stock', sub: 'Cleaned & packed daily' },
          ].map((item) => (
            <div key={item.title} className="col-6 col-lg-3">
              <div className="mullai-card p-3 d-flex align-items-center gap-3 h-100">
                <div className="trust-icon-box d-flex align-items-center justify-content-center flex-shrink-0">
                  <item.icon size={20} />
                </div>
                <div>
                  <h3 className="small fw-bold text-dark mb-0">{item.title}</h3>
                  <p className="mb-0 text-muted trust-sub">{item.sub}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Today's Wholesale Deals Carousel */}
      <section className="container-xl">
        <div className="d-flex align-items-end justify-content-between mb-3">
          <div>
            <span className="badge rounded-pill bg-gold text-uppercase mb-1">Daily Price Drop</span>
            <h2 className="h4 fw-bold text-maroon mb-0">Today&apos;s Wholesale Deals</h2>
          </div>
          <Link
            to="/products?filter=deals"
            className="small fw-bold text-maroon text-decoration-none d-inline-flex align-items-center gap-1"
          >
            See All Deals <ArrowRight size={15} />
          </Link>
        </div>

        {wholesaleDeals.length === 0 ? (
          <div className="mullai-card p-5 text-center">
            <Package size={30} className="text-maroon mb-2" />
            <h3 className="h6 fw-bold text-dark">No products added yet</h3>
            <p className="small text-muted mb-3">
              Products added from the Admin Panel will appear here automatically.
            </p>
            <Link to="/upload-list" className="btn btn-outline-maroon btn-sm rounded-3 px-4 py-2">
              Upload Handwritten List Instead
            </Link>
          </div>
        ) : (
          <div className="row row-cols-2 row-cols-md-3 row-cols-lg-4 row-cols-xl-5 g-2 g-md-3">
            {wholesaleDeals.map((product) => (
              <div key={product.id} className="col">
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Prominent Upload Handwritten Grocery List CTA Banner */}
      <section className="container-xl">
        <div className="rounded-4 p-4 p-md-5 upload-cta-banner shadow-sm">
          <div className="row align-items-center g-4">
            <div className="col-12 col-md-8 d-flex flex-column gap-2">
              <div>
                <span className="badge rounded-pill bg-maroon d-inline-flex align-items-center gap-1 px-3 py-2">
                  <Camera size={14} className="text-gold" />
                  No Time to Search Item by Item?
                </span>
              </div>
              <h2 className="h3 fw-bold text-maroon mb-0">
                Upload Your Handwritten Grocery List
              </h2>
              <p className="small font-tamil fw-semibold text-dark mb-0">
                உங்கள் கையெழுத்து மளிகை பட்டியலை புகைப்படம் எடுத்து அனுப்புங்கள் — நாங்கள் பேக் செய்து வீட்டிற்கே டெலிவரி செய்கிறோம்!
              </p>
              <p className="small text-muted mb-0 upload-cta-copy">
                Snap a photo of your Tamil or English monthly grocery chitty. Our Kollupettai Street
                billing team will prepare your wholesale-priced bill and deliver it to your doorstep.
              </p>
            </div>

            <div className="col-12 col-md-4 d-flex flex-column gap-2">
              <Link
                to="/upload-list"
                className="btn btn-maroon w-100 rounded-3 py-2 d-flex align-items-center justify-content-center gap-2"
              >
                <Camera size={16} className="text-gold" />
                Upload List Photo
              </Link>
              <a
                href={`https://wa.me/${STORE_INFO.whatsappNumber}?text=${encodeURIComponent(
                  'Vanakkam Mullai & Co! I want to send my handwritten Grocery list.'
                )}`}
                target="_blank"
                rel="noreferrer"
                className="btn btn-leaf-green w-100 rounded-3 py-2 d-flex align-items-center justify-content-center gap-2"
              >
                <MessageCircle size={16} />
                Send List on WhatsApp
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Monthly Budget Combos */}
      <section className="container-xl">
        <div className="d-flex align-items-end justify-content-between mb-3">
          <div>
            <span className="badge rounded-pill bg-leaf-green-light text-leaf-green text-uppercase mb-1">
              Family Savers
            </span>
            <h2 className="h4 fw-bold text-maroon mb-1">Monthly Grocery Combos</h2>
            <p className="small text-muted font-tamil mb-0">
              மாதாந்திர குடும்ப மளிகை பட்ஜெட் காம்போக்கள்
            </p>
          </div>
          <Link
            to="/monthly-combos"
            className="small fw-bold text-maroon text-decoration-none d-inline-flex align-items-center gap-1"
          >
            View Combos <ArrowRight size={15} />
          </Link>
        </div>

        {combos.length === 0 && monthlyCombos.length === 0 ? (
          <div className="mullai-card p-4 text-center">
            <p className="small text-muted mb-0">
              No monthly combos added yet. Create a Monthly Grocery Combo in the Admin Panel.
            </p>
          </div>
        ) : combos.length > 0 ? (
          <div className="row row-cols-1 row-cols-md-2 row-cols-lg-3 g-3">
            {combos.slice(0, 6).map((combo) => (
              <div key={combo.id} className="col">
                <MonthlyComboCard combo={combo} />
              </div>
            ))}
          </div>
        ) : (
          <div className="row row-cols-2 row-cols-md-3 row-cols-lg-4 g-2 g-md-3">
            {monthlyCombos.map((combo) => (
              <div key={combo.id} className="col">
                <ProductCard product={combo} />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
