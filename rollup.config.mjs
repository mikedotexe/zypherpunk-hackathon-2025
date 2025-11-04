import { defineConfig } from 'rollup';
import typescript from '@rollup/plugin-typescript';
import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import wasm from '@rollup/plugin-wasm';
import webWorkerLoader from 'rollup-plugin-web-worker-loader';
import { terser } from 'rollup-plugin-terser';
import path from 'path';

const BUILD_MODE = process.env.BUILD || 'all';
const isProduction = process.env.NODE_ENV === 'production';

/**
 * Create Rollup configuration for a package
 * @param {string} packageName - Name of the package (e.g., 'webzjs-wallet')
 * @param {Object} options - Additional configuration options
 */
function createPackageConfig(packageName, options = {}) {
  const packageDir = path.join('packages', packageName);
  const configs = [];

  // Common plugins for all builds
  const commonPlugins = [
    resolve({
      browser: true,
      preferBuiltins: false,
    }),
    commonjs(),
    typescript({
      tsconfig: path.join(packageDir, 'tsconfig.json'),
      declaration: false,
      declarationDir: undefined,
    }),
  ];

  // ESM Build (default for wasm-pack --target web)
  if (BUILD_MODE === 'all' || BUILD_MODE === 'esm') {
    configs.push({
      input: path.join(packageDir, 'src/index.ts'),
      output: {
        file: path.join(packageDir, 'dist/index.esm.js'),
        format: 'esm',
        sourcemap: true,
      },
      plugins: [
        ...commonPlugins,
        wasm({
          // For ESM, wasm files can be kept external or inlined
          // Default behavior: inline small files, emit large ones
          maxFileSize: 10 * 1024 * 1024, // 10MB threshold
        }),
        webWorkerLoader({
          targetPlatform: 'browser',
          inline: false, // Emit worker files for ESM
          preserveSource: true,
        }),
      ],
      external: options.external || [],
    });
  }

  // CJS Build (CommonJS for Node.js)
  if (BUILD_MODE === 'all' || BUILD_MODE === 'cdn' || BUILD_MODE === 'cjs') {
    configs.push({
      input: path.join(packageDir, 'src/cdn-entry.ts'),
      output: {
        file: path.join(packageDir, 'dist/index.cjs'),
        format: 'cjs',
        sourcemap: true,
        exports: 'named',
      },
      plugins: [
        ...commonPlugins,
        wasm({
          // Inline all wasm for CJS to create single-file bundle
          maxFileSize: 0, // 0 means inline everything
        }),
        webWorkerLoader({
          targetPlatform: 'browser',
          inline: true, // Inline workers as base64 for single-file CJS
          preserveSource: false,
        }),
      ],
      external: options.external || [],
    });
  }

  // IIFE Build (for CDN usage via <script> tag)
  if (BUILD_MODE === 'all' || BUILD_MODE === 'cdn' || BUILD_MODE === 'iife') {
    configs.push({
      input: path.join(packageDir, 'src/cdn-entry.ts'),
      output: {
        file: path.join(packageDir, `dist/${packageName}.iife.js`),
        format: 'iife',
        name: options.globalName || packageName.replace(/-([a-z])/g, (_, c) => c.toUpperCase()),
        sourcemap: true,
        // Add banner with usage instructions
        banner: `/**
 * ${options.description || packageName}
 * @license MIT
 * @version ${options.version || '0.1.0'}
 *
 * IMPORTANT: This library requires Cross-Origin Isolation for optimal performance.
 * Add these headers to your server:
 *   Cross-Origin-Opener-Policy: same-origin
 *   Cross-Origin-Embedder-Policy: require-corp
 *
 * Usage:
 *   await ${options.globalName}.initWasm();
 *   await ${options.globalName}.initThreadPool(4);
 */`,
      },
      plugins: [
        ...commonPlugins,
        wasm({
          // Inline all wasm files as base64 for true single-file IIFE
          maxFileSize: 0,
          fileName: '[name][extname]',
          publicPath: '', // Empty path for inline
        }),
        webWorkerLoader({
          targetPlatform: 'browser',
          inline: true, // Critical: inline workers as Blob URLs
          preserveSource: false,
          pattern: /worker\.(js|ts)$/,
          extensions: ['.js', '.ts'],
          sourcemap: true,
        }),
        // Minify in production
        isProduction && terser({
          compress: {
            passes: 2,
            unsafe: true,
          },
          mangle: {
            safari10: true,
          },
          format: {
            comments: /^!/,
          },
        }),
      ].filter(Boolean),
    });

    // Also create a minified version explicitly
    configs.push({
      input: path.join(packageDir, 'src/cdn-entry.ts'),
      output: {
        file: path.join(packageDir, `dist/${packageName}.iife.min.js`),
        format: 'iife',
        name: options.globalName || packageName.replace(/-([a-z])/g, (_, c) => c.toUpperCase()),
        sourcemap: true,
        banner: `/*! ${packageName} v${options.version || '0.1.0'} | MIT License */`,
      },
      plugins: [
        ...commonPlugins,
        wasm({ maxFileSize: 0 }),
        webWorkerLoader({
          targetPlatform: 'browser',
          inline: true,
          preserveSource: false,
        }),
        terser({
          compress: {
            passes: 3,
            pure_funcs: ['console.log', 'console.debug'],
          },
          mangle: true,
          format: {
            comments: /^!/,
          },
        }),
      ],
    });
  }

  return configs;
}

// Export configuration for all packages
export default defineConfig([
  // WebZjs Wallet Package
  ...createPackageConfig('webzjs-wallet', {
    globalName: 'WebZjsWallet',
    description: 'Zcash JavaScript Wallet Library',
    version: '0.1.0',
  }),

  // WebZjs Keys Package
  ...createPackageConfig('webzjs-keys', {
    globalName: 'WebZjsKeys',
    description: 'Zcash Key Management Library',
    version: '0.1.0',
  }),
]);
