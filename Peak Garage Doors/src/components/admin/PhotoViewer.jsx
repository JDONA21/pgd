import { useEffect, useRef } from 'react';

/**
 * Full-screen photo viewer for the admin page.
 * Esc or tapping outside closes it; arrows (or the left/right keys) move between photos.
 */
export default function PhotoViewer({ photos, index, onClose, onMove }) {
  const closeRef = useRef(null);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onMove(1);
      if (e.key === 'ArrowLeft') onMove(-1);
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden'; // stop the page scrolling behind it
    closeRef.current?.focus();
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose, onMove]);

  const stop = (e) => e.stopPropagation();
  const many = photos.length > 1;

  return (
    <div className="admin-viewer" role="dialog" aria-modal="true" aria-label="Customer photo" onClick={onClose}>
      <button ref={closeRef} type="button" className="admin-viewer-btn admin-viewer-close" onClick={onClose} aria-label="Close">×</button>
      {many && (
        <button type="button" className="admin-viewer-btn admin-viewer-prev" onClick={(e) => { stop(e); onMove(-1); }} aria-label="Previous photo">‹</button>
      )}
      <figure className="admin-viewer-figure" onClick={stop}>
        <img src={photos[index]} alt={`Customer photo ${index + 1}`} />
        {many && <figcaption>{index + 1} / {photos.length}</figcaption>}
      </figure>
      {many && (
        <button type="button" className="admin-viewer-btn admin-viewer-next" onClick={(e) => { stop(e); onMove(1); }} aria-label="Next photo">›</button>
      )}
    </div>
  );
}
