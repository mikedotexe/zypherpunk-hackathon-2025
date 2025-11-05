/**
 * CDN Entry Point for WebZjs Keys
 *
 * This file serves as the entry point for CJS and IIFE builds that can be
 * loaded via CDN or included directly in web pages without a bundler.
 *
 * @module webzjs-keys/cdn
 */
/**
 * Initialize the WebAssembly module for key operations
 * MUST be called before any key operations
 *
 * @returns Promise that resolves when WASM is initialized
 * @example
 * await initWasm();
 */
export declare function initWasm(): Promise<void>;
/**
 * Key type enumeration
 */
export declare enum KeyType {
    /** Transparent address key (t-addr) */
    Transparent = "transparent",
    /** Sapling shielded address key (z-addr) */
    Sapling = "sapling",
    /** Orchard shielded address key (next-gen z-addr) */
    Orchard = "orchard"
}
/**
 * Extended private key (xprv)
 */
export declare class ExtendedPrivateKey {
    private key;
    private chainCode;
    constructor(key: Uint8Array, chainCode: Uint8Array);
    /**
     * Derive a child key at the given index
     * @param index - Derivation index (use hardened if >= 2^31)
     */
    deriveChild(index: number): ExtendedPrivateKey;
    /**
     * Get the corresponding public key
     */
    toPublicKey(): ExtendedPublicKey;
    /**
     * Export as bytes
     */
    toBytes(): Uint8Array;
}
/**
 * Extended public key (xpub)
 */
export declare class ExtendedPublicKey {
    private key;
    private chainCode;
    constructor(key: Uint8Array, chainCode: Uint8Array);
    /**
     * Derive a child public key at the given index
     * @param index - Derivation index (must be non-hardened, < 2^31)
     */
    deriveChild(index: number): ExtendedPublicKey;
    /**
     * Export as bytes
     */
    toBytes(): Uint8Array;
    /**
     * Get address string for this public key
     */
    toAddress(keyType?: KeyType): string;
}
/**
 * Mnemonic phrase generator and validator
 */
export declare class Mnemonic {
    /**
     * Generate a new random mnemonic phrase
     * @param wordCount - Number of words (12, 15, 18, 21, or 24)
     * @returns BIP39 mnemonic phrase
     */
    static generate(wordCount?: 12 | 15 | 18 | 21 | 24): string;
    /**
     * Validate a mnemonic phrase
     * @param phrase - Space-separated mnemonic words
     * @returns true if valid BIP39 mnemonic
     */
    static validate(phrase: string): boolean;
    /**
     * Convert mnemonic to seed bytes
     * @param phrase - Mnemonic phrase
     * @param passphrase - Optional passphrase for additional security
     * @returns 64-byte seed
     */
    static toSeed(phrase: string, passphrase?: string): Uint8Array;
    /**
     * Derive master key from mnemonic
     * @param phrase - Mnemonic phrase
     * @param passphrase - Optional passphrase
     * @returns Master extended private key
     */
    static toMasterKey(phrase: string, passphrase?: string): ExtendedPrivateKey;
}
/**
 * Key derivation utilities
 */
export declare class KeyDerivation {
    /**
     * Standard Zcash derivation path: m/32'/133'/account'
     * @param account - Account number
     * @returns BIP44 derivation path
     */
    static getZcashPath(account?: number): string;
    /**
     * Parse derivation path string
     * @param path - BIP32 path (e.g., "m/44'/133'/0'/0/0")
     * @returns Array of derivation indices
     */
    static parsePath(path: string): number[];
    /**
     * Derive key at path
     * @param masterKey - Master extended private key
     * @param path - Derivation path
     * @returns Derived extended private key
     */
    static derive(masterKey: ExtendedPrivateKey, path: string): ExtendedPrivateKey;
}
/**
 * Check if the environment supports cryptographic operations
 */
export declare function isCryptoAvailable(): boolean;
/**
 * Get library version
 */
export declare function getVersion(): string;
declare const _default: {
    initWasm: typeof initWasm;
    KeyType: typeof KeyType;
    ExtendedPrivateKey: typeof ExtendedPrivateKey;
    ExtendedPublicKey: typeof ExtendedPublicKey;
    Mnemonic: typeof Mnemonic;
    KeyDerivation: typeof KeyDerivation;
    isCryptoAvailable: typeof isCryptoAvailable;
    getVersion: typeof getVersion;
};
export default _default;
