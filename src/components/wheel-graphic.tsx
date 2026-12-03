import { useId } from "react";

/**
 * Decorative twin-spoke alloy wheel, drawn in SVG so it stays sharp at any size.
 */
export function WheelGraphic() {
  const spokeAngles = [0, 72, 144, 216, 288];
  // The wheel appears more than once on a page, so each copy names its own
  // gradients and shapes.
  const id = useId();

  return (
    <svg viewBox="0 0 800 800" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-wheel-spoke`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#5E6670" />
          <stop offset="0.45" stopColor="#C4C9D1" />
          <stop offset="1" stopColor="#727A85" />
        </linearGradient>
        <linearGradient id={`${id}-wheel-lip`} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#D4D8DE" />
          <stop offset="0.5" stopColor="#6A727D" />
          <stop offset="1" stopColor="#B9BEC7" />
        </linearGradient>
        <radialGradient id={`${id}-wheel-barrel`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#0D0F12" />
          <stop offset="0.75" stopColor="#191D23" />
          <stop offset="1" stopColor="#262B33" />
        </radialGradient>
        <g id={`${id}-wheel-spoke-pair`}>
          <path d="M377 338 L391 97 L410 100 L401 340 Z" fill={`url(#${id}-wheel-spoke)`} transform="rotate(-10 400 400)" />
          <path d="M399 340 L390 100 L409 97 L423 338 Z" fill={`url(#${id}-wheel-spoke)`} transform="rotate(10 400 400)" />
        </g>
      </defs>

      {/* Tyre */}
      <circle cx="400" cy="400" r="396" fill="#0B0D10" />
      <circle cx="400" cy="400" r="380" fill="none" stroke="#1B1F26" strokeWidth="2" />
      <circle cx="400" cy="400" r="356" fill="none" stroke="#1B1F26" strokeWidth="2" />

      {/* Barrel and spokes */}
      <circle cx="400" cy="400" r="318" fill={`url(#${id}-wheel-barrel)`} />
      {spokeAngles.map((angle) => (
        <use key={angle} href={`#${id}-wheel-spoke-pair`} transform={`rotate(${angle} 400 400)`} />
      ))}

      {/* Rim lip, drawn over the spoke ends */}
      <circle cx="400" cy="400" r="306" fill="none" stroke={`url(#${id}-wheel-lip)`} strokeWidth="20" />
      <circle cx="400" cy="400" r="295" fill="none" stroke="#0D0F12" strokeWidth="2.5" />
      <circle cx="400" cy="400" r="317" fill="none" stroke="#0D0F12" strokeWidth="2" />

      {/* Hub, wheel bolts and centre cap */}
      <circle cx="400" cy="400" r="84" fill="#737B86" />
      <circle cx="400" cy="400" r="84" fill="none" stroke="#C4C9D1" strokeWidth="3" />
      <g fill="#0D0F12">
        <circle cx="400" cy="340" r="9" />
        <circle cx="457" cy="381.5" r="9" />
        <circle cx="435.3" cy="448.5" r="9" />
        <circle cx="364.7" cy="448.5" r="9" />
        <circle cx="343" cy="381.5" r="9" />
      </g>
      <circle cx="400" cy="400" r="34" fill="#15181D" />
      <circle cx="400" cy="400" r="34" fill="none" stroke="#FFD21F" strokeWidth="4" />
    </svg>
  );
}
