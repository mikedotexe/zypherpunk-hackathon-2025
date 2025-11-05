/**
 * Safe initialization wrapper for WebZjs Wallet
 * Provides idempotent initialization with state tracking and feature detection
 */
import { ZcashWallet } from './cdn-entry';
type InitState = 'cold' | 'wasm' | 'threads';
/**
 * Get the current initialization state
 * @returns Current state: 'cold' (not started), 'wasm' (basic init), or 'threads' (full multi-threading)
 */
export declare function getInitState(): InitState;
/**
 * Check if multi-threading is supported in the current environment
 * Requires both Cross-Origin Isolation and hardware concurrency info
 * @returns true if SharedArrayBuffer and crossOriginIsolated are available
 */
export declare function threadsSupported(): boolean;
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
export declare function ensureInitialized(): Promise<InitState>;
export { ZcashWallet };
/**
 * Check if the current environment is Cross-Origin Isolated
 * This is required for SharedArrayBuffer and multi-threading
 * @returns true if COI is enabled
 */
export declare function isCrossOriginIsolated(): boolean;
