/** Original per-game artwork (no trademarked logos). Unknown games fall back to a gamepad. */
const ART = {
  bgmi: (
    <>
      {/* parachute + crate drop */}
      <path d="M30 110C30 50 70 20 120 20s90 30 90 90q-22-18-45 0-22-18-45 0-22-18-45 0-22-18-45 0z" />
      <path d="M30 110L105 178M75 112L112 178M120 112V178M165 112L128 178M210 110L135 178" stroke="currentColor" strokeWidth="3" fill="none" />
      <rect x="102" y="178" width="36" height="36" />
      <path d="M102 196h36M120 178v36" stroke="#000" strokeOpacity=".35" strokeWidth="3" />
    </>
  ),
  free_fire: (
    <>
      {/* flame */}
      <path d="M120 14c20 44 72 62 72 126 0 52-34 84-72 84s-72-32-72-84c0-32 20-46 30-72 12 20 24 20 30 8 6-22 2-40 12-62z" />
      <path d="M120 120c10 24 38 36 38 70 0 24-16 36-38 36s-38-12-38-36c0-22 18-30 24-50 8 10 12 8 14-20z" fill="#000" fillOpacity=".28" />
    </>
  ),
  default: (
    <>
      <path d="M72 84h96c30 0 46 40 52 84 3 24-18 32-32 16l-18-26H70l-18 26c-14 16-35 8-32-16 6-44 22-84 52-84z" />
      <path d="M84 116v30M69 131h30" stroke="#000" strokeOpacity=".35" strokeWidth="8" />
      <circle cx="158" cy="122" r="8" fill="#000" fillOpacity=".35" />
      <circle cx="178" cy="140" r="8" fill="#000" fillOpacity=".35" />
    </>
  )
};

export default function GameArt({ id, className = '' }) {
  return (
    <svg viewBox="0 0 240 240" fill="currentColor" className={className} aria-hidden="true">
      {ART[id] || ART.default}
    </svg>
  );
}
