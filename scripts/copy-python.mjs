// Puts the Python engine (Pyodide) in public/ so the site serves it itself and needs no other server.
import { copyFileSync, existsSync, mkdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const from = join(root, 'node_modules', 'pyodide')
const to = join(root, 'public', 'pyodide')
const files = ['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']

mkdirSync(to, { recursive: true })
for (const file of files) {
  const source = join(from, file)
  const target = join(to, file)
  if (!existsSync(target) || statSync(target).size !== statSync(source).size) copyFileSync(source, target)
}
console.log('Python engine is ready in public/pyodide')
