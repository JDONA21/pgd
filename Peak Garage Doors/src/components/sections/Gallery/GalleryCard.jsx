import { categoryLabels, thumbSrc } from '../../../data/gallery.js';
import BeforeAfter from './BeforeAfter.jsx';

/**
 * One photo card: a before/after slider or a single photo, with its label and title.
 * `onOpen` opens the photo in the full-screen viewer.
 */
export default function GalleryCard({ item, onOpen, wide = false }) {
  const isBeforeAfter = item.category === 'before-after';

  return (
    <li className={`gallery-card${wide && isBeforeAfter ? ' wide' : ''}`}>
      {isBeforeAfter ? (
        <div className="gallery-media">
          <BeforeAfter item={item} />
          <button className="gallery-expand" onClick={onOpen} aria-label={`View larger: ${item.title}`}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
            </svg>
          </button>
        </div>
      ) : (
        <button className="gallery-media gallery-open" onClick={onOpen} aria-label={`View larger: ${item.title}`}>
          <img src={thumbSrc(item.image)} alt={item.title} loading="lazy" width="720" height="540" />
        </button>
      )}
      <div className="gallery-meta">
        <span className="gallery-badge">{categoryLabels[item.category]}</span>
        <h3>{item.title}</h3>
      </div>
    </li>
  );
}
