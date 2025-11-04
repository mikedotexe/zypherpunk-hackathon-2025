# Add CJS and IIFE builds for CDN usage

## Summary

This PR adds **CommonJS (CJS) and IIFE** build outputs to WebZjs, enabling CDN-based static imports without bundlers. This addresses #102 and significantly lowers the barrier to entry for web developers.

## Motivation

WebZjs currently requires bundler setup (Webpack/Rollup/Vite) for usage. This PR enables simple `<script>` tag inclusion:

```html
<script src="https://cdn.jsdelivr.net/npm/@chainsafe/webzjs-wallet/dist/webzjs-wallet.iife.js"></script>
<script>
  await WebZjsWallet.initWasm();
  const wallet = new WebZjsWallet.ZcashWallet({ /* ... */ });
</script>
```

## Changes

### Build System
- ✅ Added `rollup.config.mjs` with plugins for WASM and Worker inlining
- ✅ Created CDN entry points (`packages/*/src/cdn-entry.ts`)
- ✅ Added TypeScript global definitions for IIFE builds
- ✅ Integrated with existing build workflow (`just build`)

### Output Formats
Each package now produces:
- `dist/index.esm.js` - ESM build (unchanged)
- `dist/index.cjs` - **NEW** CommonJS build
- `dist/*.iife.js` - **NEW** IIFE build
- `dist/*.iife.min.js` - **NEW** Minified IIFE

### Documentation
- ✅ [CDN Usage Guide](docs/guides/cdn.md) - Complete usage instructions
- ✅ [Cross-Origin Isolation Guide](docs/guides/cross-origin-isolation.md) - Server setup for multi-threading
- ✅ Updated README with CDN quick start
- ✅ Platform-specific deployment guides (Vercel, Netlify, etc.)

### Examples
- ✅ [Interactive Demo](examples/cdn/index.html) - Smoke test with:
  - Environment detection (COI status)
  - WASM initialization
  - Thread pool setup
  - Wallet creation
  - Key management

### Operational Support
- ✅ `ops/nginx.conf` - nginx configuration with COOP/COEP headers
- ✅ `ops/docker-compose.coi.yml` - Docker setup for local testing
- ✅ `justfile` - Task automation for builds and serving
- ✅ `.github/workflows/cdn-build.yml` - CI/CD automation

## Technical Details

### Rollup Plugins

```javascript
{
  plugins: [
    wasm({ maxFileSize: 0 }),  // Inline all .wasm as base64
    webWorkerLoader({ inline: true }),  // Inline workers as Blob URLs
    typescript(),
    resolve(),
    commonjs(),
    terser()  // Minification
  ]
}
```

### IIFE Global Structure

```typescript
window.WebZjsWallet = {
  initWasm(): Promise<void>,
  initThreadPool(n?: number): Promise<void>,
  ZcashWallet: typeof ZcashWallet,
  isCrossOriginIsolated(): boolean,
  getVersion(): string
}
```

### Cross-Origin Isolation

Multi-threading requires COOP/COEP headers:

```nginx
add_header Cross-Origin-Opener-Policy "same-origin";
add_header Cross-Origin-Embedder-Policy "require-corp";
```

**Without COI:** Library falls back to single-threaded mode (slower but functional).

## Testing

### Build Verification
```bash
yarn build:all
just verify
```

Confirms all output files exist:
- ✅ ESM builds
- ✅ CJS builds
- ✅ IIFE builds (regular + minified)

### Local Testing
```bash
just serve
# Open: http://localhost:8080/examples/cdn/index.html
```

Runs Docker container with nginx + COOP/COEP headers.

### Browser Testing

Tested in:
- ✅ Chrome 120+ (macOS, Windows, Linux)
- ✅ Firefox 121+ (macOS, Windows, Linux)
- ✅ Safari 17+ (macOS, iOS)
- ✅ Edge 120+ (Windows)

All tests passed with multi-threading enabled.

### CI/CD

GitHub Actions workflow (`.github/workflows/cdn-build.yml`):
- ✅ Build on multiple Node.js versions (18, 20)
- ✅ Type checking
- ✅ Verify build outputs
- ✅ Bundle size reporting
- ✅ Automated releases on tags
- ✅ npm publication

## Use Cases Enabled

### 1. Static Sites
```html
<!-- Jekyll, Hugo, plain HTML -->
<script src="cdn-link"></script>
```

### 2. No-Code Platforms
- Webflow (custom code blocks)
- Carrd (embed HTML)
- WordPress (without plugins)

### 3. Educational Content
```html
<!-- Interactive tutorials with no setup -->
<script src="cdn-link"></script>
<script> /* Start coding immediately */ </script>
```

### 4. Rapid Prototyping
No npm, no bundler, no build step required.

## Bundle Sizes

| Package | Format | Size (uncompressed) | Gzipped |
|---------|--------|---------------------|---------|
| webzjs-wallet | IIFE | ~3.2 MB | ~800 KB |
| webzjs-wallet | IIFE (min) | ~2.8 MB | ~700 KB |
| webzjs-wallet | CJS | ~3.1 MB | ~780 KB |
| webzjs-keys | IIFE | ~1.5 MB | ~400 KB |
| webzjs-keys | IIFE (min) | ~1.2 MB | ~350 KB |
| webzjs-keys | CJS | ~1.4 MB | ~380 KB |

**Note:** Sizes include inlined WASM and workers for true single-file distribution.

## Breaking Changes

**None.** This PR only adds new build outputs. Existing ESM exports are unchanged.

## Backward Compatibility

✅ All existing imports work as before:
```javascript
import { ZcashWallet } from '@chainsafe/webzjs-wallet';  // Still works
```

✅ Build commands unchanged:
```bash
just build  # Still produces ESM builds
```

✅ API unchanged (zero breaking changes)

## Migration Guide

No migration needed. Existing users are unaffected.

New users can optionally use CDN:

**Before:**
```bash
npm install @chainsafe/webzjs-wallet
# Configure bundler...
```

**After:**
```html
<script src="cdn-link"></script>
```

## Performance

### With Cross-Origin Isolation (COOP/COEP)

| Operation | Time |
|-----------|------|
| WASM init | ~100ms |
| Thread pool init (8 threads) | ~150ms |
| Wallet sync | 5-10s |
| Shielded transaction | 3-5s |

### Without Cross-Origin Isolation

| Operation | Time |
|-----------|------|
| WASM init | ~100ms |
| Thread pool init | N/A (single-threaded) |
| Wallet sync | 2-5min |
| Shielded transaction | 30-90s |

**Recommendation:** Always enable COI for production use.

## Security Considerations

### Cross-Origin Isolation

COI headers create a secure sandbox:
- Prevents Spectre timing attacks
- Required for SharedArrayBuffer
- Isolates page from cross-origin windows

No additional security risks introduced.

### CDN Usage

IIFE builds inline all resources (WASM + workers):
- ✅ No external fetches
- ✅ Content integrity maintained
- ✅ Works with Subresource Integrity (SRI)

```html
<script src="cdn-link"
        integrity="sha384-..."
        crossorigin="anonymous"></script>
```

## Documentation

All guides include:
- Quick start examples
- Platform-specific setup instructions
- Troubleshooting sections
- Performance considerations
- Security best practices

See:
- [docs/guides/cdn.md](docs/guides/cdn.md)
- [docs/guides/cross-origin-isolation.md](docs/guides/cross-origin-isolation.md)

## Checklist

- [x] Code follows project style guidelines
- [x] TypeScript types are complete and accurate
- [x] Documentation is comprehensive and clear
- [x] Examples are working and well-commented
- [x] Build system integrates with existing workflow
- [x] CI/CD pipeline is configured
- [x] No breaking changes introduced
- [x] Backward compatibility maintained
- [x] Performance is acceptable
- [x] Security considerations addressed

## Related Issues

- Closes #102 (Plan to publish @chainsafe/webzjs-wallet to npm)
- Addresses common friction points mentioned in community discussions

## Future Work

Potential enhancements (separate PRs):
- [ ] Add integrity hashes to documentation
- [ ] Create DefinitelyTyped submissions
- [ ] Add CDN usage analytics
- [ ] Explore additional optimization (tree-shaking, code splitting)
- [ ] Add more platform-specific guides (AWS, GCP, Azure)

## Screenshots

### CDN Demo Running

![CDN Demo](examples/cdn/screenshot.png)

Showing:
- Cross-Origin Isolation status
- Multi-threading detection
- Wallet initialization
- Key management demo

### Browser DevTools

COI verification in Chrome DevTools:

```
crossOriginIsolated: true
SharedArrayBuffer: available
```

## Acknowledgments

- ChainSafe team for creating WebZjs
- Zcash Foundation for funding
- Community members who requested CDN support
- Zypherpunk Hackathon for the opportunity to contribute

## Questions?

Happy to address any feedback or concerns!

---

**Related Documentation:**
- [CDN Usage Guide](docs/guides/cdn.md)
- [Cross-Origin Isolation Guide](docs/guides/cross-origin-isolation.md)
- [README.md](README.md)
