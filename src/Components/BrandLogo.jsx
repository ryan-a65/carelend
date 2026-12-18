function BrandLogo({ size = 34 }) {
  return (
    <span className="d-inline-flex align-items-center gap-2">
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="careRose" x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#f472b6" />
            <stop offset="50%" stopColor="#ec4899" />
            <stop offset="100%" stopColor="#be185d" />
          </linearGradient>
        </defs>
        <path
          d="M24 3L41 10.5V23.5C41 33.8 33.7 41.8 24 45C14.3 41.8 7 33.8 7 23.5V10.5L24 3Z"
          fill="#fff1f2"
          stroke="url(#careRose)"
          strokeWidth="2.4"
        />
        <rect x="21" y="14" width="6" height="18" rx="1.8" fill="url(#careRose)" />
        <rect x="15" y="20" width="18" height="6" rx="1.8" fill="url(#careRose)" />
      </svg>
      <span className="d-flex flex-column lh-1">
        <span className="fw-bold text-dark tracking-wide" style={{ fontSize: "1.1rem", letterSpacing: "0.06em" }}>
          CARELEND
        </span>
        <span className="fw-bold" style={{ fontSize: "0.62rem", letterSpacing: "0.22em", color: "#be185d" }}>
          MEDICAL AID BANK
        </span>
      </span>
    </span>
  );
}

export default BrandLogo;
