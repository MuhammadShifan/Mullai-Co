import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { STORE_INFO } from '../../data/storeConfig';

export default function SubPageTopBar({ title }) {
  return (
    <div
      className="bg-white border-bottom sticky-top subpage-topbar"
      style={{ zIndex: 1040, height: 56 }}
    >
      <div className="container-xl h-100 d-flex align-items-center justify-content-between gap-3">
        <div className="d-flex align-items-center gap-3 min-w-0">
          <Link
            to="/products"
            className="btn btn-light border btn-sm rounded-3 px-2 px-sm-3 py-1 fw-bold text-maroon d-inline-flex align-items-center gap-1 flex-shrink-0 text-decoration-none"
          >
            <ArrowLeft size={15} />
            <span>Back to Shop</span>
          </Link>
          <span className="fw-bold text-dark text-truncate">{title}</span>
        </div>

        <Link
          to="/"
          className="d-inline-flex align-items-center gap-2 text-decoration-none flex-shrink-0"
          title="Mullai & Co Home"
        >
          <img
            src="/logo.png"
            alt="Mullai & Co Logo"
            className="rounded-circle border border-warning bg-white"
            style={{ width: 32, height: 32, objectFit: 'cover', padding: 1 }}
          />
          <span className="small fw-bold text-maroon d-none d-sm-inline">
            {STORE_INFO.nameEn}
          </span>
        </Link>
      </div>
    </div>
  );
}

