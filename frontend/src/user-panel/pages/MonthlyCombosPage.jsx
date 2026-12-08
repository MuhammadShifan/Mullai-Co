import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Boxes } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import MonthlyComboCard from '../components/MonthlyComboCard';

export default function MonthlyCombosPage() {
  const { combos, combosLoading } = useStore();

  return (
    <div className="container-xl py-4">
      <div className="mb-4">
        <Link
          to="/"
          className="small fw-bold text-maroon text-decoration-none d-inline-flex align-items-center gap-1 mb-2"
        >
          <ArrowLeft size={15} /> Back to Home
        </Link>
        <div className="d-flex flex-wrap align-items-end justify-content-between gap-2">
          <div>
            <span className="badge rounded-pill bg-leaf-green-light text-leaf-green text-uppercase mb-1">
              Monthly Maligai Packages
            </span>
            <h1 className="h3 fw-bold text-maroon mb-1">Monthly Grocery Combos</h1>
            <p className="small text-muted font-tamil mb-0">
              மாதாந்திர குடும்ப மளிகை பட்ஜெட் காம்போ தொகுப்புகள் — மொத்த விலையில்!
            </p>
          </div>
        </div>
      </div>

      {combosLoading ? (
        <div className="mullai-card p-5 text-center small text-muted">
          Loading monthly grocery combos...
        </div>
      ) : combos.length === 0 ? (
        <div className="mullai-card p-5 text-center">
          <Boxes size={36} className="text-maroon mb-2" />
          <h2 className="h6 fw-bold text-dark">No Monthly Combos Available Right Now</h2>
          <p className="small text-muted mb-3">
            You can browse individual wholesale groceries or upload your handwritten monthly list.
          </p>
          <Link to="/upload-list" className="btn btn-maroon btn-sm rounded-3 px-4 py-2 fw-bold">
            Upload Grocery List
          </Link>
        </div>
      ) : (
        <div className="row row-cols-1 row-cols-md-2 row-cols-lg-3 g-3">
          {combos.map((combo) => (
            <div key={combo.id} className="col">
              <MonthlyComboCard combo={combo} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

