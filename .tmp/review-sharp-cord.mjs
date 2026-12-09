import fs from 'node:fs/promises'
let source = await fs.readFile('.tmp/check-pinned-cord.mjs', 'utf8')
source = source.replace('9227', '9231').replace('[[1920, 1000], [390, 844]]', '[[1920, 1000]]')
await fs.writeFile('.tmp/run-sharp-cord.mjs', source)
await import('./run-sharp-cord.mjs')
