import { useEffect, useRef, useState, type CSSProperties } from 'react'
import BrandLogo from './BrandLogo'

const links = [
  { label: 'About', href: '#myself' },
  { label: 'Work', href: '#work' },
  { label: 'Skills', href: '#experience' },
  { label: 'Contact', href: '#contact' },
]

function LinkLetters({ label }: { label: string }) {
  return <span aria-hidden="true" className="header-link-letters">
    {Array.from(label).map((letter, index) => (
      <span className="header-letter-mask" key={index}>
        <span className="header-letter" style={{ '--letter-index': index, '--hover-delay': `${index * 35}ms` } as CSSProperties}>
          <span className="header-letter-roll">
            <span>{letter}</span>
            <span className="header-letter-copy">{letter}</span>
          </span>
        </span>
      </span>
    ))}
  </span>
}

export default function Navbar() {
  const [collapsed, setCollapsed] = useState(false)
  const [open, setOpen] = useState(false)
  const [nameVisible, setNameVisible] = useState(false)
  const lastScroll = useRef(0)

  useEffect(() => {
    lastScroll.current = window.scrollY
    let frame = 0
    const onScroll = () => {
      if (frame) return
      frame = requestAnimationFrame(() => {
        const y = Math.max(0, window.scrollY)
        const delta = y - lastScroll.current
        if (y < 60) setCollapsed(false)
        else if (Math.abs(delta) > 5) {
          setCollapsed(delta > 0)
          setOpen(false)
          setNameVisible(false)
        }
        if (Math.abs(delta) > 5 || y < 60) lastScroll.current = y
        frame = 0
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        setNameVisible(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const closeMenu = () => {
    setOpen(false)
    setNameVisible(false)
  }

  return (
    <header className={`site-header ${collapsed && !open ? 'is-collapsed' : ''} ${open ? 'is-open' : ''} ${nameVisible ? 'shows-name' : ''}`}>
      <div className="header-shell">
        <svg className="header-clip-definitions" width="0" height="0" aria-hidden="true">
          <defs>
            <clipPath id="header-glass-wide" clipPathUnits="objectBoundingBox">
              <path d="M0 0H1V.364H.867C.83 .364 .836 1 .7875 1H.2125C.164 1 .17 .364 .133 .364H0Z" />
            </clipPath>
            <clipPath id="header-glass-compact" clipPathUnits="objectBoundingBox">
              <path d="M0 0H1C.833 0 .833 1 .714 1H.286C.167 1 .167 0 0 0Z" />
            </clipPath>
          </defs>
        </svg>
        <div className="header-shape" aria-hidden="true" />
        <nav className="header-navigation" aria-label="Main navigation" id="main-navigation">
          <div className="header-links header-links-left">
            {links.slice(0, 2).map(link => <a key={link.href} href={link.href} aria-label={link.label} onClick={closeMenu}><LinkLetters label={link.label} /></a>)}
          </div>
          <a
            href="#home"
            className="header-wordmark"
            aria-label="Meet Roj — home"
            onMouseEnter={() => setNameVisible(true)}
            onMouseLeave={() => setNameVisible(false)}
            onFocus={() => setNameVisible(true)}
            onBlur={() => setNameVisible(false)}
            onClick={closeMenu}
          >
            <span className="wordmark-initials" aria-hidden="true"><BrandLogo /></span>
            <span className="wordmark-name" aria-hidden="true">Meet Roj</span>
          </a>
          <div className="header-links header-links-right">
            {links.slice(2).map(link => <a key={link.href} href={link.href} aria-label={link.label} onClick={closeMenu}><LinkLetters label={link.label} /></a>)}
          </div>
        </nav>
        <button
          className="header-menu-toggle"
          aria-label={open ? 'Close navigation' : 'Open navigation'}
          aria-expanded={open}
          aria-controls="main-navigation"
          onClick={() => setOpen(value => !value)}
        >
          <span /><span /><span />
        </button>
      </div>
    </header>
  )
}
