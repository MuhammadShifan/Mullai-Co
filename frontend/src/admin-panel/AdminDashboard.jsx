import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  ClipboardList,
  Package,
  Plus,
  ShoppingBag,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import './AdminDashboard.css';

export default function AdminDashboard() {
  const { products, uploadedLists } = useStore();
  const { orders } = useAuth();

  const outOfStockCount = products.filter((p) => !p.inStock).length;
  const pendingListsCount = uploadedLists.filter((l) => l.status === 'New').length;

  const stats = [
    {
      icon: Package,
      label: 'Total Products',
      value: products.length,
      note: `${products.length - outOfStockCount} In Stock at Store`,
      tone: 'maroon',
      to: '/admin/products',
    },
    {
      icon: AlertTriangle,
      label: 'Low / Out of Stock',
      value: outOfStockCount,
      note: outOfStockCount === 0 ? 'All SKUs available' : 'Needs restock check',
      tone: outOfStockCount > 0 ? 'gold' : 'green',
      to: '/admin/products',
    },
    {
      icon: ClipboardList,
      label: 'Pending Customers Grocery Lists',
      value: pendingListsCount,
      note: `${uploadedLists.length} total lists received`,
      tone: 'green',
      to: '/admin/uploaded-lists',
    },
    {
      icon: ShoppingBag,
      label: 'Total Orders',
      value: orders.length,
      note: 'Online & Store Pickup',
      tone: 'maroon',
      to: '/admin/orders',
    },
  ];

  return (
    <div className="d-flex flex-column gap-4">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
        <div>
          <h2 className="h4 fw-bold text-maroon mb-1">Dashboard Overview</h2>
          <p className="small text-muted mb-0">
            Live summary of Mullai &amp; Co products, handwritten chitty requests, and orders.
          </p>
        </div>
        <Link
          to="/admin/products"
          className="btn btn-maroon btn-sm rounded-3 px-3 py-2 d-inline-flex align-items-center gap-1"
        >
          <Plus size={16} />
          Add / Manage Products
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="row g-3">
        {stats.map((stat) => (
          <div key={stat.label} className="col-12 col-sm-6 col-xl-3">
            <Link to={stat.to} className="text-decoration-none">
              <div className="mullai-card p-4 h-100 admin-stat-card">
                <div className={`admin-stat-icon tone-${stat.tone} mb-3`}>
                  <stat.icon size={20} />
                </div>
                <div className="small text-muted fw-semibold">{stat.label}</div>
                <div className="h3 fw-bold text-dark my-1">{stat.value}</div>
                <div className="admin-stat-note d-flex align-items-center justify-content-between">
                  <span>{stat.note}</span>
                  <ArrowRight size={14} className="text-maroon" />
                </div>
              </div>
            </Link>
          </div>
        ))}
      </div>

      {/* Recent Lists & Recent Orders */}
      <div className="row g-4">
        <div className="col-12 col-lg-6">
          <div className="mullai-card p-4 h-100">
            <div className="d-flex align-items-center justify-content-between mb-3">
              <h3 className="h6 fw-bold text-maroon mb-0">Recent Handwritten Lists</h3>
              <Link
                to="/admin/uploaded-lists"
                className="small fw-bold text-maroon text-decoration-none"
              >
                View All →
              </Link>
            </div>
            {uploadedLists.length === 0 ? (
              <p className="small text-muted mb-0">No grocery lists uploaded yet.</p>
            ) : (
              <div className="d-flex flex-column gap-2">
                {uploadedLists.slice(0, 4).map((list) => (
                  <div
                    key={list.id}
                    className="p-3 rounded-3 bg-light border d-flex align-items-center justify-content-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="small fw-bold text-dark text-truncate">
                        {list.customerName}
                      </div>
                      <div className="admin-stat-note">
                        #{list.id.slice(-6).toUpperCase()} • +91 {list.mobile}
                      </div>
                    </div>
                    <span className="badge rounded-pill bg-gold text-maroon">{list.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="col-12 col-lg-6">
          <div className="mullai-card p-4 h-100">
            <div className="d-flex align-items-center justify-content-between mb-3">
              <h3 className="h6 fw-bold text-maroon mb-0">Recent Orders</h3>
              <Link
                to="/admin/orders"
                className="small fw-bold text-maroon text-decoration-none"
              >
                View All →
              </Link>
            </div>
            {orders.length === 0 ? (
              <p className="small text-muted mb-0">No orders placed yet.</p>
            ) : (
              <div className="d-flex flex-column gap-2">
                {orders.slice(0, 4).map((ord) => (
                  <div
                    key={ord._id || ord.id}
                    className="p-3 rounded-3 bg-light border d-flex align-items-center justify-content-between gap-2"
                  >
                    <div>
                      <div className="small fw-bold text-dark">{ord.orderId}</div>
                      <div className="admin-stat-note">
                        {ord.customer?.fullName} • {ord.deliveryType}
                      </div>
                    </div>
                    <div className="text-end">
                      <div className="small fw-bold text-maroon">₹{ord.payableAmount}</div>
                      <span className="badge bg-leaf-green-light text-leaf-green">
                        {ord.orderStatus}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
