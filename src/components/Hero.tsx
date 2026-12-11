import { motion } from 'framer-motion'
import { Star, Bolt } from './Shapes'
import hero from '../assets/hero.png'

const word = {
  hidden: { y: '110%' },
  show: (i: number) => ({
    y: 0,
    transition: { delay: 0.15 + i * 0.12, duration: 0.7, ease: [0.16, 1, 0.3, 1] as const },
  }),
}

export default function Hero() {
  return (
    <section
      id="home"
      className="relative flex min-h-screen flex-col items-center justify-center px-6 pt-28 pb-12"
    >
      {/* accent shapes */}
      <Star className="absolute top-[28%] left-[6%] h-14 w-14 md:h-20 md:w-20" />
      <Bolt className="absolute top-[55%] right-[6%] h-16 w-16 md:h-24 md:w-24" />

      <h1 className="display text-center text-[16vw] leading-[0.85] md:text-[14vw] lg:text-[13vw]">
        <span className="block overflow-hidden">
          <motion.span custom={0} variants={word} initial="hidden" animate="show" className="block">
            Designer
          </motion.span>
        </span>
        <span className="block overflow-hidden">
          <motion.span custom={1} variants={word} initial="hidden" animate="show" className="block">
            Developer
          </motion.span>
        </span>
      </h1>

      {/* grayscale portrait */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.6, duration: 0.6 }}
        className="mt-8 h-40 w-36 overflow-hidden rounded-2xl bg-ink md:h-52 md:w-44"
      >
        <img
          src={hero}
          alt="Portrait"
          className="h-full w-full object-cover grayscale"
        />
      </motion.div>

      {/* footer strip */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.9 }}
        className="pointer-events-none absolute inset-x-0 bottom-6 flex items-end justify-between px-6 md:px-10"
      >
        <span className="display text-4xl md:text-6xl">©2026</span>
        <span className="text-xs font-semibold tracking-widest text-muted md:text-sm">
          /CREATING SINCE 2020
        </span>
      </motion.div>
    </section>
  )
}
