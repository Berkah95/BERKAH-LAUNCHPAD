type BrandMarkProps = {
  className?: string;
  /** Unique gradient id so multiple marks on one page don't collide. */
  gradientId?: string;
};

/** Brand mark: geometric "B" monogram in the Berkah emerald/teal gradient. */
export default function BrandMark({
  className = "h-9 w-9",
  gradientId = "berkahGrad",
}: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient
          id={gradientId}
          x1="0"
          y1="0"
          x2="64"
          y2="64"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#0D9488" />
        </linearGradient>
      </defs>
      <rect
        x="4"
        y="4"
        width="56"
        height="56"
        rx="16"
        fill={`url(#${gradientId})`}
      />
      <path
        d="M21 17H34.5C39.7467 17 44 20.8056 44 25.5C44 28.431 42.3396 31.0155 39.8118 32.5C43.1642 33.9144 45.5 37.0785 45.5 40.75C45.5 45.8586 41.0228 50 35.5 50H21V17ZM28 23V29.5H33.5C35.7091 29.5 37.5 28.0449 37.5 26.25C37.5 24.4551 35.7091 23 33.5 23H28ZM28 35.5V44H34.5C37.2614 44 39.5 42.0972 39.5 39.75C39.5 37.4028 37.2614 35.5 34.5 35.5H28Z"
        fill="#FFFFFF"
      />
      <circle cx="48" cy="16" r="4" fill="#A7F3D0" />
    </svg>
  );
}