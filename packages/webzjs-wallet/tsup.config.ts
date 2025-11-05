import { defineConfig } from 'tsup';
import { inlineWorkersAndWasm } from '../../tools/inline-workers-wasm';
// @ts-ignore
import pkg from './package.json';

const globalName = 'WebZjsWallet';
const friendlyPackageName = 'WebZjs Wallet';

// Prevent double-binding in global scope
const footerRedefiningGlobal = `
if (typeof window !== 'undefined' && !window.${globalName}) {
  Object.defineProperty(window, '${globalName}', {
    value: ${globalName},
    enumerable: true,
    configurable: false,
  });
}
`;

export default defineConfig([
  // 1) ESM build (unbundled for tree-shaking)
  {
    entry: ['src/**/*.ts'],
    outDir: 'dist/esm',
    format: ['esm'],
    bundle: true,
    splitting: false,
    clean: true,
    keepNames: true,
    dts: false,
    sourcemap: true,
    minify: false,
    platform: 'browser',
    target: 'es2020',
    treeshake: true,
    loader: { '.wasm': 'dataurl' },
    banner: {
      js: `/* ${friendlyPackageName} - ESM (${pkg.name} v${pkg.version}) */\n` +
        `/* https://www.npmjs.com/package/${pkg.name}/v/${pkg.version} */`,
    },
    // ESM: Keep externals for downstream tree-shaking (no noExternal)
  },

  // 2) CJS build (unbundled for Node.js)
  {
    entry: ['src/**/*.ts'],
    outDir: 'dist/cjs',
    format: ['cjs'],
    outExtension: () => ({ js: '.cjs' }),
    bundle: true,
    splitting: false,
    clean: true,
    keepNames: true,
    dts: false,
    sourcemap: true,
    minify: false,
    platform: 'browser',
    target: 'es2020',
    treeshake: true,
    loader: { '.wasm': 'dataurl' },
    banner: {
      js: `/* ${friendlyPackageName} - CJS (${pkg.name} v${pkg.version}) */\n` +
        `/* https://www.npmjs.com/package/${pkg.name}/v/${pkg.version} */`,
    },
    // CJS: Also keep externals (no noExternal)
  },

  // 3) IIFE build for CDN/browser (bundled with WASM/worker inlining)
  {
    entry: { 'webzjs-wallet': 'src/cdn-entry.ts' },
    outDir: 'dist',
    format: ['iife'],
    globalName,
    bundle: true,
    splitting: false,
    clean: false, // Don't clean - ESM/CJS already there
    keepNames: true,
    dts: false,
    sourcemap: true,
    minify: true,
    platform: 'browser',
    target: 'es2020',
    treeshake: true,
    loader: { '.wasm': 'dataurl' },
    noExternal: ['*'], // True single-file bundle
    banner: {
      js: `/**
 * ${friendlyPackageName} - IIFE/UMD (${pkg.name} v${pkg.version})
 * @license MIT
 *
 * IMPORTANT: This library requires Cross-Origin Isolation for optimal performance.
 * Add these headers to your server:
 *   Cross-Origin-Opener-Policy: same-origin
 *   Cross-Origin-Embedder-Policy: require-corp
 *
 * Usage:
 *   await ${globalName}.initWasm();
 *   await ${globalName}.initThreadPool(4);
 *
 * This build includes inlined WASM and Web Workers for true single-file CDN usage.
 */`,
    },
    footer: {
      js: footerRedefiningGlobal,
    },
    esbuildPlugins: [inlineWorkersAndWasm()],
  },
]);
