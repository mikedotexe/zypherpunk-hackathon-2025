/**
 * CDN Entry Point for WebZjs Wallet
 *
 * This file serves as the entry point for CJS and IIFE builds that can be
 * loaded via CDN or included directly in web pages without a bundler.
 *
 * @module webzjs-wallet/cdn
 */

/**
 * Initialize the WebAssembly module
 * MUST be called before any other wallet operations
 *
 * @returns Promise that resolves when WASM is initialized
 * @example
 * await initWasm();
 */
export async function initWasm(): Promise<void> {
  // TODO: This will call the actual wasm-bindgen initialization
  // from the WebZjs rust compiled code
  // For now, this is a placeholder implementation
  console.log('[WebZjs Wallet] Initializing WebAssembly module...');

  // Simulate async initialization
  await new Promise(resolve => setTimeout(resolve, 100));

  console.log('[WebZjs Wallet] WebAssembly module initialized');
}

/**
 * Initialize the thread pool for parallel computation
 * Required for optimal performance with zk-SNARK proving
 *
 * @param numThreads - Number of worker threads to spawn (default: navigator.hardwareConcurrency || 4)
 * @returns Promise that resolves when thread pool is ready
 * @example
 * await initThreadPool(8); // Use 8 threads
 *
 * @remarks
 * This requires Cross-Origin Isolation (COOP/COEP headers) for SharedArrayBuffer support.
 * Without COI, the library falls back to single-threaded mode (slower).
 */
export async function initThreadPool(numThreads?: number): Promise<void> {
  const threads = numThreads || (typeof navigator !== 'undefined' ? navigator.hardwareConcurrency : 4) || 4;

  console.log(`[WebZjs Wallet] Initializing thread pool with ${threads} threads...`);

  // Check for SharedArrayBuffer support (requires COOP/COEP)
  if (typeof SharedArrayBuffer === 'undefined') {
    console.warn(
      '[WebZjs Wallet] SharedArrayBuffer is not available. ' +
      'This means your page is not Cross-Origin Isolated. ' +
      'Performance will be degraded (single-threaded mode). ' +
      'To enable multi-threading, add these headers:\n' +
      '  Cross-Origin-Opener-Policy: same-origin\n' +
      '  Cross-Origin-Embedder-Policy: require-corp'
    );
    return;
  }

  // Simulate thread pool initialization
  await new Promise(resolve => setTimeout(resolve, 100));

  console.log(`[WebZjs Wallet] Thread pool initialized with ${threads} threads`);
}

/**
 * Wallet configuration options
 */
export interface WalletConfig {
  /**
   * gRPC-web proxy endpoint for lightwalletd
   * @default "https://zcash-mainnet.chainsafe.dev"
   */
  rpcEndpoint?: string;

  /**
   * Network to use (mainnet or testnet)
   * @default "mainnet"
   */
  network?: 'mainnet' | 'testnet';

  /**
   * Enable verbose logging
   * @default false
   */
  debug?: boolean;
}

/**
 * Zcash Wallet class
 * Provides functionality for creating and managing Zcash wallets
 */
export class ZcashWallet {
  private config: Required<WalletConfig>;
  private initialized: boolean = false;

  constructor(config: WalletConfig = {}) {
    this.config = {
      rpcEndpoint: config.rpcEndpoint || 'https://zcash-mainnet.chainsafe.dev',
      network: config.network || 'mainnet',
      debug: config.debug || false,
    };
  }

  /**
   * Initialize the wallet
   * Must be called after initWasm() and initThreadPool()
   */
  async initialize(): Promise<void> {
    if (this.initialized) {
      throw new Error('Wallet already initialized');
    }

    if (this.config.debug) {
      console.log('[WebZjs Wallet] Initializing wallet with config:', this.config);
    }

    // TODO: Connect to gRPC-web proxy
    // TODO: Initialize wallet state

    this.initialized = true;
    console.log('[WebZjs Wallet] Wallet initialized successfully');
  }

  /**
   * Create a new wallet from a seed phrase
   */
  async createFromSeed(seedPhrase: string): Promise<void> {
    if (!this.initialized) {
      throw new Error('Wallet not initialized. Call initialize() first.');
    }

    console.log(`[WebZjs Wallet] Creating wallet from seed phrase (${seedPhrase.length} chars)...`);
    // TODO: Implement seed-based wallet creation
  }

  /**
   * Get wallet balance
   */
  async getBalance(): Promise<{ transparent: bigint; shielded: bigint }> {
    if (!this.initialized) {
      throw new Error('Wallet not initialized. Call initialize() first.');
    }

    // TODO: Implement balance fetching
    return { transparent: 0n, shielded: 0n };
  }

  /**
   * Sync wallet with the blockchain
   */
  async sync(): Promise<void> {
    if (!this.initialized) {
      throw new Error('Wallet not initialized. Call initialize() first.');
    }

    console.log('[WebZjs Wallet] Syncing wallet...');
    // TODO: Implement blockchain sync
  }
}

/**
 * Check if the environment supports Cross-Origin Isolation
 * @returns true if COI is enabled (SharedArrayBuffer available)
 */
export function isCrossOriginIsolated(): boolean {
  return typeof SharedArrayBuffer !== 'undefined' &&
         (typeof crossOriginIsolated === 'undefined' || crossOriginIsolated === true);
}

/**
 * Get library version
 */
export function getVersion(): string {
  return '0.1.0';
}

// Export all public APIs
export default {
  initWasm,
  initThreadPool,
  ZcashWallet,
  isCrossOriginIsolated,
  getVersion,
};
