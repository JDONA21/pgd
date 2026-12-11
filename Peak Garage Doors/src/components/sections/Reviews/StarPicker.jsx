// Five tappable stars for the review form. Works with a keyboard too:
// they're radio buttons underneath, so arrow keys move between them.
export default function StarPicker({ value, onChange, disabled }) {
  return (
    <fieldset className="star-picker full" disabled={disabled}>
      <legend>Your rating</legend>
      <div className="star-picker-row">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className={n <= value ? 'on' : ''}>
            <input
              type="radio"
              name="stars"
              value={n}
              checked={value === n}
              onChange={() => onChange(n)}
              required
            />
            <span aria-hidden="true">★</span>
            <span className="star-sr-only">{n} star{n === 1 ? '' : 's'}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
