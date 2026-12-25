/** Brand mark: a bold B monogram wrapped in a rising curve, in tosca/emerald. */
export default function BrandMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="brand-bg" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop stopColor="#34d399" />
          <stop offset="0.55" stopColor="#2dd4bf" />
          <stop offset="1" stopColor="#22d3ee" />
        </linearGradient>
        <linearGradient id="brand-ink" x1="0" y1="0" x2="0" y2="40" gradientUnits="userSpaceOnUse">
          <stop stopColor="#04120e" />
          <stop offset="1" stopColor="#06231c" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill="url(#brand-bg)" />
      <rect
        x="1.5"
        y="1.5"
        width="37"
        height="37"
        rx="9.5"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.35"
      />
      <path
        d="M14 10.5v19"
        fill="none"
        stroke="url(#brand-ink)"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M14 10.5h5.4a4.4 4.4 0 0 1 0 8.8h-5.4"
        fill="none"
        stroke="url(#brand-ink)"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14 20h6.8a4.8 4.8 0 0 1 0 9.6h-6.8"
        fill="none"
        stroke="url(#brand-ink)"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M23.5 28.5c6.5 0 10.5-5.5 10.5-14"
        fill="none"
        stroke="#ecfdf5"
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity="0.95"
      />
      <circle cx="34" cy="13.5" r="2.1" fill="#ecfdf5" />
    </svg>
  );
}