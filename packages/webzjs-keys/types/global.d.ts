/**
 * Global type definitions for IIFE build
 *
 * When loading WebZjs Keys via CDN with a <script> tag,
 * the library is exposed as a global variable: window.WebZjsKeys
 */

import {
  KeyType,
  ExtendedPrivateKey,
  ExtendedPublicKey,
  Mnemonic,
  KeyDerivation,
} from '../src/cdn-entry';

declare global {
  interface Window {
    /**
     * WebZjs Keys global API (IIFE build)
     */
    WebZjsKeys: {
      /**
       * Initialize the WebAssembly module
       * MUST be called before any other operations
       */
      initWasm(): Promise<void>;

      /**
       * Key type enumeration
       */
      KeyType: typeof KeyType;

      /**
       * Extended private key class
       */
      ExtendedPrivateKey: typeof ExtendedPrivateKey;

      /**
       * Extended public key class
       */
      ExtendedPublicKey: typeof ExtendedPublicKey;

      /**
       * Mnemonic phrase utilities
       */
      Mnemonic: typeof Mnemonic;

      /**
       * Key derivation utilities
       */
      KeyDerivation: typeof KeyDerivation;

      /**
       * Check if crypto is available
       */
      isCryptoAvailable(): boolean;

      /**
       * Get library version
       */
      getVersion(): string;
    };
  }
}

// Ensure this file is treated as a module
export {};
