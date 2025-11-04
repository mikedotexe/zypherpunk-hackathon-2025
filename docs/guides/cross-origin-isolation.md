# Cross-Origin Isolation Guide

This guide explains why Cross-Origin Isolation (COI) is necessary for WebZjs and how to configure it for optimal performance.

## Table of Contents

- [Why Cross-Origin Isolation?](#why-cross-origin-isolation)
- [Performance Impact](#performance-impact)
- [Required Headers](#required-headers)
- [Server Configuration](#server-configuration)
- [Testing COI](#testing-coi)
- [Troubleshooting](#troubleshooting)
- [Platform-Specific Guides](#platform-specific-guides)

## Why Cross-Origin Isolation?

WebZjs uses **WebAssembly with multi-threading** for zk-SNARK proof generation and wallet operations. Multi-threading in browsers requires **SharedArrayBuffer**, which is only available in Cross-Origin Isolated contexts for security reasons.

### Security Background

SharedArrayBuffer was temporarily disabled in browsers due to Spectre vulnerabilities. It's now available again, but only with strict security requirements:

- **Cross-Origin-Opener-Policy (COOP):** Prevents other windows from accessing your page
- **Cross-Origin-Embedder-Policy (COEP):** Ensures all resources have explicit permission

These headers create a secure "sandbox" that prevents timing attacks while allowing SharedArrayBuffer.

### What Happens Without COI?

| Feature | With COI | Without COI |
|---------|----------|-------------|
| WebAssembly | ✓ Available | ✓ Available |
| Multi-threading | ✓ Available | ✗ Disabled |
| Performance | Fast (parallel) | Slow (single-threaded) |
| Wallet sync | Seconds | Minutes |
| Transaction proving | Seconds | 30-60+ seconds |

**Bottom line:** WebZjs works without COI, but it's 10-100x slower.

## Performance Impact

Real-world performance comparison:

### Wallet Synchronization
- **With COI (8 threads):** 5-10 seconds
- **Without COI (single-threaded):** 2-5 minutes

### Shielded Transaction Creation
- **With COI (8 threads):** 3-5 seconds
- **Without COI (single-threaded):** 30-90 seconds

### Proof Generation (zk-SNARK)
- **With COI (8 threads):** 1-2 seconds per proof
- **Without COI (single-threaded):** 15-30 seconds per proof

## Required Headers

Two HTTP response headers must be set:

### 1. Cross-Origin-Opener-Policy (COOP)

```http
Cross-Origin-Opener-Policy: same-origin
```

**What it does:** Isolates your page from other windows (popups, tabs)

**Options:**
- `same-origin` (required for COI) - Only same-origin windows can access
- `same-origin-allow-popups` - Allows popups but they can't access parent
- `unsafe-none` - Default, no isolation

### 2. Cross-Origin-Embedder-Policy (COEP)

```http
Cross-Origin-Embedder-Policy: require-corp
```

**What it does:** Requires all resources to opt-in via CORS or CORP headers

**Options:**
- `require-corp` (required for COI) - All resources need permission
- `credentialless` - Alternative that doesn't require CORS (Chrome 96+)
- `unsafe-none` - Default, no requirements

### Additional Header (for resources)

If loading resources from other origins:

```http
Cross-Origin-Resource-Policy: cross-origin
```

## Server Configuration

### Nginx

```nginx
server {
    listen 80;
    server_name yourdomain.com;
    root /var/www/html;

    # Required COI headers
    add_header Cross-Origin-Opener-Policy "same-origin" always;
    add_header Cross-Origin-Embedder-Policy "require-corp" always;

    # For resources (if needed)
    location ~* \.(wasm|js)$ {
        add_header Cross-Origin-Opener-Policy "same-origin" always;
        add_header Cross-Origin-Embedder-Policy "require-corp" always;
        add_header Cross-Origin-Resource-Policy "cross-origin" always;
    }

    location / {
        try_files $uri $uri/ =404;
    }
}
```

**Full example:** See [ops/nginx.conf](../../ops/nginx.conf)

### Apache

```apache
<VirtualHost *:80>
    ServerName yourdomain.com
    DocumentRoot /var/www/html

    # Required COI headers
    Header always set Cross-Origin-Opener-Policy "same-origin"
    Header always set Cross-Origin-Embedder-Policy "require-corp"

    # For resources
    <FilesMatch "\.(wasm|js)$">
        Header set Cross-Origin-Resource-Policy "cross-origin"
    </FilesMatch>
</VirtualHost>
```

Enable headers module:
```bash
a2enmod headers
systemctl restart apache2
```

### Node.js + Express

```javascript
const express = require('express');
const app = express();

// COI middleware
app.use((req, res, next) => {
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
    next();
});

// Serve static files
app.use(express.static('public'));

app.listen(3000);
```

### Python + Flask

```python
from flask import Flask, send_from_directory

app = Flask(__name__)

@app.after_request
def add_coi_headers(response):
    response.headers['Cross-Origin-Opener-Policy'] = 'same-origin'
    response.headers['Cross-Origin-Embedder-Policy'] = 'require-corp'
    return response

@app.route('/')
def index():
    return send_from_directory('static', 'index.html')

if __name__ == '__main__':
    app.run(port=3000)
```

### Docker + Nginx

Use the provided Docker Compose setup:

```bash
docker-compose -f ops/docker-compose.coi.yml up
```

Access at: http://localhost:8080

**Full example:** See [ops/docker-compose.coi.yml](../../ops/docker-compose.coi.yml)

## Platform-Specific Guides

### Vercel

Create `vercel.json`:

```json
{
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        {
          "key": "Cross-Origin-Opener-Policy",
          "value": "same-origin"
        },
        {
          "key": "Cross-Origin-Embedder-Policy",
          "value": "require-corp"
        }
      ]
    }
  ]
}
```

Deploy:
```bash
vercel deploy
```

### Netlify

Create `netlify.toml`:

```toml
[[headers]]
  for = "/*"
  [headers.values]
    Cross-Origin-Opener-Policy = "same-origin"
    Cross-Origin-Embedder-Policy = "require-corp"
```

Deploy:
```bash
netlify deploy
```

### Cloudflare Pages

Create `_headers` file in your publish directory:

```
/*
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Embedder-Policy: require-corp
```

### GitHub Pages

**❌ Not supported** - GitHub Pages doesn't allow custom headers.

**Workaround:** Use a service worker to inject headers (experimental):

```javascript
// sw.js
self.addEventListener('fetch', (event) => {
  event.respondWith(
    fetch(event.request).then((response) => {
      const newHeaders = new Headers(response.headers);
      newHeaders.set('Cross-Origin-Opener-Policy', 'same-origin');
      newHeaders.set('Cross-Origin-Embedder-Policy', 'require-corp');

      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: newHeaders,
      });
    })
  );
});
```

**Note:** This approach has limitations and may not work in all browsers.

### AWS S3 + CloudFront

#### S3 Bucket Metadata

S3 doesn't support custom headers directly, but you can:

1. **Use CloudFront** to add headers (recommended)
2. **Upload with metadata** for each object

#### CloudFront Configuration

1. Create a **Response Headers Policy**:
   - Name: `WebZjs-COI-Headers`
   - Custom headers:
     - `Cross-Origin-Opener-Policy: same-origin`
     - `Cross-Origin-Embedder-Policy: require-corp`

2. Attach policy to your CloudFront distribution behavior

### Firebase Hosting

Create `firebase.json`:

```json
{
  "hosting": {
    "public": "dist",
    "headers": [
      {
        "source": "**",
        "headers": [
          {
            "key": "Cross-Origin-Opener-Policy",
            "value": "same-origin"
          },
          {
            "key": "Cross-Origin-Embedder-Policy",
            "value": "require-corp"
          }
        ]
      }
    ]
  }
}
```

Deploy:
```bash
firebase deploy
```

## Testing COI

### Browser DevTools

Open your page and check the console:

```javascript
// Check if COI is enabled
console.log('crossOriginIsolated:', crossOriginIsolated);
console.log('SharedArrayBuffer:', typeof SharedArrayBuffer !== 'undefined');
```

Expected output with COI:
```
crossOriginIsolated: true
SharedArrayBuffer: true
```

### Using WebZjs

```javascript
const isCOI = WebZjsWallet.isCrossOriginIsolated();
console.log('COI enabled:', isCOI);
```

### Online Tools

**COI Test Page:**
- https://web.dev/coop-coep/
- https://resourcepolicy.fyi/

**HTTP Header Checker:**
- https://securityheaders.com/
- https://gf.dev/http-headers-test

### cURL

```bash
curl -I https://yourdomain.com

# Look for:
# Cross-Origin-Opener-Policy: same-origin
# Cross-Origin-Embedder-Policy: require-corp
```

### Chrome DevTools

1. Open DevTools (F12)
2. Go to **Application** tab
3. Look for **Cross-Origin Isolation** status
4. Should show: "Cross-origin isolated"

## Troubleshooting

### COI Not Working

**Check 1: Headers Present**

```bash
curl -I https://yourdomain.com | grep -i cross-origin
```

Should show both COOP and COEP headers.

**Check 2: Headers on All Pages**

COI must be enabled on the main page AND all subresources. Check:
- HTML page
- JavaScript files
- WebAssembly files
- Worker scripts

**Check 3: HTTPS Required**

COI only works over HTTPS (or localhost). HTTP will not work.

```
✓ https://yourdomain.com  (works)
✓ http://localhost:8080   (works)
✗ http://yourdomain.com   (doesn't work)
```

### Third-Party Resources

If you load resources from other domains (CDNs, APIs), they must:

1. **Have CORS headers:**
   ```http
   Access-Control-Allow-Origin: *
   ```

2. **Have CORP headers:**
   ```http
   Cross-Origin-Resource-Policy: cross-origin
   ```

**Workaround:** Self-host all resources.

### iframe Embedding

If you embed WebZjs in an iframe, the **parent page** must also have COI headers.

```html
<!-- Parent page needs COI headers too -->
<iframe src="webzjs-app.html"></iframe>
```

### Browser Compatibility

| Browser | Minimum Version | Notes |
|---------|----------------|-------|
| Chrome | 92+ | Full support |
| Firefox | 89+ | Full support |
| Safari | 15.2+ | Full support |
| Edge | 92+ | Full support |

**Check browser version:**
```javascript
console.log(navigator.userAgent);
```

### Service Workers

If using a service worker, it must also respect COI:

```javascript
// service-worker.js
self.addEventListener('fetch', (event) => {
  // Don't interfere with COI headers
  event.respondWith(fetch(event.request));
});
```

### Debug Mode

Enable debug logging in WebZjs:

```javascript
const wallet = new WebZjsWallet.ZcashWallet({
    rpcEndpoint: 'https://zcash-mainnet.chainsafe.dev',
    network: 'mainnet',
    debug: true  // Enable verbose logging
});
```

Check console for COI-related warnings.

## Security Considerations

### Impact on Application

COI changes how your application interacts with other windows:

**Allowed:**
- Same-origin pages can communicate
- `postMessage()` works within your origin
- Service workers work normally

**Restricted:**
- Cross-origin windows can't access your page
- `window.opener` is `null` for cross-origin popups
- Some OAuth flows may need adjustment

### OAuth / Third-Party Auth

If using OAuth popups (Google, GitHub, etc.):

**Option 1: Use `same-origin-allow-popups`**
```http
Cross-Origin-Opener-Policy: same-origin-allow-popups
```
⚠️ This **disables COI** - don't use with WebZjs.

**Option 2: Use redirect flow**
```javascript
// Instead of popup:
window.location.href = 'https://oauth-provider.com/authorize?...';

// Redirect back to your app after auth
```

**Option 3: Use iframe + postMessage**
```html
<iframe src="https://oauth-provider.com/authorize"></iframe>
```

### Content Security Policy (CSP)

COI is compatible with CSP. You can use both:

```http
Content-Security-Policy: default-src 'self'; script-src 'self' 'wasm-unsafe-eval'
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

Note: `wasm-unsafe-eval` is required for WebAssembly.

## Performance Monitoring

### Checking Thread Count

```javascript
// After initialization
await WebZjsWallet.initThreadPool();

// Check how many threads are running
console.log('CPU cores:', navigator.hardwareConcurrency);
```

### Benchmarking

```javascript
async function benchmark() {
    const start = performance.now();

    // Perform wallet operation
    await wallet.sync();

    const end = performance.now();
    console.log(`Sync took ${end - start}ms`);
}
```

Compare with and without COI to see the performance difference.

## Additional Resources

- **Web.dev Guide:** https://web.dev/coop-coep/
- **MDN COOP:** https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Cross-Origin-Opener-Policy
- **MDN COEP:** https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Cross-Origin-Embedder-Policy
- **Spec:** https://html.spec.whatwg.org/multipage/origin.html#cross-origin-isolation

## Need Help?

If you're still having issues with COI:

1. Check the [examples/cdn](../../examples/cdn/) directory for a working setup
2. Use the Docker Compose setup: `docker-compose -f ops/docker-compose.coi.yml up`
3. Open an issue: https://github.com/ChainSafe/WebZjs/issues

---

**Remember:** Cross-Origin Isolation is required for optimal WebZjs performance. Without it, the library still works but is significantly slower.
