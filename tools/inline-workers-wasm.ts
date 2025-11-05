/**
 * esbuild plugin for inlining WebAssembly and Web Workers into IIFE bundles
 *
 * This plugin enables true single-file CDN builds by:
 * 1. Converting .wasm files to data URLs (base64)
 * 2. Bundling worker scripts and inlining them as Blob URLs
 *
 * Usage in tsup.config.ts:
 *   esbuildPlugins: [inlineWorkersAndWasm()]
 *
 * @module inline-workers-wasm
 */

import type { Plugin } from 'esbuild'
import { buildSync } from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'

/**
 * Convert a file to a data URL for inline embedding
 */
function toDataUrl(abs: string, mime: string): string {
  const b64 = fs.readFileSync(abs).toString('base64')
  return `data:${mime};base64,${b64}`
}

/**
 * Escape string for safe embedding in template literals
 */
function escapeForTemplate(src: string): string {
  return src.replace(/`/g, '\\`').replace(/\${/g, '\\${')
}

/**
 * Sub-plugin for inlining WASM within worker bundles
 * Handles: new URL('*.wasm', import.meta.url)
 */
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

/**
 * Bundle a worker file with all dependencies and WASM inlined
 */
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

/**
 * Main plugin: inline both WASM and workers in application code
 *
 * Transforms:
 *   new URL('*.wasm', import.meta.url)
 *     -> new URL("data:application/wasm;base64,...")
 *
 *   new Worker(new URL('*.js', import.meta.url))
 *     -> new Worker(URL.createObjectURL(new Blob([bundledCode])))
 */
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

        // Inline .wasm URLs in application code
        code = code.replace(WASM_RE, (_m, rel) => {
          const abs = path.resolve(dir, rel)
          const dataUrl = toDataUrl(abs, 'application/wasm')
          mutated = true
          return `new URL("${dataUrl}")`
        })

        // Inline rayon/other workers into a Blob URL
        code = code.replace(WORKER_RE, (_m, rel, opts) => {
          const abs = path.resolve(dir, rel)
          const workerCode = bundleWorker(abs)
          const escaped = escapeForTemplate(workerCode)
          const options =
            opts && opts.trim().length ? opts.replace(/^\s*,/, ',') : ', { type: "module" }'
          mutated = true

          // Create worker from Blob URL (not revoked - safe for page lifetime)
          return `(()=>{const u=URL.createObjectURL(new Blob([\`${escaped}\`],{type:'text/javascript'}));return new Worker(u${options});})()`
        })

        return mutated ? { contents: code, loader: 'js' } : null
      })
    },
  }
}
