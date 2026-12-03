import { useCallback, useState } from 'react';
import { Link } from 'react-router';
import { featuredItems, galleryItems } from '../../../data/gallery.js';
import GalleryCard from './GalleryCard.jsx';
import Lightbox from './Lightbox.jsx';
import './Gallery.css';

/** Home page teaser: 3 featured photos and a link to the full Our Work page. */
export default function WorkPreview() {
  const [openIndex, setOpenIndex] = useState(null);

  const close = useCallback(() => setOpenIndex(null), []);
  const move = useCallback(
    (step) => setOpenIndex((i) => (i + step + featuredItems.length) % featuredItems.length),
    [],
  );

  return (
    <section id="work" className="section dark gallery">
      <div className="container">
        <p className="eyebrow light">OUR WORK</p>
        <h2 className="section-title">Doors we&rsquo;ve installed</h2>
        <p className="gallery-intro">A few recent jobs, from home garages to commercial shops.</p>

        <ul className="gallery-grid preview">
          {featuredItems.map((item, i) => (
            <GalleryCard key={item.id} item={item} onOpen={() => setOpenIndex(i)} />
          ))}
        </ul>

        <div className="gallery-cta">
          <Link to="/our-work" className="btn btn-primary">See All {galleryItems.length} Photos</Link>
        </div>
      </div>

      {openIndex !== null && <Lightbox items={featuredItems} index={openIndex} onClose={close} onMove={move} />}
    </section>
  );
}
