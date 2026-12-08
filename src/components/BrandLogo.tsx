import { useId } from 'react'

/** Frame and display the supplied artwork on dark surfaces without changing its file. */
export default function BrandLogo({ className = '', full = false }: { className?: string; full?: boolean }) {
  const filterId = useId()
  return (
    <svg
      className={`brand-logo ${className}`}
      viewBox={full ? '250 355 755 585' : '255 360 750 450'}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <filter id={filterId} colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  -0.2126 -0.7152 -0.0722 0 1" />
        </filter>
      </defs>
      <image href="/fonts/Meet%20Roj%20geometric%20MR%20logo.png" width="1254" height="1254" filter={`url(#${filterId})`} />
    </svg>
  )
}
