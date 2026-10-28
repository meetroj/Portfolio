/**
 * Letter-masking reveal, reusable for any headline string. Each character sits
 * inside its own overflow-hidden mask; the animation driver (GSAP timeline in
 * HeroReveal) pushes the `.rt-char` inners from yPercent 112 up to 0, so the
 * glyphs GROW out of the mask bottom-up — the rounded tops of the letterforms
 * resolve first, exactly the "arcs becoming letters" read of the reference.
 * This component is purely presentational: it renders the spans and classes,
 * and whoever owns the timeline animates them.
 */
export default function RevealText({
  text,
  className,
}: {
  text: string
  className?: string
}) {
  return (
    <span aria-label={text} className={`inline-flex whitespace-nowrap ${className ?? ''}`}>
      {text.split('').map((ch, i) =>
        ch === ' ' ? (
          <span key={i} className="inline-block" aria-hidden="true">
            &nbsp;
          </span>
        ) : (
          <span
            key={i}
            aria-hidden="true"
            className="rt-mask inline-block overflow-hidden pb-[0.04em] pt-[0.06em]"
          >
            <span className="rt-char inline-block will-change-transform">{ch}</span>
          </span>
        ),
      )}
    </span>
  )
}
