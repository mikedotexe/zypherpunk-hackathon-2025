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
export async function initWasm(): Promise<void> {
  console.log('[WebZjs Keys] Initializing WebAssembly module...');

  // Simulate async initialization
  await new Promise(resolve => setTimeout(resolve, 50));

  console.log('[WebZjs Keys] WebAssembly module initialized');
}

/**
 * Key type enumeration
 */
export enum KeyType {
  /** Transparent address key (t-addr) */
  Transparent = 'transparent',
  /** Sapling shielded address key (z-addr) */
  Sapling = 'sapling',
  /** Orchard shielded address key (next-gen z-addr) */
  Orchard = 'orchard',
}

/**
 * Extended private key (xprv)
 */
export class ExtendedPrivateKey {
  private key: Uint8Array;
  private chainCode: Uint8Array;

  constructor(key: Uint8Array, chainCode: Uint8Array) {
    this.key = key;
    this.chainCode = chainCode;
  }

  /**
   * Derive a child key at the given index
   * @param index - Derivation index (use hardened if >= 2^31)
   */
  deriveChild(index: number): ExtendedPrivateKey {
    console.log(`[WebZjs Keys] Deriving child key at index ${index}...`);
    // TODO: Implement BIP32 derivation
    return new ExtendedPrivateKey(this.key, this.chainCode);
  }

  /**
   * Get the corresponding public key
   */
  toPublicKey(): ExtendedPublicKey {
    console.log('[WebZjs Keys] Converting to public key...');
    // TODO: Implement public key derivation
    return new ExtendedPublicKey(new Uint8Array(33), this.chainCode);
  }

  /**
   * Export as bytes
   */
  toBytes(): Uint8Array {
    return this.key;
  }
}

/**
 * Extended public key (xpub)
 */
export class ExtendedPublicKey {
  private key: Uint8Array;
  private chainCode: Uint8Array;

  constructor(key: Uint8Array, chainCode: Uint8Array) {
    this.key = key;
    this.chainCode = chainCode;
  }

  /**
   * Derive a child public key at the given index
   * @param index - Derivation index (must be non-hardened, < 2^31)
   */
  deriveChild(index: number): ExtendedPublicKey {
    if (index >= 2 ** 31) {
      throw new Error('Cannot derive hardened child from public key');
    }
    console.log(`[WebZjs Keys] Deriving child public key at index ${index}...`);
    // TODO: Implement BIP32 public derivation
    return new ExtendedPublicKey(this.key, this.chainCode);
  }

  /**
   * Export as bytes
   */
  toBytes(): Uint8Array {
    return this.key;
  }

  /**
   * Get address string for this public key
   */
  toAddress(keyType: KeyType = KeyType.Transparent): string {
    // TODO: Implement address encoding
    switch (keyType) {
      case KeyType.Transparent:
        return 't1...'; // Placeholder
      case KeyType.Sapling:
        return 'zs1...'; // Placeholder
      case KeyType.Orchard:
        return 'u1...'; // Placeholder (unified address)
      default:
        throw new Error(`Unknown key type: ${keyType}`);
    }
  }
}

/**
 * Mnemonic phrase generator and validator
 */
export class Mnemonic {
  /**
   * Generate a new random mnemonic phrase
   * @param wordCount - Number of words (12, 15, 18, 21, or 24)
   * @returns BIP39 mnemonic phrase
   */
  static generate(wordCount: 12 | 15 | 18 | 21 | 24 = 24): string {
    console.log(`[WebZjs Keys] Generating ${wordCount}-word mnemonic...`);
    // TODO: Implement BIP39 mnemonic generation
    return 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';
  }

  /**
   * Validate a mnemonic phrase
   * @param phrase - Space-separated mnemonic words
   * @returns true if valid BIP39 mnemonic
   */
  static validate(phrase: string): boolean {
    console.log('[WebZjs Keys] Validating mnemonic...');
    // TODO: Implement BIP39 validation
    const words = phrase.trim().split(/\s+/);
    return [12, 15, 18, 21, 24].includes(words.length);
  }

  /**
   * Convert mnemonic to seed bytes
   * @param phrase - Mnemonic phrase
   * @param passphrase - Optional passphrase for additional security
   * @returns 64-byte seed
   */
  static toSeed(phrase: string, passphrase: string = ''): Uint8Array {
    if (!Mnemonic.validate(phrase)) {
      throw new Error('Invalid mnemonic phrase');
    }
    console.log(`[WebZjs Keys] Converting mnemonic to seed (passphrase: ${passphrase ? 'yes' : 'no'})...`);
    // TODO: Implement BIP39 seed derivation
    return new Uint8Array(64);
  }

  /**
   * Derive master key from mnemonic
   * @param phrase - Mnemonic phrase
   * @param passphrase - Optional passphrase
   * @returns Master extended private key
   */
  static toMasterKey(phrase: string, passphrase: string = ''): ExtendedPrivateKey {
    const seed = Mnemonic.toSeed(phrase, passphrase);
    console.log('[WebZjs Keys] Deriving master key from seed...');
    // TODO: Implement BIP32 master key derivation
    return new ExtendedPrivateKey(seed.slice(0, 32), seed.slice(32, 64));
  }
}

/**
 * Key derivation utilities
 */
export class KeyDerivation {
  /**
   * Standard Zcash derivation path: m/32'/133'/account'
   * @param account - Account number
   * @returns BIP44 derivation path
   */
  static getZcashPath(account: number = 0): string {
    return `m/32'/133'/${account}'`;
  }

  /**
   * Parse derivation path string
   * @param path - BIP32 path (e.g., "m/44'/133'/0'/0/0")
   * @returns Array of derivation indices
   */
  static parsePath(path: string): number[] {
    const segments = path.split('/');
    if (segments[0] !== 'm') {
      throw new Error('Path must start with "m"');
    }

    return segments.slice(1).map(segment => {
      const hardened = segment.endsWith("'");
      const index = parseInt(hardened ? segment.slice(0, -1) : segment, 10);
      return hardened ? index + 2 ** 31 : index;
    });
  }

  /**
   * Derive key at path
   * @param masterKey - Master extended private key
   * @param path - Derivation path
   * @returns Derived extended private key
   */
  static derive(masterKey: ExtendedPrivateKey, path: string): ExtendedPrivateKey {
    const indices = KeyDerivation.parsePath(path);
    let key = masterKey;

    for (const index of indices) {
      key = key.deriveChild(index);
    }

    return key;
  }
}

/**
 * Check if the environment supports cryptographic operations
 */
export function isCryptoAvailable(): boolean {
  return typeof crypto !== 'undefined' &&
         typeof crypto.subtle !== 'undefined';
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
  KeyType,
  ExtendedPrivateKey,
  ExtendedPublicKey,
  Mnemonic,
  KeyDerivation,
  isCryptoAvailable,
  getVersion,
};
