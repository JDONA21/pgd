import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { getDesigning, clearDesigning } from '../../../utils/designReturn.js';
import './DesignReturnPrompt.css';

/**
 * "Welcome back" bar. After a customer opens a manufacturer's door designer
 * (new tab), this shows when they switch back to our tab and sends them to the
 * estimate form's photo button.
 */
export default function DesignReturnPrompt() {
  const navigate = useNavigate();
  // Start from storage so it still shows after a page reload.
  const [brand, setBrand] = useState(getDesigning);
  const [shown, setShown] = useState(false);

  // "visibilitychange" fires when the customer switches tabs. When our tab is
  // visible again and they opened a designer, show the bar.
  useEffect(() => {
    const onReturn = () => {
      if (document.visibilityState !== 'visible') return;
      const opened = getDesigning();
      if (opened) {
        setBrand(opened);
        setShown(true);
      }
    };
    document.addEventListener('visibilitychange', onReturn);
    return () => document.removeEventListener('visibilitychange', onReturn);
  }, []);

  if (!brand || !shown) return null;

  const close = () => {
    clearDesigning();
    setShown(false);
  };

  const goToEstimate = () => {
    close();
    // state tells the photo picker to highlight its button
    navigate('/#estimate', { state: { addPhoto: true } });
  };

  return (
    <div className="design-return" role="status">
      <p>
        <strong>Found a door you like?</strong>{' '}
        <span>Add your {brand} screenshot to your free estimate.</span>
      </p>
      <div className="design-return-actions">
        <button type="button" className="btn btn-primary" onClick={goToEstimate}>
          Add screenshot
        </button>
        <button type="button" className="design-return-close" onClick={close} aria-label="Close">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
    </div>
  );
}
