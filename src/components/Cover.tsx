import { useEffect } from 'react'
import { motion } from 'framer-motion'

const pop = {
  hidden: { opacity: 0, scale: 0.7, y: 10 },
  show: (i: number) => ({
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { delay: 0.5 + i * 0.12, duration: 0.5, ease: [0.16, 1, 0.3, 1] as const },
  }),
}

/** Editorial "PORTFOLIO" cover splash — shows first, then hands off to the loader. */
export default function Cover({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const t = window.setTimeout(onDone, 2800)
    return () => window.clearTimeout(t)
  }, [onDone])

  return (
    <motion.div
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      className="fixed inset-0 z-[110] flex flex-col items-center justify-center overflow-hidden bg-cream text-ink"
    >
      {/* faint grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage:
            'linear-gradient(#0d0d0d 1px, transparent 1px), linear-gradient(90deg, #0d0d0d 1px, transparent 1px)',
          backgroundSize: '44px 44px',
        }}
      />

      {/* handwritten signature + arrow */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.7 }}
        className="absolute left-1/2 top-[16%] -translate-x-1/2 text-center"
      >
        <span
          className="text-5xl md:text-7xl"
          style={{ fontFamily: "'Caveat', cursive" }}
        >
          Meet Røj
        </span>
        <svg viewBox="0 0 60 80" className="mx-auto mt-1 h-14 w-10 text-ink/70">
          <path
            d="M30 4 C 40 26, 20 40, 30 66"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path d="M22 56 L30 70 L40 58" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </motion.div>

      {/* PORTFOLIO wordmark */}
      <h1 className="relative text-center font-display font-black uppercase leading-[0.78] tracking-tight text-ink">
        <motion.span custom={0} variants={pop} initial="hidden" animate="show" className="block text-[26vw] md:text-[17vw]">
          Port
        </motion.span>
        <motion.span custom={1} variants={pop} initial="hidden" animate="show" className="block text-[26vw] md:text-[17vw]">
          folio
        </motion.span>
      </h1>

      {/* 2027 tag */}
      <motion.div
        custom={2}
        variants={pop}
        initial="hidden"
        animate="show"
        className="absolute right-[20%] top-[34%] rotate-6 rounded-md bg-accent px-3 py-1 font-mono text-sm font-semibold text-white shadow-lg md:right-[26%]"
      >
        2027
      </motion.div>

      {/* tilted sticky labels */}
      <motion.div
        custom={3}
        variants={pop}
        initial="hidden"
        animate="show"
        className="absolute left-[14%] top-[52%] -rotate-6 rounded-md border border-ink/15 bg-cream-2 px-4 py-2 font-mono text-xs shadow-lg"
      >
        React · Node
      </motion.div>
      <motion.div
        custom={4}
        variants={pop}
        initial="hidden"
        animate="show"
        className="absolute bottom-[20%] right-[16%] rotate-6 rounded-md border border-ink/15 bg-cream-2 px-4 py-2 font-mono text-xs shadow-lg"
      >
        MongoDB
      </motion.div>

      {/* footer label */}
      <div className="absolute inset-x-0 bottom-8 flex items-center justify-between px-6 font-mono text-[10px] uppercase tracking-[0.3em] text-ink/50 md:px-10">
        <span>MERN Developer</span>
        <span>© 2027</span>
      </div>
    </motion.div>
  )
}
