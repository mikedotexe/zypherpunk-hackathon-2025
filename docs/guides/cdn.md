# CDN Usage Guide

This guide explains how to use WebZjs via CDN for quick integration without a build step.

## Table of Contents

- [Quick Start](#quick-start)
- [Installation Methods](#installation-methods)
- [Initialization](#initialization)
- [Basic Usage](#basic-usage)
- [Advanced Configuration](#advanced-configuration)
- [Browser Compatibility](#browser-compatibility)
- [Troubleshooting](#troubleshooting)

## Quick Start

The fastest way to get started with WebZjs is to include it via CDN in your HTML file:

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>My Zcash App</title>
</head>
<body>
    <h1>Zcash Wallet</h1>
    <button id="init">Initialize Wallet</button>

    <!-- Load WebZjs from CDN -->
    <script src="https://cdn.jsdelivr.net/npm/@chainsafe/webzjs-wallet/dist/webzjs-wallet.iife.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/@chainsafe/webzjs-keys/dist/webzjs-keys.iife.js"></script>

    <script>
        document.getElementById('init').addEventListener('click', async () => {
            // Initialize WebAssembly
            await WebZjsWallet.initWasm();
            await WebZjsKeys.initWasm();

            // Initialize thread pool for performance
            await WebZjsWallet.initThreadPool(4);

            // Create wallet
            const wallet = new WebZjsWallet.ZcashWallet({
                rpcEndpoint: 'https://zcash-mainnet.chainsafe.dev',
                network: 'mainnet'
            });

            await wallet.initialize();
            console.log('Wallet ready!');
        });
    </script>
</body>
</html>
```

## Installation Methods

### Method 1: CDN (Recommended for Prototyping)

**jsDelivr (Recommended):**
```html
<script src="https://cdn.jsdelivr.net/npm/@chainsafe/webzjs-wallet@latest/dist/webzjs-wallet.iife.js"></script>
<script src="https://cdn.jsdelivr.net/npm/@chainsafe/webzjs-keys@latest/dist/webzjs-keys.iife.js"></script>
```

**unpkg:**
```html
<script src="https://unpkg.com/@chainsafe/webzjs-wallet/dist/webzjs-wallet.iife.js"></script>
<script src="https://unpkg.com/@chainsafe/webzjs-keys/dist/webzjs-keys.iife.js"></script>
```

**Specific Version (Production):**
```html
<script src="https://cdn.jsdelivr.net/npm/@chainsafe/webzjs-wallet@0.1.0/dist/webzjs-wallet.iife.js"></script>
<script src="https://cdn.jsdelivr.net/npm/@chainsafe/webzjs-keys@0.1.0/dist/webzjs-keys.iife.js"></script>
```

**Minified (Smaller Size):**
```html
<script src="https://cdn.jsdelivr.net/npm/@chainsafe/webzjs-wallet/dist/webzjs-wallet.iife.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/@chainsafe/webzjs-keys/dist/webzjs-keys.iife.min.js"></script>
```

### Method 2: Self-Hosted

Download the IIFE files and host them on your own server:

```bash
# Download from npm
npm pack @chainsafe/webzjs-wallet
npm pack @chainsafe/webzjs-keys

# Extract and copy dist/*.iife.js files to your server
```

```html
<script src="/js/webzjs-wallet.iife.js"></script>
<script src="/js/webzjs-keys.iife.js"></script>
```

### Method 3: CommonJS (Node.js)

For server-side or build-tool usage:

```bash
npm install @chainsafe/webzjs-wallet @chainsafe/webzjs-keys
```

```javascript
const { ZcashWallet, initWasm, initThreadPool } = require('@chainsafe/webzjs-wallet');
const { Mnemonic, KeyDerivation } = require('@chainsafe/webzjs-keys');

async function main() {
    await initWasm();
    await initThreadPool();
    // ...
}
```

## Initialization

### Step 1: Initialize WebAssembly

**Always** initialize WASM before using any library functions:

```javascript
await WebZjsWallet.initWasm();
await WebZjsKeys.initWasm();
```

This loads the WebAssembly modules and makes them available for use.

### Step 2: Initialize Thread Pool (Recommended)

For optimal performance with zk-SNARK proving:

```javascript
// Use all available CPU cores
await WebZjsWallet.initThreadPool();

// Or specify thread count
await WebZjsWallet.initThreadPool(8);
```

**⚠️ Important:** Multi-threading requires [Cross-Origin Isolation](./cross-origin-isolation.md). Without it, the library falls back to single-threaded mode (significantly slower).

### Checking Environment Support

```javascript
// Check if multi-threading is available
const isMultiThreaded = WebZjsWallet.isCrossOriginIsolated();
if (!isMultiThreaded) {
    console.warn('Running in single-threaded mode. Add COOP/COEP headers for better performance.');
}

// Check crypto API availability
const hasCrypto = WebZjsKeys.isCryptoAvailable();
```

## Basic Usage

### Creating a Wallet

```javascript
// Initialize first
await WebZjsWallet.initWasm();
await WebZjsWallet.initThreadPool();

// Create wallet instance
const wallet = new WebZjsWallet.ZcashWallet({
    rpcEndpoint: 'https://zcash-mainnet.chainsafe.dev',
    network: 'mainnet',
    debug: false
});

// Initialize wallet
await wallet.initialize();
```

### Generating Keys

```javascript
// Initialize keys module
await WebZjsKeys.initWasm();

// Generate 24-word mnemonic
const mnemonic = WebZjsKeys.Mnemonic.generate(24);
console.log('Mnemonic:', mnemonic);

// Validate mnemonic
const isValid = WebZjsKeys.Mnemonic.validate(mnemonic);

// Derive master key
const masterKey = WebZjsKeys.Mnemonic.toMasterKey(mnemonic, 'optional-passphrase');

// Derive account key (BIP44 path for Zcash)
const path = WebZjsKeys.KeyDerivation.getZcashPath(0); // m/32'/133'/0'
const accountKey = WebZjsKeys.KeyDerivation.derive(masterKey, path);

// Get public key and address
const publicKey = accountKey.toPublicKey();
const address = publicKey.toAddress(WebZjsKeys.KeyType.Sapling);
console.log('Zcash Address:', address);
```

### Wallet Operations

```javascript
// Create wallet from seed phrase
await wallet.createFromSeed(mnemonic);

// Sync with blockchain
await wallet.sync();

// Get balance
const balance = await wallet.getBalance();
console.log('Transparent:', balance.transparent);
console.log('Shielded:', balance.shielded);
```

## Advanced Configuration

### Custom RPC Endpoint

```javascript
const wallet = new WebZjsWallet.ZcashWallet({
    rpcEndpoint: 'https://your-lightwalletd.example.com',
    network: 'mainnet'
});
```

### Testnet Configuration

```javascript
const wallet = new WebZjsWallet.ZcashWallet({
    rpcEndpoint: 'https://zcash-testnet.chainsafe.dev',
    network: 'testnet'
});
```

### Debug Mode

```javascript
const wallet = new WebZjsWallet.ZcashWallet({
    rpcEndpoint: 'https://zcash-mainnet.chainsafe.dev',
    network: 'mainnet',
    debug: true  // Enable verbose logging
});
```

### Thread Pool Configuration

```javascript
// Automatic (uses navigator.hardwareConcurrency)
await WebZjsWallet.initThreadPool();

// Manual (useful for resource-constrained environments)
await WebZjsWallet.initThreadPool(2);  // Use 2 threads

// High-performance (for powerful machines)
await WebZjsWallet.initThreadPool(16); // Use 16 threads
```

## Browser Compatibility

### Supported Browsers

| Browser | Minimum Version | Notes |
|---------|----------------|-------|
| Chrome | 92+ | Full support with COI |
| Firefox | 89+ | Full support with COI |
| Safari | 15.2+ | Full support with COI |
| Edge | 92+ | Full support with COI |

### Feature Requirements

- **WebAssembly:** Required (all modern browsers)
- **SharedArrayBuffer:** Required for multi-threading (needs COI headers)
- **Web Workers:** Required for parallel computation
- **Crypto API:** Required for key generation

### Fallback Behavior

Without Cross-Origin Isolation:
- Library runs in single-threaded mode
- Proving operations are slower (10-100x)
- All functionality still works

## Troubleshooting

### "WebZjs is not defined"

**Problem:** The global object is not available.

**Solution:** Ensure the script is loaded before your code runs:

```html
<!-- Load library first -->
<script src="https://cdn.jsdelivr.net/npm/@chainsafe/webzjs-wallet/dist/webzjs-wallet.iife.js"></script>

<!-- Your code second -->
<script>
    // Now WebZjsWallet is available
    console.log(WebZjsWallet.getVersion());
</script>
```

### "SharedArrayBuffer is not defined"

**Problem:** Cross-Origin Isolation is not enabled.

**Solution:** Add COOP/COEP headers to your server. See [Cross-Origin Isolation Guide](./cross-origin-isolation.md).

```nginx
add_header Cross-Origin-Opener-Policy "same-origin";
add_header Cross-Origin-Embedder-Policy "require-corp";
```

### Slow Performance

**Problem:** Operations take a long time.

**Solution:** Enable multi-threading:

1. Add COOP/COEP headers (see above)
2. Initialize thread pool: `await WebZjsWallet.initThreadPool()`
3. Verify: `WebZjsWallet.isCrossOriginIsolated()` should return `true`

### CORS Errors

**Problem:** Cannot load resources from CDN.

**Solution:** Add CORS headers to your server:

```nginx
add_header Access-Control-Allow-Origin "*";
```

Or load from same origin (self-host the files).

### Module Not Found in Node.js

**Problem:** `Cannot find module '@chainsafe/webzjs-wallet'`

**Solution:** Install via npm:

```bash
npm install @chainsafe/webzjs-wallet @chainsafe/webzjs-keys
```

Use require or import:

```javascript
const { ZcashWallet } = require('@chainsafe/webzjs-wallet');
// or
import { ZcashWallet } from '@chainsafe/webzjs-wallet';
```

## Examples

### Complete Wallet Setup

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Zcash Wallet</title>
</head>
<body>
    <h1>Zcash Wallet</h1>
    <button id="setup">Setup Wallet</button>
    <div id="status"></div>

    <script src="https://cdn.jsdelivr.net/npm/@chainsafe/webzjs-wallet/dist/webzjs-wallet.iife.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/@chainsafe/webzjs-keys/dist/webzjs-keys.iife.js"></script>

    <script>
        async function setupWallet() {
            const status = document.getElementById('status');

            try {
                // Step 1: Initialize WASM
                status.textContent = 'Initializing...';
                await WebZjsWallet.initWasm();
                await WebZjsKeys.initWasm();

                // Step 2: Initialize thread pool
                status.textContent = 'Starting thread pool...';
                await WebZjsWallet.initThreadPool();

                // Step 3: Generate keys
                status.textContent = 'Generating keys...';
                const mnemonic = WebZjsKeys.Mnemonic.generate(24);
                const masterKey = WebZjsKeys.Mnemonic.toMasterKey(mnemonic);
                const path = WebZjsKeys.KeyDerivation.getZcashPath(0);
                const accountKey = WebZjsKeys.KeyDerivation.derive(masterKey, path);

                // Step 4: Create wallet
                status.textContent = 'Creating wallet...';
                const wallet = new WebZjsWallet.ZcashWallet({
                    rpcEndpoint: 'https://zcash-mainnet.chainsafe.dev',
                    network: 'mainnet'
                });
                await wallet.initialize();

                // Step 5: Ready!
                status.textContent = '✓ Wallet ready!';
                console.log('Mnemonic:', mnemonic);

            } catch (error) {
                status.textContent = `Error: ${error.message}`;
                console.error(error);
            }
        }

        document.getElementById('setup').addEventListener('click', setupWallet);
    </script>
</body>
</html>
```

## Next Steps

- Read the [Cross-Origin Isolation Guide](./cross-origin-isolation.md) to enable multi-threading
- Explore the [API Documentation](../api/) for advanced features
- Check out the [Examples](../../examples/cdn/) for more use cases

## Support

- **GitHub Issues:** https://github.com/ChainSafe/WebZjs/issues
- **Documentation:** https://chainsafe.github.io/WebZjs/
- **Zcash Community:** https://forum.zcashcommunity.com/
