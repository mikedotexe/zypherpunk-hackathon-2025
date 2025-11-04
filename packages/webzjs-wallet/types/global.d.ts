/**
 * Global type definitions for IIFE build
 *
 * When loading WebZjs Wallet via CDN with a <script> tag,
 * the library is exposed as a global variable: window.WebZjsWallet
 */

import { WalletConfig, ZcashWallet } from '../src/cdn-entry';

declare global {
  interface Window {
    /**
     * WebZjs Wallet global API (IIFE build)
     */
    WebZjsWallet: {
      /**
       * Initialize the WebAssembly module
       * MUST be called before any other operations
       */
      initWasm(): Promise<void>;

      /**
       * Initialize the thread pool for parallel computation
       * @param numThreads - Number of threads (default: navigator.hardwareConcurrency)
       */
      initThreadPool(numThreads?: number): Promise<void>;

      /**
       * Zcash Wallet class
       */
      ZcashWallet: typeof ZcashWallet;

      /**
       * Check if Cross-Origin Isolation is enabled
       */
      isCrossOriginIsolated(): boolean;

      /**
       * Get library version
       */
      getVersion(): string;
    };
  }
}

// Ensure this file is treated as a module
export {};
