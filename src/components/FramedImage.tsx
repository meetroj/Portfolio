/**
 * One photograph in the work showcase: the chromatic-aberration rig plus the
 * camera-viewfinder corner brackets.
 *
 * The rig stacks three copies of the same image. The red and cyan copies sit
 * UNDER the clean base copy, screen-blended and colour-filtered — so they are
 * completely invisible while aligned, and smear out sideways as coloured trails
 * only when the driver (HeroReveal's velocity loop) offsets their `x`. The
 * faster the rig is currently moving, the further they trail; when the shot
 * settles, they converge back under the base and the image reads clean.
 *
 * The brackets are `.fi-bk` — hidden by default, popped in by the timeline the
 * moment the shot arrives, like a camera locking focus.
 *
 * Everything about WHERE the shot rests and HOW it travels lives in the `Shot`
 * config — this component never hard-codes animation.
 */
export type Shot = {
  src: string
  /** where the shot RESTS, as CSS offsets of the pinned viewport */
  rest: { left: string; top: string }
  width: string
  aspect: string
  /** where it flies in FROM, relative to the rest spot */
  from: { x: string; y: string; scale: number }
  /** optional thumbnail stage it passes through on the way (two-stage shots);
      `at` = fraction of the travel spent reaching this stage */
  mid?: { x: string; y: string; scale: number; at: number }
}

const CHANNEL =
  'pointer-events-none absolute inset-0 h-full w-full object-cover mix-blend-screen'

export default function FramedImage({ shot }: { shot: Shot }) {
  return (
    <div
      className="fi-rig absolute z-10 will-change-transform"
      style={{ left: shot.rest.left, top: shot.rest.top, width: shot.width }}
    >
      <div className="relative w-full" style={{ aspectRatio: shot.aspect }}>
        {/* RGB-split channels — invisible at rest, trailing colour while moving */}
        <img
          src={shot.src}
          alt=""
          aria-hidden="true"
          className={`fi-red ${CHANNEL}`}
          style={{ filter: 'sepia(1) saturate(6) hue-rotate(-50deg)', opacity: 0.7 }}
        />
        <img
          src={shot.src}
          alt=""
          aria-hidden="true"
          className={`fi-cyan ${CHANNEL}`}
          style={{ filter: 'sepia(1) saturate(6) hue-rotate(130deg)', opacity: 0.7 }}
        />
        <img
          src={shot.src}
          alt=""
          className="fi-base absolute inset-0 h-full w-full object-cover"
        />

        {/* viewfinder corners — timeline pops these as the shot locks into place */}
        <span className="fi-bk absolute -left-3 -top-3 h-5 w-5 border-l-2 border-t-2 border-cream" />
        <span className="fi-bk absolute -right-3 -top-3 h-5 w-5 border-r-2 border-t-2 border-cream" />
        <span className="fi-bk absolute -bottom-3 -left-3 h-5 w-5 border-b-2 border-l-2 border-cream" />
        <span className="fi-bk absolute -bottom-3 -right-3 h-5 w-5 border-b-2 border-r-2 border-cream" />
      </div>
    </div>
  )
}
