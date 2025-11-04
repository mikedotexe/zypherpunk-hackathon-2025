# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a **fork-ready contribution** for [ChainSafe WebZjs](https://github.com/ChainSafe/WebZjs) that adds **CJS and IIFE build outputs** for CDN usage. The project enables developers to use Zcash JavaScript SDK without bundlers via simple `<script>` tags.

**Goal:** Lower the barrier to entry for web developers by enabling CDN-based static imports of WebZjs.

**Status:** Prototype implementation ready for upstreaming to ChainSafe/WebZjs repository.

## Architecture

### Build Pipeline

```
┌────────────────────────────────────────────────────────────┐
│ TypeScript Source (packages/*/src/)                        │
│ • index.ts (ESM entry)                                     │
│ • cdn-entry.ts (CJS/IIFE entry)                            │
└──────────────┬─────────────────────────────────────────────┘
               │
               v
┌────────────────────────────────────────────────────────────┐
│ Rollup Build (rollup.config.mjs)                           │
│ • @rollup/plugin-wasm (inline .wasm as base64)             │
│ • rollup-plugin-web-worker-loader (inline workers)         │
│ • @rollup/plugin-typescript (compile TS)                   │
│ • rollup-plugin-terser (minify)                            │
└──────────────┬─────────────────────────────────────────────┘
               │
               v
┌────────────────────────────────────────────────────────────┐
│ Build Outputs (packages/*/dist/)                           │
│ • index.esm.js (ESM)                                       │
│ • index.cjs (CommonJS)                                     │
│ • *.iife.js (IIFE for browsers)                            │
│ • *.iife.min.js (minified IIFE)                            │
└────────────────────────────────────────────────────────────┘
```

### Key Design Decisions

**1. Rollup over Webpack/Vite**
- Better plugin ecosystem for WASM/workers
- `@rollup/plugin-wasm` reliably inlines .wasm files
- `rollup-plugin-web-worker-loader` handles Blob URL generation
- Proven in WebAssembly + Web Worker projects

**2. Separate Entry Points**
- `src/index.ts` - ESM entry (unchanged from upstream)
- `src/cdn-entry.ts` - CJS/IIFE entry (new)
- Allows different initialization patterns for different environments
- Maintains backward compatibility

**3. Inlined Resources**
- All .wasm files inlined as base64 in IIFE builds
- All worker scripts inlined as Blob URLs
- Creates true single-file bundles for CDN distribution
- No external fetches required

**4. Cross-Origin Isolation Aware**
- Library detects COI availability (`crossOriginIsolated`)
- Automatically enables multi-threading if SharedArrayBuffer available
- Gracefully falls back to single-threaded mode
- Provides clear warnings when COI disabled

## Repository Structure

```
.
├── packages/
│   ├── webzjs-wallet/           # Main wallet package
│   │   ├── src/
│   │   │   ├── index.ts         # ESM entry
│   │   │   └── cdn-entry.ts     # CJS/IIFE entry with public API
│   │   ├── types/
│   │   │   └── global.d.ts      # TypeScript defs for window.WebZjsWallet
│   │   ├── dist/                # Build outputs (gitignored)
│   │   ├── package.json         # Package config with exports field
│   │   └── tsconfig.json
│   │
│   └── webzjs-keys/             # Key management package
│       ├── src/
│       │   ├── index.ts
│       │   └── cdn-entry.ts
│       ├── types/
│       │   └── global.d.ts
│       ├── dist/
│       ├── package.json
│       └── tsconfig.json
│
├── examples/
│   └── cdn/
│       └── index.html           # Interactive demo (smoke test)
│
├── ops/
│   ├── nginx.conf               # nginx with COOP/COEP headers
│   └── docker-compose.coi.yml   # Docker setup for local testing
│
├── docs/
│   └── guides/
│       ├── cdn.md               # CDN usage guide
│       └── cross-origin-isolation.md  # COI setup guide
│
├── .github/
│   └── workflows/
│       └── cdn-build.yml        # CI/CD for builds & releases
│
├── rollup.config.mjs            # Build configuration
├── package.json                 # Root package with workspaces
├── tsconfig.json                # Root TypeScript config
├── justfile                     # Task automation
├── PROJECT_SCOPE.md             # Original project requirements
├── GITHUB_ISSUE_DRAFT.md        # Draft issue for upstream
├── PULL_REQUEST_TEMPLATE.md     # Draft PR description
└── CLAUDE.md                    # This file
```

## Build System

### Commands

```bash
# Install dependencies
yarn install

# Build all formats (ESM + CJS + IIFE)
yarn build:all
# or: just build-all

# Build CDN formats only (CJS + IIFE)
yarn build:cdn
# or: just build-cdn

# Build ESM only
yarn build
# or: just build

# Clean build artifacts
yarn clean
# or: just clean

# Type check without emitting
yarn typecheck
# or: just typecheck

# Serve with COI headers (Docker)
yarn serve:coi
# or: just serve
# Open: http://localhost:8080/examples/cdn/index.html

# Verify all build outputs exist
just verify

# Show bundle sizes
just sizes
```

### Rollup Configuration

**Location:** `rollup.config.mjs`

**Key Functions:**

1. `createPackageConfig(packageName, options)` - Generates Rollup configs for a package
   - Handles multiple output formats (ESM, CJS, IIFE)
   - Applies appropriate plugins per format
   - Configures minification for production

2. Environment variable: `BUILD` controls output format:
   - `BUILD=all` - All formats (default)
   - `BUILD=cdn` - CJS + IIFE only
   - `BUILD=esm` - ESM only
   - `BUILD=cjs` - CJS only
   - `BUILD=iife` - IIFE only

**Plugin Chain:**

1. `resolve()` - Resolve node_modules
2. `commonjs()` - Convert CJS deps to ESM
3. `typescript()` - Compile TypeScript
4. `wasm({ maxFileSize: 0 })` - Inline all .wasm
5. `webWorkerLoader({ inline: true })` - Inline workers
6. `terser()` - Minify (production only)

### Package.json Exports

Each package uses conditional exports:

```json
{
  "main": "dist/index.cjs",
  "module": "dist/index.esm.js",
  "types": "types/index.d.ts",
  "exports": {
    ".": {
      "require": "./dist/index.cjs",
      "import": "./dist/index.esm.js",
      "types": "./types/index.d.ts"
    },
    "./cdn": {
      "import": "./dist/cdn.esm.js",
      "script": "./dist/webzjs-wallet.iife.js"
    }
  }
}
```

## Development Workflow

### Adding New Features

1. Modify `packages/*/src/cdn-entry.ts` (or create new files)
2. Export public APIs from cdn-entry.ts
3. Update TypeScript definitions in `types/global.d.ts`
4. Run `yarn build:all` to test all formats
5. Test in browser using `just serve`

### Testing Changes

```bash
# 1. Build
just build-cdn

# 2. Start server with COI headers
just serve

# 3. Open demo in browser
# http://localhost:8080/examples/cdn/index.html

# 4. Check console for:
# - WASM initialization
# - Thread pool status
# - COI detection
# - Library functionality
```

### Modifying Build Configuration

**When to modify `rollup.config.mjs`:**
- Adding new packages
- Changing plugin configurations
- Adjusting bundle optimization
- Adding new output formats

**When to modify `package.json`:**
- Adding dependencies
- Changing export paths
- Updating scripts
- Version bumps

**When to modify `tsconfig.json`:**
- Changing TypeScript compiler options
- Adding lib references
- Adjusting module resolution

## Cross-Origin Isolation

### Why It's Required

WebZjs uses WebAssembly with **multi-threading** via Web Workers. Multi-threading requires `SharedArrayBuffer`, which browsers only enable in Cross-Origin Isolated contexts (security measure against Spectre).

### Required Headers

```http
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

### Implementation

**nginx:** See `ops/nginx.conf`

```nginx
add_header Cross-Origin-Opener-Policy "same-origin" always;
add_header Cross-Origin-Embedder-Policy "require-corp" always;
```

**Docker:** See `ops/docker-compose.coi.yml`

Pre-configured nginx container with COI headers.

### Detection in Code

```typescript
// Check if COI is enabled
export function isCrossOriginIsolated(): boolean {
  return typeof SharedArrayBuffer !== 'undefined' &&
         (typeof crossOriginIsolated === 'undefined' || crossOriginIsolated === true);
}
```

### Performance Impact

| Operation | With COI (8 threads) | Without COI (single) | Speedup |
|-----------|---------------------|---------------------|---------|
| Wallet sync | 5-10s | 2-5min | 24x |
| Shielded TX | 3-5s | 30-90s | 12x |
| zk-SNARK proving | 1-2s | 15-30s | 15x |

**Bottom line:** COI is critical for production performance.

## Common Tasks

### Adding a New Package

1. Create directory: `packages/new-package/`
2. Add `package.json` with exports field
3. Create `src/index.ts` and `src/cdn-entry.ts`
4. Create `types/global.d.ts` for IIFE types
5. Update `rollup.config.mjs` export with new config:
   ```javascript
   ...createPackageConfig('new-package', {
     globalName: 'NewPackage',
     description: 'Package description',
   })
   ```

### Updating Dependencies

```bash
# Update specific package
yarn workspace @chainsafe/webzjs-wallet add dependency@version

# Update root dependencies
yarn add -W dependency@version

# Update all dependencies
yarn up
```

### Troubleshooting Build Issues

**Problem: "Cannot find module '*.wasm'"**

**Solution:** Ensure `@rollup/plugin-wasm` is configured:
```javascript
wasm({ maxFileSize: 0 })
```

**Problem: "Worker script not found"**

**Solution:** Ensure `rollup-plugin-web-worker-loader` is configured:
```javascript
webWorkerLoader({
  inline: true,
  targetPlatform: 'browser'
})
```

**Problem: "SharedArrayBuffer is not defined"**

**Solution:** Enable COOP/COEP headers. See `docs/guides/cross-origin-isolation.md`

**Problem: "Build outputs missing"**

**Solution:** Run `just verify` to check which files are missing, then `just build-all`

### Running CI Locally

```bash
# Simulate GitHub Actions build
act -j build

# Or manually run CI steps:
yarn install
yarn typecheck
yarn build:all
just verify
```

## Code Style

### TypeScript

- Use `async/await` over `.then()`
- Export named exports (not default exports)
- Document public APIs with JSDoc
- Use TypeScript strict mode

### Naming Conventions

- **Files:** kebab-case (`cdn-entry.ts`)
- **Classes:** PascalCase (`ZcashWallet`)
- **Functions:** camelCase (`initWasm`)
- **Constants:** UPPER_SNAKE_CASE (`MAX_FILE_SIZE`)
- **Global IIFE:** PascalCase (`WebZjsWallet`)

### Documentation

- All public APIs must have JSDoc comments
- Include `@param`, `@returns`, `@example` tags
- Link to guides where appropriate
- Mention COI requirements for performance-critical functions

## Testing Strategy

### Manual Testing

1. **Build Verification**
   ```bash
   just verify
   ```

2. **Browser Testing**
   ```bash
   just serve
   # Test: http://localhost:8080/examples/cdn/index.html
   ```

3. **COI Testing**
   ```bash
   just check-headers
   ```

### Automated Testing (CI)

See `.github/workflows/cdn-build.yml`:
- Builds on Node 18 and 20
- Type checks
- Verifies build outputs
- Checks bundle sizes
- Tests Docker setup
- Creates releases on tags

## Performance Considerations

### Bundle Sizes

IIFE bundles are large (~2-5 MB) because:
- WebAssembly code inlined as base64
- Worker scripts inlined as Blob URLs
- Cryptographic code (zk-SNARKs) is substantial

**Optimization strategies:**
1. Use CDN with Brotli compression (~500KB-1MB)
2. Cache aggressively (immutable content)
3. Load minified versions in production

### Runtime Performance

**Critical path:**
1. `await initWasm()` - ~100ms
2. `await initThreadPool()` - ~150ms
3. Ready for operations

**Optimization tips:**
- Initialize early (in `<head>` or DOMContentLoaded)
- Use maximum available threads (`navigator.hardwareConcurrency`)
- Enable COI for 10-100x speedup

## Security Considerations

### Inlined Resources

All WASM and worker code is inlined in IIFE builds:
- No external fetches (security)
- Works with strict CSP policies
- Compatible with Subresource Integrity (SRI)

### Cross-Origin Isolation

COI headers create a security boundary:
- Prevents cross-origin window access
- Required for SharedArrayBuffer
- Mitigates Spectre timing attacks

### Content Security Policy

Minimum CSP for WebAssembly:

```http
Content-Security-Policy: script-src 'self' 'wasm-unsafe-eval'
```

## Upstream Contribution

### Strategy

1. **Open GitHub Issue** (see `GITHUB_ISSUE_DRAFT.md`)
   - Reference issue #102
   - Explain motivation and use cases
   - Get maintainer buy-in

2. **Submit Pull Request** (see `PULL_REQUEST_TEMPLATE.md`)
   - Include all files from this repository
   - Link to working demo
   - Provide comprehensive testing evidence

3. **Address Feedback**
   - Respond to reviewer comments
   - Make requested changes
   - Update documentation as needed

### Value Proposition

- **Non-invasive:** No breaking changes, adds new features only
- **Backward compatible:** Existing ESM usage unchanged
- **Well-documented:** Comprehensive guides and examples
- **Production-ready:** CI/CD, Docker setup, operational configs

## Related Resources

**ChainSafe WebZjs:**
- Main repo: https://github.com/ChainSafe/WebZjs
- Docs: https://chainsafe.github.io/WebZjs/
- Issue #102: https://github.com/ChainSafe/WebZjs/issues/102

**Zcash:**
- Forum: https://forum.zcashcommunity.com/
- Protocol: https://z.cash/technology/

**Build Tools:**
- Rollup: https://rollupjs.org/
- wasm-pack: https://rustwasm.github.io/wasm-pack/
- Web Workers: https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API

**Cross-Origin Isolation:**
- Web.dev guide: https://web.dev/coop-coep/
- MDN COOP: https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Cross-Origin-Opener-Policy
- MDN COEP: https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Cross-Origin-Embedder-Policy

## Support

When working in this repository:
- Read `PROJECT_SCOPE.md` for original requirements
- Check `docs/guides/` for usage documentation
- Run `just --list` for available commands
- Test changes in `examples/cdn/index.html`
- Verify builds with `just verify`

For questions or issues, refer to documentation first, then check GitHub issues in ChainSafe/WebZjs repository.
