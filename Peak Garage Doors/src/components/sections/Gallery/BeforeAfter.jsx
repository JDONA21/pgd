import { useState } from 'react';
import { largeSrc, thumbSrc } from '../../../data/gallery.js';

/**
 * Before/after photo with a slider. Drag (or use arrow keys) to compare.
 * The "after" photo sits underneath; the "before" photo is clipped on top.
 */
export default function BeforeAfter({ item, large = false }) {
  const [split, setSplit] = useState(50);
  const src = large ? largeSrc : thumbSrc;

  return (
    <div className={`ba${large ? ' ba-large' : ''}`}>
      <img className="ba-img" src={src(item.after)} alt={`After: ${item.title}`} loading="lazy" />
      <img
        className="ba-img"
        src={src(item.before)}
        alt={`Before: ${item.title}`}
        loading="lazy"
        style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
      />
      <div className="ba-divider" style={{ left: `${split}%` }} aria-hidden="true">
        <span className="ba-handle">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 6l-6 6 6 6M15 6l6 6-6 6" />
          </svg>
        </span>
      </div>
      <span className="ba-tag ba-tag-before">Before</span>
      <span className="ba-tag ba-tag-after">After</span>
      <input
        className="ba-range"
        type="range"
        min="0"
        max="100"
        value={split}
        onChange={(e) => setSplit(Number(e.target.value))}
        aria-label={`Compare before and after: ${item.title}`}
      />
    </div>
  );
}
