"use client";

import Image from "next/image";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { PhotoPlaceholder } from "@/components/photo-placeholder";
import type { GalleryPhoto } from "@/lib/gallery";

/**
 * A grid of photos. Choosing one opens it larger in a pop-up, with its
 * description, and arrows to move to the photo before or after it.
 */
export function Gallery({ photos }: { photos: GalleryPhoto[] }) {
  const [shown, setShown] = useState(0);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const photo = photos[shown];

  // Next.js keeps a page mounted, hidden, after a navigation.
  // Close the pop-up as that happens so it is not open on the way back.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    return () => dialog?.close();
  }, []);

  function open(index: number) {
    setShown(index);
    dialogRef.current?.showModal();
  }

  /** Moves to the next photo (1) or the one before (-1), going round at the ends. */
  function step(by: 1 | -1) {
    setShown((current) => (current + by + photos.length) % photos.length);
  }

  if (!photo) return null;

  return (
    <>
      <ul className="work-grid">
        {photos.map((item, index) => (
          <li key={item.id}>
            <button type="button" className="work-tile" onClick={() => open(index)}>
              {item.image ? (
                <Image
                  src={item.image}
                  alt=""
                  fill
                  sizes="(min-width: 56rem) 25vw, 50vw"
                  className="work-photo"
                />
              ) : (
                <PhotoPlaceholder />
              )}
              <span className="work-caption">
                <span className="sr-only">View larger: </span>
                {item.title}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        className="lightbox"
        aria-labelledby={titleId}
        // A click on the dimmed area around the pop-up lands on the dialog itself.
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") step(1);
          if (event.key === "ArrowLeft") step(-1);
        }}
      >
        <figure className="lightbox-figure">
          <div className="lightbox-photo">
            {photo.image ? (
              <Image src={photo.image} alt="" fill sizes="(min-width: 64rem) 60rem, 100vw" />
            ) : (
              <PhotoPlaceholder />
            )}

            <button type="button" className="lightbox-arrow lightbox-previous" onClick={() => step(-1)}>
              <span className="sr-only">Previous photo</span>
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M15 5l-7 7 7 7" />
              </svg>
            </button>
            <button type="button" className="lightbox-arrow lightbox-next" onClick={() => step(1)}>
              <span className="sr-only">Next photo</span>
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>

          <figcaption className="lightbox-caption" aria-live="polite">
            <p className="lightbox-count">
              {shown + 1} of {photos.length}
            </p>
            <p id={titleId} className="lightbox-title">
              {photo.title}
            </p>
            <p className="lightbox-text">{photo.description}</p>
          </figcaption>
        </figure>

        <button type="button" className="lightbox-close" onClick={() => dialogRef.current?.close()}>
          <span className="sr-only">Close</span>
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </dialog>
    </>
  );
}
