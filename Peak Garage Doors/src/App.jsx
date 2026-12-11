import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router';
import Layout from './components/layout/Layout/Layout.jsx';
import HomePage from './pages/HomePage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

// These pages only download when someone opens them, so the home page stays fast
const WorkPage = lazy(() => import('./pages/WorkPage.jsx'));
const CardPage = lazy(() => import('./pages/CardPage.jsx'));
const PayPage = lazy(() => import('./pages/PayPage.jsx'));
const ReviewPage = lazy(() => import('./pages/ReviewPage.jsx'));
const BillingPage = lazy(() => import('./pages/admin/BillingPage.jsx'));
const InvoicePage = lazy(() => import('./pages/admin/InvoicePage.jsx'));
const WarrantiesPage = lazy(() => import('./pages/admin/WarrantiesPage.jsx'));
const WarrantyPage = lazy(() => import('./pages/admin/WarrantyPage.jsx'));
const ReviewQrPage = lazy(() => import('./pages/admin/ReviewQrPage.jsx'));
const ServicePage = lazy(() => import('./pages/ServicePage.jsx'));
const AdminPage = lazy(() => import('./pages/AdminPage.jsx'));
const EstimatesPage = lazy(() => import('./pages/admin/EstimatesPage.jsx'));
const QuotesPage = lazy(() => import('./pages/admin/QuotesPage.jsx'));
const QuotePage = lazy(() => import('./pages/admin/QuotePage.jsx'));
const SchedulePage = lazy(() => import('./pages/admin/SchedulePage.jsx'));
const JobPage = lazy(() => import('./pages/admin/JobPage.jsx'));
const OrderPage = lazy(() => import('./pages/admin/OrderPage.jsx'));
const PricesPage = lazy(() => import('./pages/admin/PricesPage.jsx'));
const ReviewsPage = lazy(() => import('./pages/admin/ReviewsPage.jsx'));

// Shown for a moment while a page above downloads
const cardLoading = <div style={{ background: 'var(--navy)', minHeight: '100vh' }} />;

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route
          path="/our-work"
          element={
            <Suspense fallback={<div className="section dark" />}>
              <WorkPage />
            </Suspense>
          }
        />
        {/* One page per service: /services/spring-replacement, /services/box-truck-doors... */}
        <Route
          path="/services/:slug"
          element={
            <Suspense fallback={<div className="section" />}>
              <ServicePage />
            </Suspense>
          }
        />
        {/* A customer paying a quote's deposit (link from the quote email or the QR) */}
        <Route
          path="/pay/:token"
          element={
            <Suspense fallback={<div className="section" />}>
              <PayPage />
            </Suspense>
          }
        />
        <Route path="/review" element={<Suspense fallback={null}><ReviewPage /></Suspense>} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* Business cards sit outside Layout: no header or footer, so they look like a card */}
      <Route path="/card" element={<Suspense fallback={cardLoading}><CardPage /></Suspense>} />
      <Route path="/card/:slug" element={<Suspense fallback={cardLoading}><CardPage /></Suspense>} />

      {/* Admin: its own header, locked by Cloudflare Access (/admin and /admin/*) */}
      <Route path="/admin" element={<Suspense fallback={null}><AdminPage /></Suspense>}>
        <Route index element={<Suspense fallback={null}><EstimatesPage /></Suspense>} />
        <Route path="quotes" element={<Suspense fallback={null}><QuotesPage /></Suspense>} />
        <Route path="quotes/new" element={<Suspense fallback={null}><QuotePage /></Suspense>} />
        <Route path="quotes/:id" element={<Suspense fallback={null}><QuotePage /></Suspense>} />
        <Route path="quotes/:id/invoice" element={<Suspense fallback={null}><InvoicePage /></Suspense>} />
        <Route path="schedule" element={<Suspense fallback={null}><SchedulePage /></Suspense>} />
        <Route path="schedule/new" element={<Suspense fallback={null}><JobPage /></Suspense>} />
        <Route path="schedule/:id" element={<Suspense fallback={null}><JobPage /></Suspense>} />
        <Route path="schedule/orders/new" element={<Suspense fallback={null}><OrderPage /></Suspense>} />
        <Route path="schedule/orders/:id" element={<Suspense fallback={null}><OrderPage /></Suspense>} />
        <Route path="review-qr" element={<Suspense fallback={null}><ReviewQrPage /></Suspense>} />
        <Route path="invoices" element={<Suspense fallback={null}><BillingPage type="invoices" key="invoices" /></Suspense>} />
        <Route path="receipts" element={<Suspense fallback={null}><BillingPage type="receipts" key="receipts" /></Suspense>} />
        <Route path="warranties" element={<Suspense fallback={null}><WarrantiesPage /></Suspense>} />
        <Route path="warranties/:id" element={<Suspense fallback={null}><WarrantyPage /></Suspense>} />
        <Route path="prices" element={<Suspense fallback={null}><PricesPage /></Suspense>} />
        <Route path="reviews" element={<Suspense fallback={null}><ReviewsPage /></Suspense>} />
      </Route>
    </Routes>
  );
}
