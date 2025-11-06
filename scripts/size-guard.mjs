#!/usr/bin/env node
/**
 * Size guard for WebZjs CDN bundles
 * Validates that IIFE bundle sizes don't exceed specified limits
 */

import { statSync } from 'node:fs'
import { resolve } from 'node:path'

const limits = {
  'packages/webzjs-wallet/dist/webzjs-wallet.iife.js': 9_000_000,
  'packages/webzjs-keys/dist/webzjs-keys.iife.js': 2_000_000
}

let ok = true
for (const [file, cap] of Object.entries(limits)) {
  try {
    const size = statSync(resolve(file)).size
    if (size > cap) {
      console.error(`FAIL ${file} = ${size} > ${cap}`)
      ok = false
    } else {
      console.log(`OK   ${file} = ${size} <= ${cap}`)
    }
  } catch (err) {
    console.error(`ERROR ${file}: ${err.message}`)
    ok = false
  }
}

process.exit(ok ? 0 : 1)
