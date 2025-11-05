/**
 * Safe initialization wrapper for WebZjs Keys
 * Provides idempotent initialization with state tracking
 */
import { Mnemonic, KeyDerivation, ExtendedPrivateKey, ExtendedPublicKey, KeyType } from './cdn-entry';
type InitState = 'cold' | 'ready';
/**
 * Get the current initialization state
 * @returns Current state: 'cold' (not started) or 'ready'
 */
export declare function getInitState(): InitState;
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
export declare function ensureInitialized(): Promise<InitState>;
export { Mnemonic, KeyDerivation, ExtendedPrivateKey, ExtendedPublicKey, KeyType };
