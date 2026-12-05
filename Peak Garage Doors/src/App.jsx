import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router';
import Layout from './components/layout/Layout/Layout.jsx';
import HomePage from './pages/HomePage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

// These pages only download when someone opens them, so the home page stays fast
const WorkPage = lazy(() => import('./pages/WorkPage.jsx'));
const CardPage = lazy(() => import('./pages/CardPage.jsx'));
const AdminPage = lazy(() => import('./pages/AdminPage.jsx'));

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
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* Business cards sit outside Layout: no header or footer, so they look like a card */}
      <Route path="/card" element={<Suspense fallback={cardLoading}><CardPage /></Suspense>} />
      <Route path="/card/:slug" element={<Suspense fallback={cardLoading}><CardPage /></Suspense>} />

      {/* Admin: its own header, locked by Cloudflare Access */}
      <Route path="/admin" element={<Suspense fallback={null}><AdminPage /></Suspense>} />
    </Routes>
  );
}
