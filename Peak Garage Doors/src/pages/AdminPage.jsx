import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router';
import { getMe } from '../services/admin.js';
import '../components/admin/Admin.css';

// Admin area (/admin/...): the frame around every admin screen.
// Cloudflare Access signs people in before this page even loads; the backend
// checks again on every request. This page holds no data of its own.
// The screen inside (estimates, quotes...) shows in <Outlet />, like the site's Layout.
export default function AdminPage() {
  const [email, setEmail] = useState('');
  const [blocked, setBlocked] = useState(null); // { message, status } when not allowed in

  useEffect(() => {
    let current = true;
    getMe()
      .then((me) => current && setEmail(me.email))
      .catch((err) => {
        if (current && (err.status === 401 || err.status === 403)) {
          setBlocked({ message: err.message, status: err.status });
        }
      });
    return () => {
      current = false;
    };
  }, []);

  // Keep the admin pages out of search engines, and give the tab its own title
  useEffect(() => {
    const homeTitle = document.title;
    document.title = 'Admin | Peak Garage Doors';
    const robots = document.createElement('meta');
    robots.name = 'robots';
    robots.content = 'noindex, nofollow';
    document.head.appendChild(robots);

    // "Add to Home Screen" on a phone: the navy Peak icon, named "Peak Admin"
    const icon = document.querySelector('link[rel="apple-touch-icon"]');
    const homeIcon = icon?.getAttribute('href');
    icon?.setAttribute('href', '/admin-icon.png');
    const appTitle = document.createElement('meta');
    appTitle.name = 'apple-mobile-web-app-title';
    appTitle.content = 'Peak Admin';
    document.head.appendChild(appTitle);

    return () => {
      document.title = homeTitle;
      robots.remove();
      if (homeIcon) icon?.setAttribute('href', homeIcon);
      appTitle.remove();
    };
  }, []);

  return (
    <div className="admin-page">
      <header className="admin-header">
        <div className="admin-wrap admin-header-inner">
          <Link to="/" className="admin-brand">
            <img src="/logo-white.webp" alt="Peak Garage Doors" width="113" height="48" />
            <span>Admin</span>
          </Link>
          {email && (
            <div className="admin-user">
              <span>Signed in as <strong>{email}</strong></span>
              {/* Cloudflare Access's sign-out address */}
              <a href="/cdn-cgi/access/logout">Sign out</a>
            </div>
          )}
        </div>
        {!blocked && (
          <nav className="admin-wrap admin-nav" aria-label="Admin">
            {/* `end` keeps Estimates from looking active on /admin/quotes */}
            <NavLink to="/admin" end>Estimates</NavLink>
            <NavLink to="/admin/quotes">Quotes</NavLink>
            <NavLink to="/admin/invoices">Invoices</NavLink>
            <NavLink to="/admin/receipts">Receipts</NavLink>
            <NavLink to="/admin/warranties">Warranties</NavLink>
            <NavLink to="/admin/schedule">Schedule</NavLink>
            <NavLink to="/admin/prices">Prices</NavLink>
            <NavLink to="/admin/reviews">Reviews</NavLink>
          </nav>
        )}
      </header>

      <main className="admin-wrap admin-main">
        {blocked ? (
          <div className="admin-blocked">
            <h1>{blocked.status === 403 ? 'No access' : 'Please sign in'}</h1>
            <p>{blocked.message}</p>
            <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>Reload</button>
          </div>
        ) : (
          <Outlet />
        )}
      </main>
    </div>
  );
}
