/**
 * Safe initialization wrapper for WebZjs Keys
 * Provides idempotent initialization with state tracking
 */

import { Mnemonic, KeyDerivation, ExtendedPrivateKey, ExtendedPublicKey, KeyType } from './cdn-entry';

type InitState = 'cold' | 'ready';

let state: InitState = 'cold';
let initPromise: Promise<InitState> | null = null;

/**
 * Get the current initialization state
 * @returns Current state: 'cold' (not started) or 'ready'
 */
export function getInitState(): InitState {
  return state;
}

/**
 * Ensure WebZjs Keys is initialized
 * - Idempotent: safe to call multiple times
 * - Asynchronous: returns a promise that resolves to the final state
 *
 * @returns Promise that resolves to 'ready'
 *
 * @example
 * ```typescript
 * await ensureInitialized();
 * const mnemonic = Mnemonic.generate(24);
 * ```
 */
export async function ensureInitialized(): Promise<InitState> {
  // If already initializing, return the existing promise
  if (initPromise) {
    return initPromise;
  }

  initPromise = (async () => {
    try {
      if (state === 'cold') {
        // Keys package doesn't require async initialization
        // but we maintain the same pattern for consistency
        console.log('[WebZjs Keys] Initialized');
        state = 'ready';
      }
      return state;
    } catch (error) {
      console.error('[WebZjs Keys] Initialization failed:', error);
      // Reset state and promise so next call can retry
      initPromise = null;
      state = 'cold';
      throw error;
    }
  })();

  return initPromise;
}

// Re-export all key management functionality
export { Mnemonic, KeyDerivation, ExtendedPrivateKey, ExtendedPublicKey, KeyType };
