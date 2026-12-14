export function BrandMark({ size = 28 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      style={{ flexShrink: 0, display: 'block' }}
    >
      <rect width="32" height="32" rx="8" fill="#18181B" />
      <circle cx="16" cy="16" r="9.5" stroke="#52525B" strokeWidth="1.5" />
      <path
        d="M16 6.5A9.5 9.5 0 0 1 25.5 16"
        stroke="#14B8A6"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M16 10.5V13.5M16 18.5V21.5M10.5 16H13.5M18.5 16H21.5"
        stroke="#FAFAFA"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="16" cy="16" r="2.25" fill="#14B8A6" />
    </svg>
  );
}

export default function BrandLogo({ size = 28, showText = true }) {
  return (
    <span className="brand-mark">
      <BrandMark size={size} />
      {showText && <span>GeoAssist</span>}
    </span>
  );
}
