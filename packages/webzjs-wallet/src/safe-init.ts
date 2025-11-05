/**
 * Safe initialization wrapper for WebZjs Wallet
 * Provides idempotent initialization with state tracking and feature detection
 */

import { initWasm, initThreadPool, ZcashWallet } from './cdn-entry';

type InitState = 'cold' | 'wasm' | 'threads';

let state: InitState = 'cold';
let initPromise: Promise<InitState> | null = null;

/**
 * Get the current initialization state
 * @returns Current state: 'cold' (not started), 'wasm' (basic init), or 'threads' (full multi-threading)
 */
export function getInitState(): InitState {
  return state;
}

/**
 * Check if multi-threading is supported in the current environment
 * Requires both Cross-Origin Isolation and hardware concurrency info
 * @returns true if SharedArrayBuffer and crossOriginIsolated are available
 */
export function threadsSupported(): boolean {
  return !!(
    typeof self !== 'undefined' &&
    self.crossOriginIsolated &&
    'hardwareConcurrency' in navigator
  );
}

/**
 * Ensure WebZjs is initialized with maximum available features
 * - Idempotent: safe to call multiple times
 * - Asynchronous: returns a promise that resolves to the final state
 * - Automatic: enables threading if environment supports it
 *
 * @returns Promise that resolves to the final initialization state
 *
 * @example
 * ```typescript
 * // Basic usage
 * await ensureInitialized();
 * const wallet = new ZcashWallet();
 *
 * // Check what level of initialization was achieved
 * const state = await ensureInitialized();
 * if (state === 'threads') {
 *   console.log('Multi-threading enabled for 10-100x speedup');
 * } else {
 *   console.warn('Single-threaded mode - operations will be slower');
 * }
 * ```
 */
export async function ensureInitialized(): Promise<InitState> {
  // If already initializing, return the existing promise
  if (initPromise) {
    return initPromise;
  }

  initPromise = (async () => {
    try {
      // Step 1: Initialize WebAssembly module
      if (state === 'cold') {
        await initWasm();
        state = 'wasm';
        console.log('[WebZjs] WASM initialized');
      }

      // Step 2: Initialize thread pool if supported
      if (state === 'wasm' && threadsSupported()) {
        const threads = navigator.hardwareConcurrency || 4;
        await initThreadPool(threads);
        state = 'threads';
        console.log(`[WebZjs] Thread pool initialized (${threads} threads)`);
      } else if (state === 'wasm') {
        console.warn(
          '[WebZjs] Multi-threading not available. Add COOP/COEP headers for 10-100x speedup. ' +
          'See: https://web.dev/coop-coep/'
        );
      }

      return state;
    } catch (error) {
      console.error('[WebZjs] Initialization failed:', error);
      // Reset state and promise so next call can retry
      initPromise = null;
      state = 'cold';
      throw error;
    }
  })();

  return initPromise;
}

// Re-export the wallet class
export { ZcashWallet };

/**
 * Check if the current environment is Cross-Origin Isolated
 * This is required for SharedArrayBuffer and multi-threading
 * @returns true if COI is enabled
 */
export function isCrossOriginIsolated(): boolean {
  return typeof self !== 'undefined' && self.crossOriginIsolated === true;
}
