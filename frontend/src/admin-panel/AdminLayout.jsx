import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Boxes,
  ClipboardList,
  CreditCard,
  ExternalLink,
  FolderTree,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  ShoppingBag,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import { useAdminAuth } from '../context/AdminAuthContext';
import './AdminLayout.css';

const NAV_ITEMS = [
  { to: '/admin', label: 'Dashboard Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products Management', icon: Package },
  { to: '/admin/uploaded-lists', label: 'Customers Grocery Lists', icon: ClipboardList },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/admin/payments', label: 'Online Payments', icon: CreditCard },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree },
  { to: '/admin/combos', label: 'Monthly Grocery Combos', icon: Boxes },
  { to: '/admin/security', label: 'Change Password', icon: KeyRound },
];

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { uploadedLists, refreshUploadedLists } = useStore();
  const { fetchAllOrders } = useAuth();
  const { admin, adminLogout } = useAdminAuth();
  const navigate = useNavigate();

  const pendingListsCount = uploadedLists.filter((l) => l.status === 'New').length;

  useEffect(() => {
    refreshUploadedLists();
    fetchAllOrders();
  }, [refreshUploadedLists, fetchAllOrders]);

  const handleLogout = () => {
    adminLogout();
    navigate('/admin/login', { replace: true });
  };

  const SidebarContent = () => (
    <div className="d-flex flex-column h-100">
      <div className="p-4 border-bottom admin-sidebar-brand">
        <div className="d-flex align-items-center gap-2">
          <img
            src="/logo.png"
            alt="Mullai & Co Logo"
            className="admin-sidebar-logo flex-shrink-0"
          />
          <div className="min-w-0">
            <div className="fw-bold text-white lh-sm">Mullai &amp; Co</div>
            <div className="text-gold small font-tamil text-truncate">
              {admin?.email || 'Admin Portal'}
            </div>
          </div>
        </div>
      </div>

      <nav className="flex-grow-1 p-3 d-flex flex-column gap-1">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `admin-nav-link d-flex align-items-center justify-content-between px-3 py-2 rounded-3 text-decoration-none ${
                isActive ? 'is-active' : ''
              }`
            }
          >
            <span className="d-flex align-items-center gap-2">
              <item.icon size={17} />
              <span>{item.label}</span>
            </span>
            {item.to === '/admin/uploaded-lists' && pendingListsCount > 0 && (
              <span className="badge rounded-pill bg-gold text-maroon">{pendingListsCount}</span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-top admin-sidebar-footer d-flex flex-column gap-2">
        <Link
          to="/"
          className="btn btn-gold btn-sm w-100 rounded-3 py-2 d-flex align-items-center justify-content-center gap-2"
        >
          <ExternalLink size={15} />
          View Storefront
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="btn btn-sm w-100 rounded-3 py-2 d-flex align-items-center justify-content-center gap-2 admin-logout-btn"
        >
          <LogOut size={15} />
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="admin-shell d-flex min-vh-100">
      {/* Desktop Sidebar */}
      <aside className="d-none d-lg-block admin-sidebar flex-shrink-0">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="admin-mobile-overlay d-lg-none">
          <div className="admin-mobile-backdrop" onClick={() => setSidebarOpen(false)} />
          <aside className="admin-sidebar admin-mobile-drawer">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="btn btn-link text-white admin-mobile-close"
              aria-label="Close sidebar"
            >
              <X size={20} />
            </button>
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-grow-1 d-flex flex-column min-w-0">
        <header className="bg-white border-bottom px-3 px-md-4 py-3 d-flex align-items-center justify-content-between sticky-top admin-topbar">
          <div className="d-flex align-items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="btn btn-light border btn-sm d-lg-none p-2"
              aria-label="Open menu"
            >
              <Menu size={18} />
            </button>
            <div>
              <h1 className="h6 fw-bold text-maroon mb-0">Mullai &amp; Co Admin Panel</h1>
              <span className="text-muted admin-topbar-sub">
                Kollupettai Street, Keelavasal, Thanjavur - 613001
              </span>
            </div>
          </div>

          <Link
            to="/"
            className="btn btn-outline-maroon btn-sm rounded-3 px-3 py-2 d-inline-flex align-items-center gap-1"
          >
            <ExternalLink size={14} />
            <span className="d-none d-sm-inline">View Storefront</span>
          </Link>
        </header>

        <main className="flex-grow-1 p-3 p-md-4 admin-main-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
