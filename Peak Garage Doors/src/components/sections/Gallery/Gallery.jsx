import { useCallback, useState } from 'react';
import { Link } from 'react-router';
import { galleryFilters, galleryItems } from '../../../data/gallery.js';
import GalleryCard from './GalleryCard.jsx';
import Lightbox from './Lightbox.jsx';
import './Gallery.css';

// How many photos show in each filter, e.g. { all: 28, install: 13, ... }
const counts = galleryItems.reduce(
  (acc, item) => ({ ...acc, [item.category]: (acc[item.category] || 0) + 1 }),
  { all: galleryItems.length },
);

/** The full photo gallery with filters, used on the Our Work page. */
export default function Gallery() {
  const [filter, setFilter] = useState('all');
  const [openIndex, setOpenIndex] = useState(null); // which photo is open in the viewer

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
    <section className="section dark gallery">
      <div className="container">
        <p className="eyebrow light">OUR WORK</p>
        <h1 className="section-title">Doors we&rsquo;ve installed</h1>
        <p className="gallery-intro">
          Replacements, custom doors, new construction and commercial work across the Pikes Peak region.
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
          {items.map((item, i) => (
            <GalleryCard key={item.id} item={item} wide onOpen={() => setOpenIndex(i)} />
          ))}
        </ul>

        <div className="gallery-cta">
          <p>Like what you see?</p>
          <Link to="/#estimate" className="btn btn-primary">Get a Free Estimate</Link>
        </div>
      </div>

      {openIndex !== null && <Lightbox items={items} index={openIndex} onClose={close} onMove={move} />}
    </section>
  );
}
