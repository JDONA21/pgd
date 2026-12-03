import { useCallback, useState } from 'react';
import { galleryFilters, galleryItems, categoryLabels, thumbSrc } from '../../../data/gallery.js';
import BeforeAfter from './BeforeAfter.jsx';
import Lightbox from './Lightbox.jsx';
import './Gallery.css';

// How many photos show in each filter, e.g. { all: 27, install: 13, ... }
const counts = galleryItems.reduce(
  (acc, item) => ({ ...acc, [item.category]: (acc[item.category] || 0) + 1 }),
  { all: galleryItems.length },
);

export default function Gallery() {
  const [filter, setFilter] = useState('all');
  const [openIndex, setOpenIndex] = useState(null); // which photo is open in the lightbox

  const items = filter === 'all' ? galleryItems : galleryItems.filter((i) => i.category === filter);

  const chooseFilter = (id) => {
    setFilter(id);
    setOpenIndex(null);
  };

  const close = useCallback(() => setOpenIndex(null), []);
  const move = useCallback(
    (step) => setOpenIndex((i) => (i + step + items.length) % items.length),
    [items.length],
  );

  return (
    <section id="work" className="section dark gallery">
      <div className="container">
        <p className="eyebrow light">OUR WORK</p>
        <h2 className="section-title">Doors we&rsquo;ve installed</h2>
        <p className="gallery-intro">
          Replacements, custom doors and new construction across the Pikes Peak region, residential and commercial.
        </p>

        <div className="gallery-filters" aria-label="Filter photos">
          {galleryFilters.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`gallery-filter${filter === f.id ? ' active' : ''}`}
              aria-pressed={filter === f.id}
              onClick={() => chooseFilter(f.id)}
            >
              {f.label} <span className="gallery-filter-count">{counts[f.id]}</span>
            </button>
          ))}
        </div>

        <ul className="gallery-grid">
          {items.map((item, i) => {
            const isBeforeAfter = item.category === 'before-after';
            return (
              <li key={item.id} className={`gallery-card${isBeforeAfter ? ' wide' : ''}`}>
                {isBeforeAfter ? (
                  <div className="gallery-media">
                    <BeforeAfter item={item} />
                    <button className="gallery-expand" onClick={() => setOpenIndex(i)} aria-label={`View larger: ${item.title}`}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
                      </svg>
                    </button>
                  </div>
                ) : (
                  <button className="gallery-media gallery-open" onClick={() => setOpenIndex(i)} aria-label={`View larger: ${item.title}`}>
                    <img src={thumbSrc(item.image)} alt={item.title} loading="lazy" width="720" height="540" />
                  </button>
                )}
                <div className="gallery-meta">
                  <span className="gallery-badge">{categoryLabels[item.category]}</span>
                  <h3>{item.title}</h3>
                </div>
              </li>
            );
          })}
        </ul>

        <div className="gallery-cta">
          <p>Like what you see?</p>
          <a href="#estimate" className="btn btn-primary">Get a Free Estimate</a>
        </div>
      </div>

      {openIndex !== null && <Lightbox items={items} index={openIndex} onClose={close} onMove={move} />}
    </section>
  );
}
