import { motion } from 'framer-motion'

/** Glossy black 4-point star with an iridescent edge — the hero accent shape. */
export function Star({ className = '' }: { className?: string }) {
  return (
    <motion.svg
      viewBox="0 0 100 100"
      className={className}
      initial={{ rotate: -20, scale: 0 }}
      animate={{ rotate: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 120, damping: 12, delay: 0.3 }}
      whileHover={{ rotate: 90, scale: 1.1 }}
    >
      <defs>
        <linearGradient id="iri" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#8b5cf6" />
          <stop offset="50%" stopColor="#22d3ee" />
          <stop offset="100%" stopColor="#f472b6" />
        </linearGradient>
      </defs>
      <path
        d="M50 2 C54 30 70 46 98 50 C70 54 54 70 50 98 C46 70 30 54 2 50 C30 46 46 30 50 2 Z"
        fill="url(#iri)"
        transform="translate(2 3)"
      />
      <path
        d="M50 2 C54 30 70 46 98 50 C70 54 54 70 50 98 C46 70 30 54 2 50 C30 46 46 30 50 2 Z"
        fill="#0d0d0d"
      />
    </motion.svg>
  )
}

/** Glossy black lightning bolt with iridescent edge. */
export function Bolt({ className = '' }: { className?: string }) {
  return (
    <motion.svg
      viewBox="0 0 100 100"
      className={className}
      initial={{ rotate: 20, scale: 0 }}
      animate={{ rotate: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 120, damping: 12, delay: 0.45 }}
      whileHover={{ rotate: -12, scale: 1.1 }}
    >
      <defs>
        <linearGradient id="iri2" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f472b6" />
          <stop offset="50%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#22d3ee" />
        </linearGradient>
      </defs>
      <path
        d="M58 4 L20 54 H46 L38 96 L82 40 H54 Z"
        fill="url(#iri2)"
        transform="translate(3 3)"
      />
      <path d="M58 4 L20 54 H46 L38 96 L82 40 H54 Z" fill="#0d0d0d" />
    </motion.svg>
  )
}
