import { Link, useLocation } from 'react-router';
import { useEffect, useRef, useState } from 'react';
import { shrinkPhoto } from '../../../utils/shrinkPhoto.js';

const MAX_PHOTOS = 5;

/**
 * "Add photos" button with thumbnails and remove buttons.
 * `photos` is a list of { id, content, previewUrl }; `onChange` receives the new list.
 */
export default function PhotoPicker({ photos, onChange, disabled }) {
  const inputRef = useRef(null);
  const addButtonRef = useRef(null);
  const location = useLocation();
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');

  // Shared by the file picker and pasting: shrink each image and add it.
  const addFileList = async (files) => {
    if (files.length === 0) return;

    setError('');
    const room = MAX_PHOTOS - photos.length;
    if (files.length > room) setError(`You can add up to ${MAX_PHOTOS} photos.`);

    setWorking(true);
    const added = [];
    for (const file of files.slice(0, room)) {
      if (!file.type.startsWith('image/') && file.type !== '') continue;
      try {
        const shrunk = await shrinkPhoto(file);
        added.push({ id: crypto.randomUUID(), ...shrunk });
      } catch {
        setError("One photo couldn't be added. Try a different one.");
      }
    }
    setWorking(false);
    if (added.length) onChange([...photos, ...added]);
  };

  const addFiles = (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = ''; // let the same photo be picked again after removing it
    addFileList(files);
  };

  // Paste a screenshot (Ctrl+V / Cmd+V) on a computer. Only counts when the
  // paste happens inside the estimate section, or on the page itself while the
  // section is on screen, so pasting text into fields still works normally.
  useEffect(() => {
    const onPaste = (e) => {
      const files = Array.from(e.clipboardData?.files || []).filter((f) => f.type.startsWith('image/'));
      if (files.length === 0 || disabled || working || photos.length >= MAX_PHOTOS) return;

      const section = document.getElementById('estimate');
      if (!section) return;
      const inSection = section.contains(e.target);
      const box = section.getBoundingClientRect();
      const onScreen = box.top < window.innerHeight && box.bottom > 0;
      if (!inSection && !(e.target === document.body && onScreen)) return;

      e.preventDefault();
      addFileList(files);
    };
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  });

  // Sent here from the "Found a door you like?" bar: point at the photo button.
  // (Browsers only open the file picker on a direct tap, so we highlight it.)
  useEffect(() => {
    if (!location.state?.addPhoto) return;
    const button = addButtonRef.current;
    if (!button) return;
    button.focus({ preventScroll: true });
    button.classList.add('photo-add-highlight');
    const timer = setTimeout(() => button.classList.remove('photo-add-highlight'), 4000);
    return () => clearTimeout(timer);
  }, [location.key, location.state]);

  const remove = (id) => {
    const photo = photos.find((p) => p.id === id);
    if (photo) URL.revokeObjectURL(photo.previewUrl);
    onChange(photos.filter((p) => p.id !== id));
  };

  const full = photos.length >= MAX_PHOTOS;

  return (
    <div className="photo-picker full">
      <span className="photo-label">
        Photos <span className="muted">(optional, up to {MAX_PHOTOS})</span>
      </span>
      <span className="photo-hint muted">
        Made a door design? Add a screenshot of it here. <Link to="/#design">Try a designer</Link>
        <span className="photo-paste-hint"> On a computer you can also paste a screenshot (Ctrl+V).</span>
      </span>

      {photos.length > 0 && (
        <ul className="photo-grid">
          {photos.map((photo, i) => (
            <li key={photo.id} className="photo-thumb">
              <img src={photo.previewUrl} alt={`Photo ${i + 1}`} />
              <button
                type="button"
                className="photo-remove"
                onClick={() => remove(photo.id)}
                disabled={disabled}
                aria-label={`Remove photo ${i + 1}`}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={addFiles}
      />
      <button
        ref={addButtonRef}
        type="button"
        className="btn photo-add"
        onClick={() => inputRef.current?.click()}
        disabled={disabled || working || full}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 8a2 2 0 0 1 2-2h2l2-2h6l2 2h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <circle cx="12" cy="13" r="3.5" />
        </svg>
        {working ? 'Adding...' : full ? `${MAX_PHOTOS} photos added` : photos.length ? 'Add more photos' : 'Add photos'}
      </button>
      {error && <span className="photo-error" role="alert">{error}</span>}
    </div>
  );
}
