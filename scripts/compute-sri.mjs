#!/usr/bin/env node
/**
 * Compute Subresource Integrity (SRI) hashes for IIFE builds
 * Enables secure CDN usage with <script integrity="..."> tags
 */

import { createHash } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const files = [
  'packages/webzjs-wallet/dist/webzjs-wallet.global.js',
  'packages/webzjs-keys/dist/webzjs-keys.global.js',
];

console.log('Computing SRI hashes for CDN builds...\n');

let allExist = true;

for (const file of files) {
  const absPath = resolve(process.cwd(), file);

  if (!existsSync(absPath)) {
    console.error(`❌ File not found: ${file}`);
    allExist = false;
    continue;
  }

  const buffer = readFileSync(absPath);
  const hash = createHash('sha384').update(buffer).digest('base64');
  const sizeMB = (buffer.length / (1024 * 1024)).toFixed(2);

  console.log(`✅ ${file}`);
  console.log(`   Size: ${sizeMB} MB`);
  console.log(`   integrity="sha384-${hash}"`);
  console.log('');
}

if (!allExist) {
  console.error('Some files were not found. Run yarn build:all first.');
  process.exit(1);
}

console.log('Usage in HTML:');
console.log('<script');
console.log('  src="https://cdn.jsdelivr.net/npm/@chainsafe/webzjs-wallet@0.1.0/dist/webzjs-wallet.iife.min.js"');
console.log('  integrity="sha384-..."');
console.log('  crossorigin="anonymous"');
console.log('></script>');
