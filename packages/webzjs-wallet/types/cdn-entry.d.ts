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
export declare function initWasm(): Promise<void>;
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
export declare function initThreadPool(numThreads?: number): Promise<void>;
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
export declare class ZcashWallet {
    private config;
    private initialized;
    constructor(config?: WalletConfig);
    /**
     * Initialize the wallet
     * Must be called after initWasm() and initThreadPool()
     */
    initialize(): Promise<void>;
    /**
     * Create a new wallet from a seed phrase
     */
    createFromSeed(seedPhrase: string): Promise<void>;
    /**
     * Get wallet balance
     */
    getBalance(): Promise<{
        transparent: bigint;
        shielded: bigint;
    }>;
    /**
     * Sync wallet with the blockchain
     */
    sync(): Promise<void>;
}
/**
 * Check if the environment supports Cross-Origin Isolation
 * @returns true if COI is enabled (SharedArrayBuffer available)
 */
export declare function isCrossOriginIsolated(): boolean;
/**
 * Get library version
 */
export declare function getVersion(): string;
declare const _default: {
    initWasm: typeof initWasm;
    initThreadPool: typeof initThreadPool;
    ZcashWallet: typeof ZcashWallet;
    isCrossOriginIsolated: typeof isCrossOriginIsolated;
    getVersion: typeof getVersion;
};
export default _default;
