import { useEffect, useRef, useState, type CSSProperties } from 'react'
import BrandLogo from './BrandLogo'
import { motion, useReducedMotion } from 'framer-motion'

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
  const [hovered, setHovered] = useState(false)
  const [nameVisible, setNameVisible] = useState(false)
  const lastScroll = useRef(0)
  const reducedMotion = useReducedMotion()
  const [viewportWidth, setViewportWidth] = useState(() => window.innerWidth)
  const compact = collapsed && !open && !hovered
  const desktop = viewportWidth >= 768
  const capWidth = desktop ? Math.min(420, viewportWidth) / viewportWidth : 1
  const left = (1 - capWidth) / 2
  const right = 1 - left
  const bottom = desktop ? 52 / 76 : 1
  const compactPath = `M${left} 0H${right}V0H${right}C${right - capWidth * .167} 0 ${right - capWidth * .167} ${bottom} ${right - capWidth * .286} ${bottom}H${left + capWidth * .286}C${left + capWidth * .167} ${bottom} ${left + capWidth * .167} 0 ${left} 0H${left}Z`
  const expandedPath = 'M0 0H1V.364H.867C.83 .364 .836 1 .7875 1H.2125C.164 1 .17 .364 .133 .364H0Z'

  useEffect(() => {
    const resize = () => setViewportWidth(window.innerWidth)
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [])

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
        setHovered(false)
        setOpen(false)
        setNameVisible(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const closeMenu = () => {
    setHovered(false)
    setOpen(false)
    setNameVisible(false)
  }

  return (
    <header className={`site-header ${compact ? 'is-collapsed' : ''} ${open ? 'is-open' : ''} ${open || nameVisible ? 'shows-name' : ''}`}>
      <div
        className="header-shell"
        onPointerEnter={(event) => {
          if (event.pointerType === 'mouse' && window.matchMedia('(min-width: 768px) and (hover: hover)').matches) setHovered(true)
        }}
        onPointerLeave={() => { setHovered(false); setNameVisible(false) }}
      >
        <svg className="header-clip-definitions" width="0" height="0" aria-hidden="true">
          <defs>
            <clipPath id="header-glass" clipPathUnits="objectBoundingBox">
              <motion.path
                initial={false}
                animate={{ d: compact ? compactPath : expandedPath }}
                transition={{ duration: reducedMotion ? 0 : 0.55, ease: [0.22, 1, 0.36, 1] }}
              />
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
            aria-label="Meet Roj home"
            onMouseEnter={() => setNameVisible(true)}
            onMouseLeave={() => setNameVisible(false)}
            onFocus={() => setNameVisible(true)}
            onBlur={() => setNameVisible(false)}
            onClick={closeMenu}
          >
            <span className="wordmark-initials" aria-hidden="true"><BrandLogo /></span>
            <span className="wordmark-name" aria-hidden="true">Meet Røj</span>
          </a>
          <div className="header-links header-links-right">
            {links.slice(2).map(link => <a key={link.href} href={link.href} aria-label={link.label} onClick={closeMenu}><LinkLetters label={link.label} /></a>)}
          </div>
        </nav>
        <button
          className="header-menu-toggle"
          aria-label={open ? 'Close navigation' : 'Open navigation'}
          aria-expanded={open || hovered}
          aria-controls="main-navigation"
          onClick={() => setOpen(value => !value)}
        >
          <span /><span /><span />
        </button>
      </div>
    </header>
  )
}
