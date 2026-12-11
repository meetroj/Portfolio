import { useId, useLayoutEffect, useRef, useState } from 'react'
import { motion, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import './About.css'
import useMobileLayout from '../useMobileLayout'

type ThreadLayout = {
  width: number; height: number; path: string; tail: string; frontLoop: string
  loopRange: [number, number]
  start: { x: number; y: number }; end: { x: number; y: number }
  crossings: { x: number; y: number; width: number; height: number }[]
}

export default function About() {
  const sectionRef = useRef<HTMLElement>(null)
  const textRef = useRef<HTMLDivElement>(null)
  const clipId = useId().replace(/:/g, '')
  const [thread, setThread] = useState<ThreadLayout | null>(null)
  const mobile = useMobileLayout()
  const reducedMotion = useReducedMotion() || mobile
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end end'],
  })
  const drawProgress = useMotionValue(0)
  useMotionValueEvent(scrollYProgress, 'change', value => {
    // Keep the furthest drawn point for this page load, including when scrolling back.
    drawProgress.set(Math.max(drawProgress.get(), value))
  })
  const mainProgress = useTransform(drawProgress, [0, 0.8], [0, 1])
  const loopProgress = useTransform(mainProgress, thread?.loopRange ?? [0, 1], [0, 1])
  const loopOpacity = useTransform(loopProgress, [0, 0.001], [0, 1])
  const tailProgress = useTransform(drawProgress, [0.8, 0.92], [0, 1])
  const startOpacity = useTransform(drawProgress, [0, 0.015], [0, 1])
  const tailOpacity = useTransform(drawProgress, [0.8, 0.805], [0, 1])
  const endOpacity = useTransform(drawProgress, [0.915, 0.92], [0, 1])

  useLayoutEffect(() => {
    const text = textRef.current
    if (!text) return
    let active = true
    const measure = () => {
      if (!active) return
      const bounds = text.getBoundingClientRect()
      const context = document.createElement('canvas').getContext('2d')
      if (!context) return
      const glyph = (letter: string) => {
        const element = text.querySelector<HTMLElement>(`[data-thread-letter="${letter}"]`)!
        const rect = element.getBoundingClientRect()
        const style = getComputedStyle(element)
        context.font = `900 ${style.fontSize} ${style.fontFamily}`
        const metrics = context.measureText(letter)
        const baseline = element.querySelector('i')!.getBoundingClientRect().top - bounds.top
        return {
          x: rect.left - bounds.left - metrics.actualBoundingBoxLeft,
          y: baseline - metrics.actualBoundingBoxAscent,
          w: metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight,
          h: metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent,
        }
      }
      const i = glyph('I'), e = glyph('E'), s = glyph('S'), p = glyph('P'), n = glyph('N'), k = glyph('K')
      const gap = (p.y + p.h + k.y) / 2
      const start = { x: i.x + i.w * .7, y: i.y - i.h * .36 }
      const end = { x: k.x - k.w * .08, y: k.y + k.h * 1.48 }
      // Turn inside N's lower open space so the foreground stroke meets the
      // strand behind the letter in empty space, instead of ending on its ink.
      const loopCurve = `C${k.x + k.w * .65} ${k.y + k.h * 1.04} ${n.x + n.w * .18} ${k.y + k.h * 1.05} ${n.x + n.w * .32} ${k.y + k.h * .63}`
      const frontLoop = `M${k.x + k.w * .7} ${k.y + k.h * .51} ${loopCurve}`
      // One continuous cord. The second SVG exposes only the portions in front of the ink.
      const path = `M${start.x} ${start.y}
        C${i.x + i.w * 2} ${i.y - i.h * .2} ${e.x} ${e.y + e.h * .08} ${s.x + s.w * .58} ${s.y + s.h * .27}
        C${s.x + s.w * 1.26} ${s.y + s.h * .37} ${s.x + s.w * .52} ${s.y + s.h * .66} ${s.x + s.w * .2} ${s.y + s.h * .8}
        C${s.x - s.w * .4} ${s.y + s.h * 1.04} ${p.x + p.w * .68} ${p.y + p.h * .19} ${p.x + p.w * .3} ${p.y + p.h * .34}
        C${p.x - p.w * .48} ${p.y + p.h * .65} ${p.x - p.w * .38} ${gap} ${p.x + p.w * .55} ${gap}
        L${k.x - k.w * .2} ${gap}
        C${k.x + k.w * .64} ${gap} ${k.x + k.w * .83} ${k.y + k.h * .11} ${k.x + k.w * .7} ${k.y + k.h * .51}
        ${loopCurve}
        C${n.x + n.w * .35} ${k.y + k.h * .38} ${k.x + k.w * .16} ${k.y + k.h * .41} ${k.x + k.w * .16} ${k.y + k.h * .58}
        L${k.x + k.w * .16} ${k.y + k.h * 1.02}`
      const tail = `M${k.x + k.w * .16} ${k.y + k.h * 1.02}
        C${k.x + k.w * .1} ${k.y + k.h * 1.1} ${k.x + k.w * .25} ${k.y + k.h * 1.12} ${k.x + k.w * .1} ${k.y + k.h * 1.18}
        S${k.x + k.w * .13} ${k.y + k.h * 1.3} ${k.x + k.w * .01} ${k.y + k.h * 1.34}
        S${k.x + k.w * .02} ${k.y + k.h * 1.42} ${end.x} ${end.y}`
      // Draw the front arc directly: clipping a narrow ribbon shaved its stroke
      // and also exposed a small piece of the returning strand at the crossing.
      const length = (d: string) => {
        const probe = document.createElementNS('http://www.w3.org/2000/svg', 'path')
        probe.setAttribute('d', d)
        return probe.getTotalLength()
      }
      const totalLength = length(path)
      const loopStart = length(path.slice(0, path.indexOf(loopCurve))) / totalLength
      const loopRange: [number, number] = [loopStart, loopStart + length(frontLoop) / totalLength]
      setThread({ width: bounds.width, height: bounds.height, path, tail, frontLoop, loopRange, start, end, crossings: [
        { x: s.x + s.w * .18, y: s.y + s.h * .32, width: s.w * .94, height: s.h * .37 },
        { x: p.x - p.w * .6, y: p.y + p.h * .2, width: p.w * 1.2, height: p.h * .27 },
      ] })
    }
    const observer = new ResizeObserver(measure)
    observer.observe(text)
    // Font loading changes glyph widths without changing the full-width text wrapper.
    text.querySelectorAll('[data-thread-letter]').forEach(element => observer.observe(element))
    document.fonts.addEventListener('loadingdone', measure)
    document.fonts.ready.then(measure)
    measure()
    return () => {
      active = false
      observer.disconnect()
      document.fonts.removeEventListener('loadingdone', measure)
    }
  }, [])

  const letter = (value: string) => <span data-thread-letter={value}>{value}<i className="about-thread-baseline" /></span>

  const cord = (front: boolean) => thread && (
    <svg className={`about-thread${front ? ' about-thread-front' : ''}`} viewBox={`0 0 ${thread.width} ${thread.height}`} fill="none" aria-hidden="true">
      {front && <defs><clipPath id={clipId}>{thread.crossings.map((rect, index) => <rect key={index} {...rect} />)}</clipPath></defs>}
      {!front && <motion.circle cx={thread.start.x} cy={thread.start.y} r="4" fill="currentColor" style={{ opacity: reducedMotion ? 1 : startOpacity }} />}
      <motion.path d={thread.path} clipPath={front ? `url(#${clipId})` : undefined} initial={false}
        style={{ pathLength: reducedMotion ? 1 : mainProgress, opacity: reducedMotion ? 1 : startOpacity }} />
      {front && <motion.path d={thread.frontLoop} initial={false}
        style={{ pathLength: reducedMotion ? 1 : loopProgress, opacity: reducedMotion ? 1 : loopOpacity }} />}
      {!front && <>
        <motion.path d={thread.tail} initial={false} style={{ pathLength: reducedMotion ? 1 : tailProgress, opacity: reducedMotion ? 1 : tailOpacity }} />
        <motion.g style={{ opacity: reducedMotion ? 1 : endOpacity }}>
          <circle cx={thread.end.x} cy={thread.end.y} r="9" />
          <circle cx={thread.end.x} cy={thread.end.y} r="3" fill="currentColor" stroke="none" />
        </motion.g>
      </>}
    </svg>
  )

  return (
    <section ref={sectionRef} id="myself" className="about-statement" aria-labelledby="about-statement-heading">
      <div className="about-statement-stage">
      <div ref={textRef} className="about-statement-text">
        {cord(false)}
        <h2 id="about-statement-heading" className="about-statement-heading">
          <span>{letter('I')} d{letter('E')}{letter('S')}ign</span>
          <span>{letter('P')}roducts</span>
          <span>that thi{letter('N')}{letter('K')}.</span>
        </h2>
        {cord(true)}
      </div>

      <div className="about-statement-footer">
        <p>
          I design interfaces and build responsive websites and Android apps,
          with a focus on clear layouts, smooth interactions and everyday usability.
        </p>
      </div>
      </div>
    </section>
  )
}

