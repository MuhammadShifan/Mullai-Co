import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { StoreProvider } from './context/StoreContext';
import { CartProvider } from './context/CartContext';
import { AuthProvider } from './context/AuthContext';
import { AdminAuthProvider } from './context/AdminAuthContext';
import { DeliveryProvider } from './context/DeliveryContext';
import Navbar from './user-panel/components/Navbar';
import Footer from './user-panel/components/Footer';
import MobileBottomNav from './user-panel/components/MobileBottomNav';
import StickyCartBar from './user-panel/components/StickyCartBar';
import CartDrawer from './user-panel/components/CartDrawer';
import OtpLoginModal from './user-panel/components/OtpLoginModal';
import MullaiAssistant from './user-panel/components/MullaiAssistant';
import HomePage from './user-panel/pages/HomePage';
import MonthlyCombosPage from './user-panel/pages/MonthlyCombosPage';
import ProductsPage from './user-panel/pages/ProductsPage';
import ProductDetailPage from './user-panel/pages/ProductDetailPage';
import CartPage from './user-panel/pages/CartPage';
import CheckoutPage from './user-panel/pages/CheckoutPage';
import OrderConfirmationPage from './user-panel/pages/OrderConfirmationPage';
import MyOrdersPage from './user-panel/pages/MyOrdersPage';
import ProfilePage from './user-panel/pages/ProfilePage';
import ContactPage from './user-panel/pages/ContactPage';
import LegalPage from './user-panel/pages/LegalPage';
import AdminLayout from './admin-panel/AdminLayout';
import AdminLoginPage from './admin-panel/AdminLoginPage';
import AdminProtectedRoute from './admin-panel/AdminProtectedRoute';
import AdminDashboard from './admin-panel/AdminDashboard';
import AdminProductsPage from './admin-panel/AdminProductsPage';
import AdminUploadedListsPage from './admin-panel/AdminUploadedListsPage';
import AdminOrdersPage from './admin-panel/AdminOrdersPage';
import AdminCategoriesPage from './admin-panel/AdminCategoriesPage';
import AdminCombos from './admin-panel/AdminCombos';
import AdminPayments from './admin-panel/AdminPayments';
import AdminSecurityPage from './admin-panel/AdminSecurityPage';
import './App.css';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function UserPanelLayout() {
  return (
    <div className="min-vh-100 d-flex flex-column app-shell">
      <Navbar />
      <main className="flex-grow-1">
        <Outlet />
      </main>
      <Footer />
      <StickyCartBar />
      <MobileBottomNav />
      <CartDrawer />
      <OtpLoginModal />
      <MullaiAssistant />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AdminAuthProvider>
        <StoreProvider>
          <AuthProvider>
            <DeliveryProvider>
              <CartProvider>
                <ScrollToTop />
                <Routes>
                  {/* Admin Auth & Protected Admin Panel Routes */}
                  <Route path="/admin/login" element={<AdminLoginPage />} />
                  <Route
                    path="/admin"
                    element={
                      <AdminProtectedRoute>
                        <AdminLayout />
                      </AdminProtectedRoute>
                    }
                  >
                    <Route index element={<AdminDashboard />} />
                    <Route path="products" element={<AdminProductsPage />} />
                    <Route path="uploaded-lists" element={<AdminUploadedListsPage />} />
                    <Route path="orders" element={<AdminOrdersPage />} />
                    <Route path="payments" element={<AdminPayments />} />
                    <Route path="categories" element={<AdminCategoriesPage />} />
                    <Route path="combos" element={<AdminCombos />} />
                    <Route path="security" element={<AdminSecurityPage />} />
                  </Route>

                  {/* User Panel Routes */}
                  <Route element={<UserPanelLayout />}>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/monthly-combos" element={<MonthlyCombosPage />} />
                    <Route path="/combos" element={<MonthlyCombosPage />} />
                    <Route path="/products" element={<ProductsPage />} />
                    <Route path="/category/:slug" element={<ProductsPage />} />
                    <Route path="/product/:id" element={<ProductDetailPage />} />
                    <Route path="/cart" element={<CartPage />} />
                    <Route path="/checkout" element={<CheckoutPage />} />
                    <Route path="/order-confirmation/:orderId" element={<OrderConfirmationPage />} />
                    <Route path="/upload-list" element={<Navigate to="/" replace />} />
                    <Route path="/list-payment/:listId" element={<Navigate to="/" replace />} />
                    <Route path="/my-orders" element={<MyOrdersPage />} />
                    <Route path="/profile" element={<ProfilePage />} />
                    <Route path="/contact" element={<ContactPage />} />
                    <Route path="/privacy-policy" element={<LegalPage type="privacy" />} />
                    <Route path="/terms" element={<LegalPage type="terms" />} />
                    <Route path="/refund-policy" element={<LegalPage type="refund" />} />
                    <Route path="*" element={<HomePage />} />
                  </Route>
                </Routes>
              </CartProvider>
            </DeliveryProvider>
          </AuthProvider>
        </StoreProvider>
      </AdminAuthProvider>
    </BrowserRouter>
  );
}
