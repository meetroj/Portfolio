import { motion } from 'framer-motion'
import type { ReactNode } from 'react'

const icons: Record<string, ReactNode> = {
  github: (
    <path d="M12 2C6.48 2 2 6.58 2 12.25c0 4.53 2.87 8.37 6.84 9.73.5.09.68-.22.68-.49 0-.24-.01-.87-.01-1.71-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.49-1.11-1.49-.91-.64.07-.62.07-.62 1 .07 1.53 1.06 1.53 1.06.89 1.56 2.34 1.11 2.91.85.09-.66.35-1.11.63-1.37-2.22-.26-4.56-1.14-4.56-5.06 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.05a9.36 9.36 0 0 1 5 0c1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.93-2.34 4.79-4.57 5.05.36.32.68.94.68 1.9 0 1.37-.01 2.47-.01 2.81 0 .27.18.59.69.49A10.26 10.26 0 0 0 22 12.25C22 6.58 17.52 2 12 2Z" />
  ),
  linkedin: (
    <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9h4v12H3V9Zm6 0h3.8v1.7h.05c.53-1 1.83-2.05 3.77-2.05C20.5 8.65 22 10.5 22 14v7h-4v-6.2c0-1.48-.03-3.38-2.06-3.38-2.06 0-2.37 1.6-2.37 3.27V21H9V9Z" />
  ),
  x: (
    <path d="M18.9 2H22l-7.35 8.4L23 22h-6.8l-5.3-6.94L4.8 22H1.65l7.86-8.98L1 2h6.98l4.8 6.34L18.9 2Zm-1.2 18h1.7L7.4 3.75H5.6L17.7 20Z" />
  ),
  instagram: (
    <path d="M12 2c2.72 0 3.06.01 4.12.06 1.06.05 1.79.22 2.43.46.66.26 1.22.6 1.77 1.16.56.55.9 1.11 1.16 1.77.24.64.41 1.37.46 2.43.05 1.06.06 1.4.06 4.12s-.01 3.06-.06 4.12c-.05 1.06-.22 1.79-.46 2.43a4.9 4.9 0 0 1-1.16 1.77c-.55.56-1.11.9-1.77 1.16-.64.24-1.37.41-2.43.46-1.06.05-1.4.06-4.12.06s-3.06-.01-4.12-.06c-1.06-.05-1.79-.22-2.43-.46a4.9 4.9 0 0 1-1.77-1.16 4.9 4.9 0 0 1-1.16-1.77c-.24-.64-.41-1.37-.46-2.43C2.01 15.06 2 14.72 2 12s.01-3.06.06-4.12c.05-1.06.22-1.79.46-2.43.26-.66.6-1.22 1.16-1.77.55-.56 1.11-.9 1.77-1.16.64-.24 1.37-.41 2.43-.46C8.94 2.01 9.28 2 12 2Zm0 1.8c-2.67 0-2.99.01-4.04.06-.98.04-1.5.21-1.86.34-.46.18-.8.4-1.15.75-.35.35-.57.69-.75 1.15-.13.35-.3.88-.34 1.86-.05 1.05-.06 1.37-.06 4.04s.01 2.99.06 4.04c.04.98.21 1.5.34 1.86.18.46.4.8.75 1.15.35.35.69.57 1.15.75.35.13.88.3 1.86.34 1.05.05 1.37.06 4.04.06s2.99-.01 4.04-.06c.98-.04 1.5-.21 1.86-.34.46-.18.8-.4 1.15-.75.35-.35.57-.69.75-1.15.13-.35.3-.88.34-1.86.05-1.05.06-1.37.06-4.04s-.01-2.99-.06-4.04c-.04-.98-.21-1.5-.34-1.86a3.1 3.1 0 0 0-.75-1.15 3.1 3.1 0 0 0-1.15-.75c-.35-.13-.88-.3-1.86-.34-1.05-.05-1.37-.06-4.04-.06Zm0 3.06a5.14 5.14 0 1 1 0 10.28 5.14 5.14 0 0 1 0-10.28Zm0 1.8a3.34 3.34 0 1 0 0 6.68 3.34 3.34 0 0 0 0-6.68Zm5.34-2.06a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4Z" />
  ),
}

const socials = [
  { key: 'github', href: 'https://github.com' },
  { key: 'linkedin', href: 'https://linkedin.com' },
  { key: 'instagram', href: 'https://instagram.com' },
  { key: 'x', href: 'https://twitter.com' },
]

const rise = {
  hidden: { opacity: 0, y: 30 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.6, ease: [0.16, 1, 0.3, 1] as const },
  }),
}

export default function Contact() {
  return (
    <section
      id="contact"
      className="relative z-10 flex flex-col justify-start overflow-hidden bg-cream pb-2 text-ink"
    >
      {/* ── top row: socials · write-to ── */}
      <div className="grid grid-cols-1 gap-12 px-6 pt-24 md:grid-cols-2 md:px-10 md:pt-28">
        {/* socials */}
        <motion.div
          custom={0}
          variants={rise}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.5 }}
        >
          <p className="font-mono text-xs tracking-[0.25em] text-ink/60">
            STAY UP TO DATE
          </p>
          <div className="mt-4 flex gap-3">
            {socials.map(({ key, href }) => (
              <a
                key={key}
                href={href}
                target="_blank"
                rel="noreferrer"
                aria-label={key}
                className="grid h-11 w-11 place-items-center rounded-full bg-ink text-cream transition-transform hover:-translate-y-1"
              >
                <svg viewBox="0 0 24 24" fill="currentColor" className="h-4.5 w-4.5">
                  {icons[key]}
                </svg>
              </a>
            ))}
          </div>
        </motion.div>

        {/* write to */}
        <motion.div
          custom={1}
          variants={rise}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.5 }}
          className="md:pl-24"
        >
          <p className="font-mono text-xs tracking-[0.25em] text-ink/60">WRITE TO</p>
          <a
            href="mailto:meetroj441@gmail.com"
            className="group relative mt-3 inline-block font-display text-2xl font-medium md:text-4xl"
          >
            meetroj441@gmail.com
            <span className="absolute -bottom-1 left-0 h-px w-full origin-left scale-x-0 bg-ink transition-transform duration-300 ease-out group-hover:scale-x-100" />
          </a>

          <div className="mt-10 font-mono text-xs leading-relaxed text-ink/70">
            <p className="mb-2 font-semibold tracking-[0.2em] text-ink">INDORE, INDIA</p>
            <p>Available for freelance</p>
            <p>&amp; full-time work — remote.</p>
          </div>
        </motion.div>
      </div>

      {/* ── giant let's talk, bleeding off the bottom edge ── */}
      <motion.h2
        initial={{ opacity: 0, y: 90 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none mt-14 flex items-baseline justify-center leading-none md:mt-20"
      >
        <span className="font-display text-[19vw] font-black lowercase tracking-tight">
          let&rsquo;s
        </span>
        <span className="font-display text-[19vw] font-thin lowercase italic tracking-tight">
          talk
        </span>
      </motion.h2>
    </section>
  )
}
