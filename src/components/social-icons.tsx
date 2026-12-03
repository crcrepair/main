import { useId } from "react";

/**
 * Facebook, Instagram and TikTok drawn the way their app icons look on a
 * phone: a rounded square in the app's colours with its symbol in white.
 */

const tile = { x: 0, y: 0, width: 56, height: 56, rx: 12.6 };

export function FacebookIcon() {
  const id = useId();
  return (
    <svg viewBox="0 0 56 56" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-blue`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#19AFFF" />
          <stop offset="1" stopColor="#0062E0" />
        </linearGradient>
        <clipPath id={`${id}-tile`}>
          <rect {...tile} />
        </clipPath>
      </defs>
      <rect {...tile} fill={`url(#${id}-blue)`} />
      {/* The "f" runs off the bottom edge, as it does on the app icon. */}
      <path
        clipPath={`url(#${id}-tile)`}
        fill="#fff"
        d="M31.2 58V34.1h-6.9v-7.9h6.9v-6c0-6.8 4.1-10.6 10.3-10.6 3 0 6.1.5 6.1.5v6.7h-3.4c-3.4 0-4.5 2.1-4.5 4.3v5.1h7.6l-1.2 7.9h-6.4V58z"
        transform="translate(-6.5 0)"
      />
    </svg>
  );
}

export function InstagramIcon() {
  const id = useId();
  return (
    <svg viewBox="0 0 56 56" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`${id}-glow`} cx="0.3" cy="1.07" r="1.28">
          <stop offset="0" stopColor="#FDF497" />
          <stop offset="0.05" stopColor="#FDF497" />
          <stop offset="0.45" stopColor="#FD5949" />
          <stop offset="0.6" stopColor="#D6249F" />
          <stop offset="0.9" stopColor="#285AEB" />
        </radialGradient>
      </defs>
      <rect {...tile} fill={`url(#${id}-glow)`} />
      <g fill="none" stroke="#fff" strokeWidth="3.4">
        <rect x="13.2" y="13.2" width="29.6" height="29.6" rx="9" />
        <circle cx="28" cy="28" r="7.2" />
      </g>
      <circle cx="36.6" cy="19.4" r="2.1" fill="#fff" />
    </svg>
  );
}

const tiktokNote =
  "M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z";

export function TikTokIcon() {
  return (
    <svg viewBox="0 0 56 56" aria-hidden="true" focusable="false">
      <rect {...tile} fill="#010101" />
      {/* The note three times: turquoise and red peeking out behind white. */}
      <g transform="translate(13.6 13) scale(1.25)">
        <path d={tiktokNote} fill="#25F4EE" transform="translate(-1 -0.9)" />
        <path d={tiktokNote} fill="#FE2C55" transform="translate(1 0.9)" />
        <path d={tiktokNote} fill="#fff" />
      </g>
    </svg>
  );
}
