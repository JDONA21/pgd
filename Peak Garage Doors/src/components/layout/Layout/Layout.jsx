import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router';
import Header from '../Header/Header.jsx';
import Footer from '../Footer/Footer.jsx';
import MobileCallBar from '../MobileCallBar/MobileCallBar.jsx';
import DesignReturnPrompt from '../DesignReturnPrompt/DesignReturnPrompt.jsx';

/**
 * Pieces that appear on every page. <Outlet /> is where the current page goes.
 */
export default function Layout() {
  const { pathname, hash, key } = useLocation();

  // React Router doesn't scroll for you: jump to #section links (like /#estimate),
  // otherwise start each new page at the top.
  useEffect(() => {
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView();
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [pathname, hash, key]); // key changes on every click, so the same link works twice

  return (
    <>
      <Header />
      <main>
        <Outlet />
      </main>
      <Footer />
      <MobileCallBar />
      <DesignReturnPrompt />
    </>
  );
}
