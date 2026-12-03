import { useEffect, useRef } from 'react';
import { largeSrc } from '../../../data/gallery.js';
import BeforeAfter from './BeforeAfter.jsx';

/**
 * Full-screen photo viewer. Esc closes, left/right arrows move between photos.
 */
export default function Lightbox({ items, index, onClose, onMove }) {
  const item = items[index];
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

  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={item.title} onClick={onClose}>
      <button ref={closeRef} className="lightbox-btn lightbox-close" onClick={onClose} aria-label="Close">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
      <button className="lightbox-btn lightbox-prev" onClick={(e) => { stop(e); onMove(-1); }} aria-label="Previous photo">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M15 6l-6 6 6 6" />
        </svg>
      </button>

      <figure className="lightbox-figure" onClick={stop}>
        {item.category === 'before-after' ? (
          <BeforeAfter key={item.id} item={item} large />
        ) : (
          <img className="lightbox-img" src={largeSrc(item.image)} alt={item.title} />
        )}
        <figcaption className="lightbox-caption">
          <strong>{item.title}</strong>
          {item.caption && <span>{item.caption}</span>}
          <span className="lightbox-count">{index + 1} / {items.length}</span>
        </figcaption>
      </figure>

      <button className="lightbox-btn lightbox-next" onClick={(e) => { stop(e); onMove(1); }} aria-label="Next photo">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 6l6 6-6 6" />
        </svg>
      </button>
    </div>
  );
}
