import { defineConfig } from 'tsup'
import { inlineWorkersAndWasm } from '../../tools/inline-workers-wasm'
import pkg from './package.json' assert { type: 'json' }

const banner = `/* ${pkg.name} v${pkg.version} */`
const globalName = 'WebZjsWallet'
const footer = `try{Object.defineProperty(globalThis,'${globalName}',{value:${globalName},enumerable:true,configurable:false})}catch{}`

export default defineConfig([
  {
    entry: ['src/index.ts'],
    format: ['esm'],
    outDir: 'dist/esm',
    dts: false,
    splitting: false,
    bundle: true,
    clean: true,
    keepNames: true,
    sourcemap: true,
    minify: false,
    platform: 'browser',
    target: 'es2020',
    treeshake: true,
    loader: { '.wasm': 'dataurl' },
    banner: { js: `${banner} /* ESM */` }
  },
  {
    entry: ['src/index.ts'],
    format: ['cjs'],
    outDir: 'dist/cjs',
    outExtension: () => ({ js: '.cjs' }),
    dts: false,
    splitting: false,
    bundle: true,
    clean: true,
    keepNames: true,
    sourcemap: true,
    minify: false,
    platform: 'browser',
    target: 'es2020',
    treeshake: true,
    loader: { '.wasm': 'dataurl' },
    banner: { js: `${banner} /* CJS */` }
  },
  {
    entry: { 'webzjs-wallet.iife': 'src/cdn-entry.ts' },
    format: ['iife'],
    globalName,
    outDir: 'dist',
    outExtension: () => ({ js: '.js' }),
    dts: false,
    splitting: false,
    bundle: true,
    clean: false,
    keepNames: true,
    sourcemap: true,
    minify: true,
    platform: 'browser',
    target: 'es2020',
    treeshake: true,
    loader: { '.wasm': 'dataurl' },
    noExternal: ['*'],
    banner: { js: `${banner} /* IIFE */` },
    footer: { js: footer },
    esbuildPlugins: [inlineWorkersAndWasm()]
  }
])
