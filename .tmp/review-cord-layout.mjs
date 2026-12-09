import fs from 'node:fs/promises'
let source = await fs.readFile('.tmp/check-work-heading.mjs', 'utf8')
source = source.replaceAll('.work-heading', '.about-statement').replaceAll('.work-scroll-track', '.about-statement-text').replaceAll('work-heading-', 'about-cord-review-').replace("h.querySelector('span')", "h.querySelector('h2')")
await fs.writeFile('.tmp/run-cord-review.mjs', source)
await import('./run-cord-review.mjs')
