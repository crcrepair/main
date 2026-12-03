/**
 * Holds the place of a photo that has not been added yet.
 * Built from spans so it can also sit inside a button.
 */
export function PhotoPlaceholder() {
  return (
    <span className="photo-placeholder">
      <span className="photo-placeholder-note">
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2.2l1.2-2h6.2l1.2 2h2.2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z" />
          <circle cx="12" cy="13" r="3.4" />
        </svg>
        Photo to come
      </span>
    </span>
  );
}
