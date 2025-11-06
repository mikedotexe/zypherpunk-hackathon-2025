import type { Plugin } from 'esbuild'
import { buildSync } from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'

function toDataUrl(abs: string, mime: string): string {
  const b64 = fs.readFileSync(abs).toString('base64')
  return `data:${mime};base64,${b64}`
}
function escapeForTemplate(src: string): string {
  return src.replace(/`/g, '\\`').replace(/\${/g, '\\${')
}
function wasmUrlInlineSubPlugin(): Plugin {
  const WASM_RE = /new\s+URL\s*\(\s*['"]([^'"]+?\.wasm)['"]\s*,\s*import\.meta\.url\s*\)/g
  return {
    name: 'wasm-url-inline-sub',
    setup(build) {
      build.onLoad({ filter: /\.[cm]?[tj]s$/ }, async (args) => {
        let code = await fs.promises.readFile(args.path, 'utf8')
        const dir = path.dirname(args.path)
        let mutated = false
        code = code.replace(WASM_RE, (_m, rel) => {
          const abs = path.resolve(dir, rel)
          const dataUrl = toDataUrl(abs, 'application/wasm')
          mutated = true
          return `new URL("${dataUrl}")`
        })
        return mutated ? { contents: code, loader: 'js' } : null
      })
    },
  }
}
function bundleWorker(workerAbs: string): string {
  const out = buildSync({
    entryPoints: [workerAbs],
    bundle: true,
    format: 'esm',
    target: 'es2020',
    write: false,
    platform: 'browser',
    sourcemap: false,
    plugins: [wasmUrlInlineSubPlugin()],
  }).outputFiles?.[0]?.text
  if (!out) throw new Error(`Failed to bundle worker: ${workerAbs}`)
  return out
}
export function inlineWorkersAndWasm(): Plugin {
  const WASM_RE = /new\s+URL\s*\(\s*['"]([^'"]+?\.wasm)['"]\s*,\s*import\.meta\.url\s*\)/g
  const WORKER_RE =
    /new\s+Worker\s*\(\s*new\s+URL\s*\(\s*['"]([^'"]+?\.js)['"]\s*,\s*import\.meta\.url\s*\)\s*(,\s*\{[^)]*\})?\s*\)/g
  return {
    name: 'inline-workers-and-wasm',
    setup(build) {
      build.onLoad({ filter: /\.[cm]?[tj]sx?$/ }, async (args) => {
        let code = await fs.promises.readFile(args.path, 'utf8')
        const dir = path.dirname(args.path)
        let mutated = false
        code = code.replace(WASM_RE, (_m, rel) => {
          const abs = path.resolve(dir, rel)
          const dataUrl = toDataUrl(abs, 'application/wasm')
          mutated = true
          return `new URL("${dataUrl}")`
        })
        code = code.replace(WORKER_RE, (_m, rel, opts) => {
          const abs = path.resolve(dir, rel)
          const workerCode = bundleWorker(abs)
          const escaped = escapeForTemplate(workerCode)
          const options =
            opts && opts.trim().length ? opts.replace(/^\s*,/, ',') : ', { type: "module" }'
          mutated = true
          return `(()=>{const u=URL.createObjectURL(new Blob([\`${escaped}\`],{type:'text/javascript'}));return new Worker(u${options});})()`
        })
        return mutated ? { contents: code, loader: 'js' } : null
      })
    },
  }
}
