import { test, expect } from '@playwright/test';

test.describe('CDN Smoke Tests', () => {
  test('should load WebZjs Wallet from IIFE bundle', async ({ page }) => {
    // Navigate to the CDN example page
    await page.goto('/examples/cdn/index.html');

    // Check that the global WebZjsWallet is defined
    const walletDefined = await page.evaluate(() => {
      return typeof (window as any).WebZjsWallet !== 'undefined';
    });
    expect(walletDefined).toBe(true);

    // Check that initialization functions exist
    const hasInitFunctions = await page.evaluate(() => {
      const wallet = (window as any).WebZjsWallet;
      return (
        typeof wallet.initWasm === 'function' &&
        typeof wallet.initThreadPool === 'function' &&
        typeof wallet.ZcashWallet === 'function'
      );
    });
    expect(hasInitFunctions).toBe(true);
  });

  test('should detect Cross-Origin Isolation status', async ({ page }) => {
    await page.goto('/examples/cdn/index.html');

    // Check if COI detection function is available
    const coiDetected = await page.evaluate(() => {
      const wallet = (window as any).WebZjsWallet;
      if (typeof wallet.isCrossOriginIsolated === 'function') {
        return wallet.isCrossOriginIsolated();
      }
      // Fallback: check directly
      return self.crossOriginIsolated === true;
    });

    // Log the result (COI may or may not be enabled depending on server config)
    console.log(`Cross-Origin Isolation: ${coiDetected ? 'enabled' : 'disabled'}`);

    // Just verify the detection works, don't require it to be enabled
    expect(typeof coiDetected).toBe('boolean');
  });

  test('should initialize WASM successfully', async ({ page }) => {
    await page.goto('/examples/cdn/index.html');

    // Wait for initialization (should happen automatically)
    // Look for success messages in the log
    const logElement = page.locator('#log-console');

    // Wait for either wallet creation or initialization message
    await expect(logElement).toContainText(/initialized|created|ready/i, {
      timeout: 60_000, // 60 seconds for WASM init
    });
  });

  test('should handle threading appropriately', async ({ page }) => {
    await page.goto('/examples/cdn/index.html');

    // Check if threads are available
    const threadStatus = await page.evaluate(() => {
      return {
        crossOriginIsolated: self.crossOriginIsolated === true,
        hardwareConcurrency: navigator.hardwareConcurrency || 0,
      };
    });

    console.log(`Thread status:`, threadStatus);

    // If COI is enabled, we should see thread-related messages
    if (threadStatus.crossOriginIsolated) {
      const logElement = page.locator('#log-console');
      await expect(logElement).toContainText(/thread/i, { timeout: 60_000 });
    }

    // Test passes regardless of COI status
    expect(threadStatus.hardwareConcurrency).toBeGreaterThanOrEqual(1);
  });

  test('should not have JavaScript errors', async ({ page }) => {
    const errors: string[] = [];

    // Capture console errors
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });

    // Capture uncaught exceptions
    page.on('pageerror', (error) => {
      errors.push(error.message);
    });

    await page.goto('/examples/cdn/index.html');

    // Wait a bit for initialization
    await page.waitForTimeout(5000);

    // Log any errors (but some warnings are OK)
    if (errors.length > 0) {
      console.log('Console errors:', errors);
    }

    // Check for critical errors (not warnings about COI)
    const criticalErrors = errors.filter(
      (err) =>
        !err.includes('Cross-Origin') &&
        !err.includes('SharedArrayBuffer') &&
        !err.includes('placeholder')
    );

    expect(criticalErrors).toHaveLength(0);
  });

  test('should expose correct API surface', async ({ page }) => {
    await page.goto('/examples/cdn/index.html');

    const apiSurface = await page.evaluate(() => {
      const wallet = (window as any).WebZjsWallet;
      const keys = (window as any).WebZjsKeys;

      return {
        walletExports: Object.keys(wallet || {}).sort(),
        keysExports: Object.keys(keys || {}).sort(),
      };
    });

    // Verify expected exports
    expect(apiSurface.walletExports).toContain('initWasm');
    expect(apiSurface.walletExports).toContain('ZcashWallet');

    expect(apiSurface.keysExports).toContain('Mnemonic');
    expect(apiSurface.keysExports).toContain('KeyDerivation');
  });
});
