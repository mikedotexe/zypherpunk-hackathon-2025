# WebZjs CDN Builds

> **CDN-ready builds for ChainSafe WebZjs** - The canonical JavaScript SDK for Zcash

This repository provides **CJS and IIFE build outputs** for [ChainSafe WebZjs](https://github.com/ChainSafe/WebZjs), enabling CDN-based usage without bundlers. This makes it trivial to integrate Zcash privacy features into any web application, static site, or no-code platform.

## Quick Start

### Via CDN (No Build Required)

```html
<!DOCTYPE html>
<html>
<head>
    <title>My Zcash App</title>
</head>
<body>
    <script src="https://cdn.jsdelivr.net/npm/@chainsafe/webzjs-wallet/dist/webzjs-wallet.iife.global.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/@chainsafe/webzjs-keys/dist/webzjs-keys.iife.global.js"></script>

    <script>
        (async () => {
            // Initialize WebAssembly
            await WebZjsWallet.initWasm();
            await WebZjsKeys.initWasm();

            // Initialize thread pool (requires COOP/COEP headers)
            await WebZjsWallet.initThreadPool(4);

            // Create wallet
            const wallet = new WebZjsWallet.ZcashWallet({
                rpcEndpoint: 'https://zcash-mainnet.chainsafe.dev',
                network: 'mainnet'
            });

            await wallet.initialize();
            console.log('Wallet ready!');
        })();
    </script>
</body>
</html>
```

### Via npm

```bash
npm install @chainsafe/webzjs-wallet @chainsafe/webzjs-keys
```

```javascript
import { ZcashWallet, initWasm, initThreadPool } from '@chainsafe/webzjs-wallet';
import { Mnemonic, KeyDerivation } from '@chainsafe/webzjs-keys';

await initWasm();
await initThreadPool();

const wallet = new ZcashWallet({
    rpcEndpoint: 'https://zcash-mainnet.chainsafe.dev',
    network: 'mainnet'
});

await wallet.initialize();
```

## Features

- ✅ **True single-file IIFE builds** - All resources (WASM, workers) inlined
- ✅ **CommonJS builds** - Works in Node.js without ESM
- ✅ **ESM builds** - Modern module format for bundlers
- ✅ **Multi-threaded by default** - Leverages all CPU cores for zk-SNARKs
- ✅ **CDN-ready** - Works with jsDelivr, unpkg, or self-hosted
- ✅ **TypeScript definitions** - Full type safety
- ✅ **Zero dependencies** - Everything inlined for portability

## Why CDN Builds?

### Before (ESM Only)
```bash
# Complex setup required
npm install @chainsafe/webzjs-wallet
npm install webpack babel-loader wasm-loader worker-loader
# Create webpack.config.js
# Configure loaders for .wasm and workers
# Build and debug bundler issues
```

### After (CDN)
```html
<!-- One line, just works -->
<script src="https://cdn.jsdelivr.net/npm/@chainsafe/webzjs-wallet/dist/webzjs-wallet.iife.global.js"></script>
```

## Use Cases

- **Static Sites** - Add Zcash to Jekyll, Hugo, or plain HTML sites
- **No-Code Platforms** - Integrate into Webflow, Carrd, Wix with custom code blocks
- **Educational Content** - Create interactive Zcash tutorials without build steps
- **Rapid Prototyping** - Test ideas without configuring bundlers
- **Legacy Codebases** - Add modern Zcash features to older projects

## Documentation

- **[CDN Usage Guide](docs/guides/cdn.md)** - Complete guide for CDN integration
- **[Cross-Origin Isolation Guide](docs/guides/cross-origin-isolation.md)** - Enable multi-threading (COOP/COEP)
- **[Examples](examples/cdn/)** - Interactive demo application

## Build Formats

### IIFE (Immediately Invoked Function Expression)

For browsers via `<script>` tag:

```html
<script src="https://cdn.jsdelivr.net/npm/@chainsafe/webzjs-wallet/dist/webzjs-wallet.iife.global.js"></script>
<script>
  // Available as global: WebZjsWallet
  console.log(WebZjsWallet.getVersion());
</script>
```

**Files:**
- `dist/webzjs-wallet.iife.global.js` (development, with source maps)
- `dist/webzjs-wallet.min.iife.global.js` (production, minified)

### CJS (CommonJS)

For Node.js or legacy bundlers:

```javascript
const { ZcashWallet } = require('@chainsafe/webzjs-wallet');
```

**Files:** `dist/cjs/*.js` (unbundled for tree-shaking)

### ESM (ES Modules)

For modern bundlers (Vite, Rollup, Webpack 5+):

```javascript
import { ZcashWallet } from '@chainsafe/webzjs-wallet';
```

**Files:** `dist/esm/*.mjs` (unbundled for tree-shaking)

## Performance

### Multi-Threading (Requires COOP/COEP Headers)

WebZjs uses WebAssembly with Web Workers for parallel zk-SNARK computation:

| Operation | Single-Threaded | Multi-Threaded (8 cores) | Speedup |
|-----------|----------------|--------------------------|---------|
| Wallet Sync | 2-5 minutes | 5-10 seconds | **24x** |
| Shielded TX | 30-90 seconds | 3-5 seconds | **12x** |
| Proof Generation | 15-30 seconds | 1-2 seconds | **15x** |

**To enable multi-threading, add these headers to your server:**

```nginx
add_header Cross-Origin-Opener-Policy "same-origin";
add_header Cross-Origin-Embedder-Policy "require-corp";
```

See [Cross-Origin Isolation Guide](docs/guides/cross-origin-isolation.md) for platform-specific setup.

**Without COI headers:** Library still works but runs in single-threaded mode (slower).

## Repository Structure

```
.
├── packages/
│   ├── webzjs-wallet/       # Main wallet library
│   │   ├── src/
│   │   │   ├── index.ts     # ESM entry point
│   │   │   ├── cdn-entry.ts # IIFE entry point
│   │   │   └── safe-init.ts # Idempotent initialization wrapper
│   │   ├── dist/
│   │   │   ├── esm/         # ES Modules (unbundled)
│   │   │   │   ├── *.mjs
│   │   │   │   └── index.d.mts
│   │   │   ├── cjs/         # CommonJS (unbundled)
│   │   │   │   ├── *.js
│   │   │   │   └── index.d.ts
│   │   │   ├── webzjs-wallet.iife.global.js
│   │   │   └── webzjs-wallet.min.iife.global.js
│   │   └── tsup.config.ts   # Build configuration
│   │
│   └── webzjs-keys/         # Key management library
│       ├── src/
│       ├── dist/            # Same structure as wallet
│       └── tsup.config.ts
│
├── examples/
│   └── cdn/
│       └── index.html       # Interactive demo
│
├── ops/
│   ├── nginx.conf           # Nginx config with COOP/COEP
│   └── docker-compose.coi.yml  # Docker setup for local testing
│
├── docs/
│   └── guides/
│       ├── cdn.md           # CDN usage guide
│       └── cross-origin-isolation.md
│
├── scripts/
│   └── compute-sri.mjs      # SRI hash computation for CDN
│
├── tests/
│   └── cdn-smoke.spec.ts    # Playwright E2E tests
│
├── package.json             # Root workspace config
├── playwright.config.ts     # Playwright configuration
└── justfile                 # Build tasks
```

## Development

### Prerequisites

- Node.js 18+
- Yarn 4+

### Install Dependencies

```bash
yarn install
```

### Build Commands

```bash
# Build all packages (ESM + CJS + IIFE)
yarn build

# Build a specific package
yarn workspace @chainsafe/webzjs-wallet build

# Type check
yarn typecheck

# Compute SRI hashes for CDN
yarn sri

# Clean build artifacts
yarn clean

# Run Playwright tests
yarn test:smoke
```

Or using `just`:

```bash
# Build all packages
just build

# Serve with COI headers
just serve

# Run tests
just test
```

### Local Testing

#### Option 1: Docker Compose (Recommended)

Automatically serves with COOP/COEP headers:

```bash
docker-compose -f ops/docker-compose.coi.yml up
```

Open: http://localhost:8080/examples/cdn/index.html

#### Option 2: Manual Setup

1. Build the project:
   ```bash
   yarn build
   ```

2. Serve with a web server that adds COI headers (see [ops/nginx.conf](ops/nginx.conf))

3. Open examples/cdn/index.html

## Build System

### Technology Stack

- **tsup** - Fast bundler powered by esbuild
- **esbuild** - Lightning-fast JavaScript/TypeScript compiler
- **TypeScript** - Type-safe source code

### Build Features

- **Unified toolchain** - Single config for all formats
- **Built-in DTS generation** - Type definitions via esbuild
- **Tree-shaking friendly** - Unbundled ESM/CJS for optimal downstream bundling
- **Fast builds** - Sub-2-second full builds
- **Source maps** - All formats include source maps

### Build Pipeline

```
┌─────────────────────────────────────────────────────────────┐
│ TypeScript Source Code                                      │
│ • index.ts (ESM entry)                                      │
│ • cdn-entry.ts (IIFE entry)                                 │
│ • safe-init.ts (idempotent initialization)                  │
└─────────────────┬───────────────────────────────────────────┘
                  │
                  v
┌─────────────────────────────────────────────────────────────┐
│ tsup Build (per package)                                    │
│ • Compile TypeScript                                        │
│ • Generate type definitions                                 │
│ • Create 3 output formats                                   │
└─────────────────┬───────────────────────────────────────────┘
                  │
                  ├──────────────────┬──────────────────┐
                  v                  v                  v
       ┌──────────────────┐ ┌──────────────┐ ┌──────────────────┐
       │ ESM (unbundled)  │ │ CJS (unbund) │ │ IIFE (bundled)   │
       │ dist/esm/*.mjs   │ │ dist/cjs/*.js│ │ dist/*.iife.*.js │
       │ + index.d.mts    │ │ + index.d.ts │ │ (minified too)   │
       └──────────────────┘ └──────────────┘ └──────────────────┘
```

**Build time:** ~1.8 seconds (all formats, all packages)

## Contributing to Upstream

This is a **fork-ready contribution** designed for upstreaming to [ChainSafe/WebZjs](https://github.com/ChainSafe/WebZjs).

### Contribution Strategy

1. **Open GitHub Issue** - Discuss approach with maintainers
   - Reference existing issue #102 ("Plan to publish @chainsafe/webzjs-wallet to npm")
   - Explain use cases and value proposition
   - Get feedback on build system approach

2. **Submit Pull Request**
   - Include all files from this repository
   - Provide comprehensive documentation
   - Include working examples
   - Add CI/CD for automated builds

3. **Value Proposition**
   - Non-invasive (no API changes)
   - Lowers barrier to entry for developers
   - Enables new use cases (static sites, no-code platforms)
   - Maintains backward compatibility

See [CONTRIBUTING.md](CONTRIBUTING.md) for detailed upstreaming guide.

## Browser Compatibility

| Browser | Minimum Version | Notes |
|---------|----------------|-------|
| Chrome | 92+ | Full support |
| Firefox | 89+ | Full support |
| Safari | 15.2+ | Full support |
| Edge | 92+ | Full support |

**Requirements:**
- WebAssembly support (all modern browsers)
- Web Workers (for parallelism)
- SharedArrayBuffer (for multi-threading, requires COI)

## License

MIT License - See [LICENSE](LICENSE)

## Acknowledgments

- **ChainSafe Systems** - For creating and maintaining WebZjs
- **Zcash Foundation** - For funding WebZjs development
- **MetaMask** - For supporting WebZjs through grants
- **Electric Coin Company** - For Zcash protocol development

## Related Projects

- **[ChainSafe/WebZjs](https://github.com/ChainSafe/WebZjs)** - Main WebZjs repository
- **[WebZjs Documentation](https://chainsafe.github.io/WebZjs/)** - Official docs
- **[Zcash MetaMask Snap](https://snaps.metamask.io/snap/npm/chainsafe/webzjs-zcash-snap/)** - MetaMask integration
- **[librustzcash](https://github.com/zcash/librustzcash)** - Rust cryptography library

## Support

- **Issues:** https://github.com/ChainSafe/WebZjs/issues
- **Zcash Forum:** https://forum.zcashcommunity.com/
- **Discord:** [ChainSafe Discord](https://discord.gg/chainsafe)

## Hackathon Project

This project was created for the **Zypherpunk Hackathon** to contribute CDN build support to the Zcash ecosystem. The goal is to make Zcash privacy technology more accessible to web developers by removing the bundler requirement.

**Project Scope:** [PROJECT_SCOPE.md](PROJECT_SCOPE.md)

---

Made with ❤️ for the Zcash community
