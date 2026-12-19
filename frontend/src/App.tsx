import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { VestraProvider } from './context/VestraContext';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { ProductsPage } from './pages/ProductsPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ShopStorefrontPage } from './pages/ShopStorefrontPage';
import { ShopsDirectoryPage } from './pages/ShopsDirectoryPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { OrderDetailPage, OrdersPage } from './pages/OrdersPage';
import { NotificationsPage, WishlistPage } from './pages/WishlistNotificationsPage';
import { ProfilePage } from './pages/ProfilePage';
import { MessagesPage } from './pages/MessagesPage';
import { FashionAssistantPage } from './pages/FashionAssistantPage';
import {
  LoginPage,
  RegisterCustomerPage,
  SellerApplicationStatusPage,
  SellerRegisterPage,
} from './pages/AuthPages';
import {
  SellerAnalyticsPage,
  SellerDashboardPage,
  SellerInventoryPage,
  SellerMessagesPage,
  SellerOrdersPage,
  SellerProductFormPage,
  SellerProductsPage,
  SellerPromotionsPage,
  SellerStoreSettingsPage,
} from './pages/SellerPortal';
import {
  AdminAnalyticsPage,
  AdminApplicationDetailPage,
  AdminApplicationsPage,
  AdminAuditLogsPage,
  AdminCategoriesPage,
  AdminDashboardPage,
  AdminOrdersPage,
  AdminProductsPage,
  AdminReportsPage,
  AdminSettingsPage,
  AdminShopsPage,
  AdminUsersPage,
} from './pages/AdminPortal';

const WithLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Layout>{children}</Layout>
);

export default function App() {
  return (
    <VestraProvider>
      <BrowserRouter>
        <Routes>
          {/* Public & Customer Marketplace Routes */}
          <Route path="/" element={<WithLayout><HomePage /></WithLayout>} />
          <Route path="/login" element={<WithLayout><LoginPage /></WithLayout>} />
          <Route path="/register" element={<WithLayout><RegisterCustomerPage /></WithLayout>} />
          <Route path="/seller/register" element={<WithLayout><SellerRegisterPage /></WithLayout>} />
          <Route path="/seller/application-status" element={<WithLayout><SellerApplicationStatusPage /></WithLayout>} />
          <Route path="/products" element={<WithLayout><ProductsPage /></WithLayout>} />
          <Route path="/products/:productId" element={<WithLayout><ProductDetailPage /></WithLayout>} />
          <Route path="/shops" element={<WithLayout><ShopsDirectoryPage /></WithLayout>} />
          <Route path="/shop/:shopSlug" element={<WithLayout><ShopStorefrontPage /></WithLayout>} />
          <Route path="/categories/:categorySlug" element={<WithLayout><ProductsPage /></WithLayout>} />
          <Route path="/cart" element={<WithLayout><CartPage /></WithLayout>} />
          <Route path="/checkout" element={<WithLayout><CheckoutPage /></WithLayout>} />
          <Route path="/orders" element={<WithLayout><OrdersPage /></WithLayout>} />
          <Route path="/orders/:orderId" element={<WithLayout><OrderDetailPage /></WithLayout>} />
          <Route path="/wishlist" element={<WithLayout><WishlistPage /></WithLayout>} />
          <Route path="/profile" element={<WithLayout><ProfilePage /></WithLayout>} />
          <Route path="/messages" element={<WithLayout><MessagesPage /></WithLayout>} />
          <Route path="/fashion-assistant" element={<WithLayout><FashionAssistantPage /></WithLayout>} />
          <Route path="/notifications" element={<WithLayout><NotificationsPage /></WithLayout>} />

          {/* Seller Portal Routes */}
          <Route path="/seller/dashboard" element={<SellerDashboardPage />} />
          <Route path="/seller/analytics" element={<SellerAnalyticsPage />} />
          <Route path="/seller/products" element={<SellerProductsPage />} />
          <Route path="/seller/products/new" element={<SellerProductFormPage />} />
          <Route path="/seller/products/:productId/edit" element={<SellerProductFormPage />} />
          <Route path="/seller/orders" element={<SellerOrdersPage />} />
          <Route path="/seller/inventory" element={<SellerInventoryPage />} />
          <Route path="/seller/promotions" element={<SellerPromotionsPage />} />
          <Route path="/seller/messages" element={<SellerMessagesPage />} />
          <Route path="/seller/store-settings" element={<SellerStoreSettingsPage />} />

          {/* Admin Portal Routes */}
          <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
          <Route path="/admin/applications" element={<AdminApplicationsPage />} />
          <Route path="/admin/applications/:applicationId" element={<AdminApplicationDetailPage />} />
          <Route path="/admin/users" element={<AdminUsersPage />} />
          <Route path="/admin/shops" element={<AdminShopsPage />} />
          <Route path="/admin/products" element={<AdminProductsPage />} />
          <Route path="/admin/orders" element={<AdminOrdersPage />} />
          <Route path="/admin/categories" element={<AdminCategoriesPage />} />
          <Route path="/admin/analytics" element={<AdminAnalyticsPage />} />
          <Route path="/admin/reports" element={<AdminReportsPage />} />
          <Route path="/admin/disputes" element={<AdminReportsPage />} />
          <Route path="/admin/audit-logs" element={<AdminAuditLogsPage />} />
          <Route path="/admin/settings" element={<AdminSettingsPage />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </VestraProvider>
  );
}
