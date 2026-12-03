import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router';
import Layout from './components/layout/Layout/Layout.jsx';
import HomePage from './pages/HomePage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

// The Our Work page only downloads when someone opens it, so the home page stays fast
const WorkPage = lazy(() => import('./pages/WorkPage.jsx'));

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
    </Routes>
  );
}
