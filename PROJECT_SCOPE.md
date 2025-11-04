I want to do a hackathon to: 

Core contributions to Zcash

---

Can you find the canonical JavaScript library? I'd like to make it build to CJS and an IIFE so it can be used as a static import from a CDN

---

Short answer: there isn’t an official ECC JavaScript SDK today (their “Official Zcash Wallet SDKs” are Kotlin/Swift). The de‑facto canonical JS library is ChainSafe’s WebZjs (actively developed with community grants) — it’s the only browser‑focused JS/TS SDK covering shielded usage and lightwalletd.  ￼

Below is a drop‑in Rollup build that adds CJS and IIFE outputs suitable for CDN static import, plus a tiny entry file that flattens exports for the IIFE global.

⸻

rollup.config.mjs  (entire file)

// Rollup build for @chainsafe/webzjs-wallet and @chainsafe/webzjs-keys
// Outputs CJS and IIFE (single-file, wasm + workers inlined for CDN use).

import path from "node:path";
import json from "@rollup/plugin-json";
import nodeResolve from "@rollup/plugin-node-resolve";
import commonjs from "@rollup/plugin-commonjs";
import typescript from "@rollup/plugin-typescript";
import replace from "@rollup/plugin-replace";
import wasm from "@rollup/plugin-wasm";
import workerLoader from "rollup-plugin-web-worker-loader";
import { terser } from "rollup-plugin-terser";

function pkg(dir) {
  return {
    dir,
    // cdn-friendly single-file builds
    inlineDynamicImports: true,
    // set a sane default context across node/browser
    context: "globalThis",
    // avoid noisy eval warnings from wasm glue, etc.
    onwarn(warning, warn) {
      if (warning.code === "EVAL") return;
      warn(warning);
    },
    plugins: [
      // browsers, no Node builtins; resolve TS/JS/wasm entry points
      nodeResolve({ browser: true, preferBuiltins: false }),
      commonjs(),
      json(),
      // let packages look up process.env.NODE_ENV etc
      replace({
        preventAssignment: true,
        "process.env.NODE_ENV": JSON.stringify(
          process.env.NODE_ENV || "production"
        ),
      }),
      // compile TS sources in package
      typescript({
        tsconfig: path.join(dir, "tsconfig.json"),
        // fall back if package tsconfig doesn't exist
        tsconfigDefaults: {
          compilerOptions: {
            target: "ES2020",
            module: "ESNext",
            moduleResolution: "Bundler",
            declaration: false,
            sourceMap: true,
            strict: true,
            lib: ["ES2020", "DOM"],
          },
        },
      }),
      // inline .wasm as base64 into the bundle
      // (Increase maxFileSize to accommodate librustzcash-sized artifacts)
      wasm({ maxFileSize: 100_000_000 }),
      // inline any Workers used by the wallet/keys packages
      workerLoader({
        inline: true,          // emit as Blob URL inside the same file
        targetPlatform: "browser",
        preserveSource: false,
        sourceMap: true,
      }),
      terser({
        format: { comments: false },
        compress: { passes: 2 },
        mangle: true,
      }),
    ],
    treeshake: { moduleSideEffects: "no-external" },
  };
}

function outputs(distBase, globalName) {
  return [
    {
      file: `${distBase}.cjs`,
      format: "cjs",
      exports: "named",
      sourcemap: true,
      generatedCode: { constBindings: true },
    },
    {
      file: `${distBase}.iife.js`,
      format: "iife",
      name: globalName, // window[globalName]
      sourcemap: true,
      generatedCode: { constBindings: true },
    },
  ];
}

// Wallet build (exports WebZjs.* for the IIFE global)
const walletDir = path.resolve("packages", "webzjs-wallet");
const wallet = {
  ...pkg(walletDir),
  input: path.join(walletDir, "src", "cdn-entry.ts"),
  output: outputs(
    path.join(walletDir, "dist", "webzjs-wallet"),
    "WebZjs"
  ),
};

// Keys build (lightweight; good as a standalone CDN bundle too)
const keysDir = path.resolve("packages", "webzjs-keys");
const keys = {
  ...pkg(keysDir),
  input: path.join(keysDir, "src", "cdn-entry.ts"),
  output: outputs(path.join(keysDir, "dist", "webzjs-keys"), "WebZjsKeys"),
};

export default [wallet, keys];


⸻

packages/webzjs-wallet/src/cdn-entry.ts  (entire file)

// Flattened, named exports for the IIFE global (window.WebZjs)
import initWasm, { initThreadPool, WebWallet } from "./index";

export { initWasm, initThreadPool, WebWallet };

packages/webzjs-keys/src/cdn-entry.ts  (entire file)

// Re-export keys API under a clean global for IIFE (window.WebZjsKeys)
export * from "./index";


⸻

How to use

Build prerequisites (unchanged): the repo uses Rust/wasm-pack to produce the wasm, then JS packages. Run their existing build first; it places artifacts under packages/….  ￼

# from repo root
just build           # builds wasm (per README)
pnpm i || yarn       # install JS deps
npx rollup -c        # produce CJS + IIFE bundles into packages/*/dist

CDN import (IIFE) — after you publish @chainsafe/webzjs-wallet with the new files:

<script src="https://cdn.jsdelivr.net/npm/@chainsafe/webzjs-wallet@X.Y.Z/dist/webzjs-wallet.iife.js"></script>
<script>
(async () => {
  // If you need multithreading, your page must be cross‑origin isolated (COOP+COEP).
  // Otherwise, skip initThreadPool and stay single-threaded.
  await WebZjs.initWasm();
  // WebZjs.initThreadPool(n); // requires crossOriginIsolated
  const wallet = new WebZjs.WebWallet("main", "https://zcash-mainnet.chainsafe.dev", 1);
  // ...
})();
</script>

Node (CJS):

const { initWasm, initThreadPool, WebWallet } =
  require("@chainsafe/webzjs-wallet/dist/webzjs-wallet.cjs");

(async () => {
  await initWasm();
  // initThreadPool(...) // not applicable in Node
  const w = new WebWallet("main", "https://zcash-mainnet.chainsafe.dev", 1);
})();


⸻

Notes
  •  Why these plugins?
  •  @rollup/plugin-wasm inlines the .wasm as base64 so the IIFE is a single file (no extra fetch), which is critical for COEP/“require‑corp” setups and CDN static inclusion.  ￼
  •  rollup-plugin-web-worker-loader inlines workers as Blob URLs, avoiding separate worker files when loaded from a CDN.  ￼
  •  Threads / initThreadPool
WebAssembly threads (and SharedArrayBuffer) only work when the page is cross‑origin isolated (COOP+COEP). If you don’t control the host headers, skip threads; the IIFE still works single‑threaded.  ￼
  •  Alternatives (transparent‑only / legacy)
If you truly only need transparent txs, there are older JS libs like zcash-bitcore-lib or forks of bitcoinjs-lib that can be CDN‑loaded trivially, but they’re not current and do not cover shielded flows. Use WebZjs for shielded/lightwalletd.  ￼
  •  Status check / provenance
ECC’s “Official SDKs” are Android/iOS; no first‑party JS. WebZjs is the active, community‑funded browser SDK (repo + forum updates + npm packages).  ￼

---

What do you think about these takes and can they help us

---

Engineering Roadmap for Zcash Web SDK Integration and Core Contribution
Executive Summary: From Hackathon Concept to Core Zcash Contribution
This report provides a definitive engineering plan for a hackathon focused on Zcash. It identifies the canonical JavaScript library as ChainSafe's WebZjs  and delivers the tactical build-and-integration plans necessary to produce CommonJS (CJS) and Immediately Invoked Function Expression (IIFE) artifacts for CDN use.
The central architectural finding is that WebZjs is not a traditional JavaScript library. It is a high-performance Rust-to-WebAssembly (Wasm) library. This architecture is a direct response to the immense computational demands of Zcash's zero-knowledge proofs (zk-SNARKs). This fact dictates the entire build and integration process; the task is not a simple "build" but an advanced "bundling and integration" challenge.
This report provides the precise, two-stage process for generating the IIFE (CDN) build using wasm-pack and Rollup , a direct guide for the CJS build , and a technical brief for a principal engineer on critical (and non-obvious) pitfalls. These include the mandatory asynchronous initialization, multi-threading management, and external gRPC-web dependencies required for the library to function.
Finally, this analysis outlines a strategic path to transform this hackathon project into a "core contribution" by engaging with the WebZjs maintainers  and integrating the new build process into the official repository, thereby providing lasting value to the entire Zcash web ecosystem.
I. Identification and Architectural Analysis of the Canonical Zcash SDK
This section definitively identifies the correct library for a hackathon focused on shielded Zcash development and analyzes its underlying architecture. A prerequisite for modifying the build process is understanding why the library is architected in its current form.
A. The Canonical Library: ChainSafe WebZjs
The canonical JavaScript library for modern, shielded Zcash development is WebZjs, developed by ChainSafe.
This identification is based on several key factors:
 * Grant-Funded Mandate: WebZjs is officially "the first JavaScript SDK for Zcash". Its development was funded through grants from the Zcash Foundation (ZFND) and MetaMask , confirming its role as the designated library for this purpose.
 * Focus on Shielded Privacy: The library's core purpose is to enable "Zcash privacy features" , "fully shielded send/receive" , and "native support for Zcash's PCZT transactions"  within a browser environment. This aligns perfectly with the core value proposition of Zcash.
 * Modern and Maintained: WebZjs is actively maintained by ChainSafe  and serves as the foundational technology for the official Zcash MetaMask Snap , a critical piece of modern Zcash infrastructure.
This assessment disqualifies other "Zcash-related" JavaScript libraries. For instance, @mayaprotocol/zcash-js is a library purpose-built for the Maya Protocol and, critically, only supports transparent transactions. It lacks the core shielded (zk-SNARK) functionality, rendering it unsuitable for a "core" Zcash contribution. Other repositories, like ZcashFoundation/zecwallet, are full-node desktop applications built with Electron , not reusable JavaScript libraries.
The Zcash ecosystem is primarily bifurcated between two main entities: the Electric Coin Company (ECC), which created Zcash , and the Zcash Foundation (ZFND), a public charity that builds privacy infrastructure. The original full node, zcashd, is a C++ codebase. However, the modern, alternative full-node implementation, zebra, is written in Rust. WebZjs, also built in Rust , signals a clear ecosystem-wide trend toward Rust for high-performance, high-security components. This hackathon project thus integrates with this modern, Rust-centric toolchain.
Table 1: Zcash Ecosystem Key Repository Analysis
| Repository | Maintainer | Primary Language | Core Purpose |
|---|---|---|---|
| zcash/zcash | Electric Coin Co. (ECC) | C++ | Legacy Full Node (zcashd)  |
| ZcashFoundation/zebra | Zcash Foundation (ZFND) | Rust | Modern Full Node Implementation |
| zc[span_50](start_span)[span_50](end_span)ash/librustzcash | Electric Coin Co. (ECC) | Rust | Core Zcash cryptography library (a dependency for WebZjs)  |
| ChainSafe/WebZjs | ChainSafe (ZFND-funded) | Rust / Wasm / TS | Canonical JS/Browser SDK (Shielded) |
| ECC/zcash-android-wallet-sdk | Electric Coin Co. (ECC) | Kotlin | Native Mobile SDK (Android)  |
| ECC/zcash-swift-wallet-sdk | Electric Coin Co. (ECC) | Swift | Native Mobile SDK (iOS)  |
| @mayaprotocol/zcash-js | Maya Protocol | TypeScript | 3rd-Party Library (Transparent-only) |
B. The Core Architectural Challenge: The Rust-to-Wasm Pipeline
The primary request is for a "JavaScript library," but this assumes a standard architecture. WebZjs is, in fact, a Rust library compiled to WebAssembly (Wasm), which is then controlled by a thin JavaScript/TypeScript wrapper.
This architectural choice is non-negotiable due to the performance history of Zcash in the browser. The computational requirements for Zcash—specifically generating zk-SNARKs (a process called "proving")—are immense and memory-heavy.
A previous, well-documented attempt at a Wasm-based light client (zecwallet-lite web) was deprecated precisely because it failed to overcome these performance hurdles. A post-mortem on the zecwallet-lite web wallet revealed it was "excruciatingly slow". The failure was attributed to two main factors:
 * Wasm was single-threaded, which was "not very efficient".
 * The zk-proof construction for outgoing transactions was "very very slow in the browser or WASM".
 * Users also expressed security concerns, stating they "didn’t 'trust the web browser to keep my private transactions private'".
WebZjs was architected specifically to solve these historical failures. The library's key performance feature is its implementation of "Wasm-native parallelism" via Web Workers. The WebZjs quickstart guide mandates the call to initThreadPool(8). This function spawns a pool of Web Workers, allowing WebZjs to parallelize the "excruciatingly slow" sync and proving tasks across multiple CPU cores, thereby achieving a "linear speed-up".
This means WebZjs is not a simple library; it is a high-performance, multi-threaded computation engine running in the browser. Its default build process is designed for integration into modern, module-aware web applications. The request to create standalone CJS and IIFE builds constitutes a new feature that requires modifying this advanced build pipeline, which is based on the wasm-pack toolchain.
II. Hackathon Tactical Plan: Generating CJS and IIFE Artifacts
This section provides the core tactical plan for the hackathon. It presents two distinct, step-by-step guides for producing the CJS and IIFE build artifacts.
A. Analysis of wasm-pack Build Targets
The wasm-pack build command is the heart of the operation. It compiles the Rust crate into a Wasm file and a JavaScript "glue" file. The --target flag dictates the format of that JS file. The hackathon's goals map directly to these targets, though the IIFE path is a two-step process.
Table 2: wasm-pack Build Target Analysis for WebZjs
| Target Flag | JS Output Format | Key Characteristic | Use Case |
|---|---|---|---|
| --target nodejs | CommonJS (CJS) | Generates a .js file using require() and module.exports. | Directly solves the CJS requirement. |
| --target bundler | ES Module (ESM) | The default. Designed to be consumed by a bundler like Webpack or Rollup. | Not a final product; an intermediate step. |
| --target web | ES Module (ESM) | Similar to bundler, but designed to run directly in a browser via <script type="module">. | This is the recommended input for the IIFE build. |
| --target no-modules | Global variable (IIFE-like) | An older target for environments without modules. | Not recommended. It has known issues with modern JS features and bundlers. The web -> rollup path is superior. |
B. Guide 1: Generating the CommonJS (CJS) Artifact
This build is intended for Node.js environments or for older bundlers that expect CJS-formatted modules.
 * Objective: Produce a package.jso[span_10](start_span)[span_10](end_span)n, a webzjs.js (CJS), and a webzjs_bg.wasm file.
 * Step-by-Step Plan:
   * Clone the ChainSafe/WebZjs repository.
   * Install the Rust toolchain and wasm-pack per the Rust and Wasm documentation.
   * Navigate to the relevant Rust crate (e.g., packages/webzjs-wallet).
   * Execute the w[span_18](start_span)[span_18](end_span)asm-pack build command:
     # We specify 'nodejs' as the target and a custom output directory './dist-cjs'
# The --out-name 'webzjs' renames the output files 
wasm-pack build --target nodejs -[span_74](start_span)[span_74](end_span)-out-dir./dist-cjs --out-name webzjs

   * Result: The dist-cjs directory will contain the CJS module (webzjs.js), the Wasm binary (webzjs_bg.wasm), and a basic package.json.
 * Integration Code Suggestion (Node.js):
   // In a Node.js script (e.g., index.js)
const path = require('path');

// The 'default' export is the async init function
// Other exports (WebWallet, initThreadPool) are named
const zcash = require('./dist-cjs/webzjs');

// CRITICAL: Wasm requires asynchronous initialization.
// You cannot use the library directly at the top level.
async function main() {
  // The Wasm file path must be resolved relative to the script
  const wasmPath = path.resolve(__dirname, './dist-cjs/webzjs_bg.wasm');

  // Manually pass the Wasm module to the init function.
  // The CJS glue code may not find it automatically.
  await zcash.default(wasmPath); 

  // You must ALSO initialize the thread pool 
  // In Node.js, there is no 'navigator.hardwareConcurrency'
  const threads = 8; // Or require('os').cpus().length
  await zcash.initThreadPool(threads);

  console.log('Zcash librar[span_19](start_span)[span_19](end_span)y initialized for CJS.');

  // Now the library is ready to use
  // const wallet = new zcash.WebWallet(...); 
}

main().catch(console.error);

C. Guide 2: Generating the CDN-Ready IIFE Artifact
This is the more complex task. The goal is a single .js file that can be dropped into an HTML page, load itself onto the window object, and be ready for use.
This cannot be done in one step. It requires a two-stage pipeline:
 * Stage 1: wasm-pack (Compiles Rust to ESM) 
 * Stage 2: rollup (Bundles ESM and Wasm into a single IIFE)
 * Step-by-Step Plan:
   * Stage 1: Build the Web (ESM) Artifact
     # Build with the 'web' target, outputting to a temp directory
wasm-pack build --target web --out-dir./dist-web --out-nam[span_11](start_span)[span_11](end_span)e webzjs

   * Stage 2: Bundle the ESM into an IIFE using Rollup
     * Install Rollup and plugins: npm install --save-dev rollup @rollup/plugin-node-resolve @rollup/plugin-commonjs rollup-plugin-wasm
     * Create a rollup.config.js:
       import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import wasm from 'rollup-plugin-wasm'; // For inlining the.wasm file

export default {
  input: './dist-web/webzjs.js', // The ESM file from wasm-pack
  output: {
    file: './dist-cdn/webzjs.iife.js', // The final IIFE bundle
    format: 'iife', // The format requested
    name: 'Zcash', // The global var name, e.g., window.Zcash
    sourcemap: true,
    // This tells Rollup to bundle everything [span_87](start_span)[span_87](end_span)
    inlineDynamicImports: true, 
  },
  plugins:
};

   * Execute rollup -c
 * Integration Code Suggestion (HTML):
   <script src="https://my-cdn.com/webzjs.iife.js"></script>

<script>
  // The 'name' from rollup.config.js ('Zcash')
  // is now available on the window object
  console.log('Zcash library loaded:', window.Zcash);

  async function main() {
    // The IIFE exports the same async init functions
    // CRITICAL: Initialization is STILL ASYNCHRONOUS

    // 1. Init the Wasm binary (now inlined as Base64)
    await Zcash.default(); 

    // 2. Init the thread pool
    await Zcash.initThreadPool(navigator.hardwareConcurrency);

    console.log('Zcash library initialized from CDN!');

    // Now the library is ready to use.
    // NOTE: The gRPC-web proxy is a RUNTIME dependency.
    const wallet = new Zcash.WebWallet(
      "main",
      "https://zcash-mainnet.chainsafe.dev", // This URL MUST be provided 
      1
    );
    console.log('WebWallet instance created:', wallet);
  }

  // Run the main async function
  main().catch(console.error);
</script>

III. Technical Brief for the Principal Engineer: Wasm Integration and Pitfalls
This section provides the "code suggestions" requested, framed as a high-level risk analysis of the non-obvious traps that will be encountered when using the library, regardless of the build artifact.
A. Pitfall 1: The Asynchronous Initialization Imperative
 * The Problem: The Wasm module (the .wasm file, whether separate or inlined) must be downloaded, compiled by the browser, and instantiated before a single function can be called. This is an asynchronous barrier.
 * The Trap: Engineers will inevitably write code that fails at runtime:
   // This WILL NOT WORK
import { WebWallet } from '@chainsafe/webzjs-wallet';
// Throws "Wasm not initialized" or similar error
const wallet = new WebWallet(...); 

 * The Solution : The two initialization functions, initWasm() (often exported as default) and initThreadPool(N), must be await-ed once at application startup. This should be managed in a way that prevents re-initialization.
 * Code Suggestion (State Management Singleton Pattern):
   // In a central file, e.g., zcash-lib.ts

import initWasm, { 
  initThreadPool, 
  WebWallet 
} from '@chainsafe/webzjs-wallet';

// Type definition for the initialized library
interface ZcashApi {
  WebWallet: typeof WebWallet;
  //...other exports as needed
}

// A module-level promise that resolves with the initialized API
const initPromise = new Promise<ZcashApi>(async (resolve, reject) => {
  try {
    // 1. Init the Wasm binary
    await initWasm();

    // 2. Init the thread pool
    const threads = window.navigator.hardwareConcurrency |


| 8;
await initThreadPool(threads);
// 3. Resolve the promise with the now-usable functions
resolve({
WebWallet,
//...other exports
});
} catch (err) {
console.error("Failed to initialize Zcash Wasm module:", err);
reject(err);
}
});
/**
* Factory function to safely get an initialized Zcash API.
* This will wait for the initPromise to resolve
* but only run the initialization logic ONCE.
*/
export async function getZcashApi(): Promise<ZcashApi> {
return initPromise;
}
// --- In another file, e.g., wallet-component.ts ---
// import { getZcashApi } from './zcash-lib';
// async function setupWallet() {
//   const Zcash = await getZcashApi();
//   const wallet = new Zcash.WebWallet(
//     "main",
//     "https://zcash-mainnet.chainsafe.dev", // See Pitfall 3
//     1
//   );
// }
```
B. Pitfall 2: Forgetting the Thread Pool
 * The Problem: As established by the zecwallet-lite failure, single-threaded in-browser Zcash is "excruciatingly slow".
 * The Trap: An engineer might successfully call initWasm() but forget i[span_65](start_span)[span_65](end_span)nitThreadPool(). The library might still function, but it will run in a single-threaded fallback mode. This will result in bug reports of "syncing takes hours" or "the browser froze."
 * The Solution : initThreadPool() is not optional for a production application. It is the library's entire performance model, designed to parallelize the computationally expensive tasks. It must be treated as a mandatory initialization step, as shown in the pattern above.
C. Pitfall 3: The gRPC-web Proxy Dependency
 * The Problem: The CJS and IIFE builds are not self-contained from a network perspective. The WebWallet class is a light client, meaning it does not run a full Zcash node.
 * The Trap: An engineer will successfully initialize the Wasm module, create a WebWallet instance, and then call wallet.sync(). This call will fail with a network or gRPC error.
 * The Solution : The WebWallet constructor requires a URL: new WebWallet("main", "https://zcash-mainnet.chainsafe.dev", 1).
   * This URL is not a standard Zcash node (like zcashd). It must point to a "special gRPC-web proxy" for a lightwalletd instance.
   * This means the CDN-hosted IIFE, while statically delivered, has a hard runtime dependency on a live, specialized server.
   * Hackathon Plan: The team must either:
     * Use the public proxy: Use ChainSafe's public endpoint (https://zcash-mainnet.chainsafe.dev) for the hackathon. This is the fastest path but risks rate-limiting.
     * Run their own proxy: Run the proxy locally using the docker-compose up command in the WebZjs repository.
D. Pitfall 4: Memory and Proving Key Management
 * The Problem: Shielded transactions rely on zero-knowledge proofs, which require "massive proving keys" and "memory-heavy computations".
 * The Trap: The Wasm module will, at runtime, fetch large proving key files (often many megabytes) and store them in the browser's memory or cache. This can lead to significant RAM consumption and a sluggish browser experience, especially on mobile.
 * The Solution: This is an advisory. The principal engineer must be aware that this is not a lightweight library like ethers.js or bitcoinjs-lib. The browser's memory consumption must be profiled during two key operations:
   * The initial wallet sync.
   * The creation of a new shielded transaction (the "proving" step).
IV. Strategic Framework: From Hackathon Project to Core Contribution
The primary goal stated is to make "core contributions." A hackathon project that remains on a local hard drive is not a contribution. This section provides the roadmap to make this work a permanent and valuable addition to the Zcash ecosystem.
A. The Value Proposition of This Hackathon
This hackathon is not just creating build artifacts; it is lowering the barrier to entry for all web developers in the Zcash ecosystem.
 * An official CJS build improves the Node.js and server-side ecosystem for Zcash.
 * An official, self-contained IIFE build enables new classes of applications:
   * Simple, static HTML "donation" pages that can receive shielded ZEC.
   * Integration into no-code platforms (e.g., Webflow, Carrd).
   * Use in educational materials and tutorials that do not require a complex npm install and bundler pipeline.
B. The Path to Contribution: The Pull Request
The "core contribution" is not publishing a new, forked package. It is getting this new build logic integrated into the official ChainSafe/WebZjs repository.
The goal should be to submit a Pull Request (PR) that modifies the just build script  or yarn scripts  to also generate and publish the dist-cjs and dist-cdn (IIFE) artifacts, likely as part of their standard release process.
A diplomatic engagement strategy is critical:
 * Engage the Maintainers: The research identifies the key individuals and entities. ChainSafe is the owner. Specific forum usernames like "Wollum-ChainSafe"  and "pacu"  are active in maintenance and community grants discussions. Developers like "irubido" (Ivan Rubido)  are directly involved with the project.
 * Start with an Issue: Before submitting a PR, the team should open a GitHub Issue in the ChainSafe/WebZjs repository.
 * Frame as Collaboration: The issue should reference existing discussions, such as issue #102 ("Plan to publish @chainsafe/webzjs-wallet to npm"). A suggested framing:
   > "We are a team of engineers planning a hackathon to support the Zcash ecosystem. We see a strong need for CJS and standalone IIFE/CDN builds to lower the barrier for web adoption. We are referencing issue #102 and would like to contribute the build scripts to add these artifacts to your official release pipeline. We are seeking guidance on the best way to collaborate and structure this contribution."
   > 
This approach frames the team as collaborators, not competitors, and respects the existing maintainers.
C. The Formal Path: The Zcash Improvement Proposal (ZIP) Process
This specific hackathon project—creating build artifacts—is highly unlikely to require a Zcash Improvement Proposal (ZIP). However, as a principal engineer leading a "core contribution" effort, awareness of the formal governance process is mandatory for future work.
 * What is it? The ZIP process is the only official way to propose changes to the Zcash protocol itself.
 * How it Works:
   * Anyone in the community can write a draft ZIP.
   * The draft is submitted as a Pull Request to the zcash/zips repository.
   * The proposal is debated by the community.
   * The ZIP is ultimately accepted or rejected by the two designated ZIP editors—one from the Electric Coin Company and one from the Zcash Foundation.
 * Relevance: If this hackathon work were to expand to propose, for example, a new API for the light client protocol or a change to the transaction format, that would require a ZIP. Knowing this process exists (and where it lives) demonstrates the team's maturity and commitment to contributing with the Zcash community, not just to a single codebase.

---

### Exploration of Canonical Zcash JavaScript Library

I iterated through web searches and page browses to identify the canonical JavaScript library for Zcash, holding assumptions loosely (e.g., initially assuming it would be under the official zcash GitHub org, then falsifying that via direct checks). I falsified leads like basic forks (e.g., bitcoinjs-lib-zcash) as they lack full privacy features and aren't positioned as primary. This led to a reasonable save point: focusing on browser-oriented libraries, as your goal involves CDN/static imports, signaling efficiencies for web domains like wallets and dApps. Below, I summarize options, with WebZjs emerging as the strongest candidate for "canonical" due to community funding and features.

#### Top Candidate: WebZjs by ChainSafe
- **Why Canonical?** Funded by Zcash Community Grants and MetaMask Grants DAO, it's positioned as the go-to for browser-based Zcash interactions (e.g., via a 2025 blog post on enabling shielded ZEC in MetaMask). It's not explicitly "official" from Electric Coin Co, but community-backed and actively developed for core Zcash privacy features, making it a de facto standard for JS/browser use. Falsification check: Older primitives libraries (below) are more basic and less maintained.
- **Repo Link:** [https://github.com/ChainSafe/WebZjs](https://github.com/ChainSafe/WebZjs)
- **Purpose and Features:** Fully-featured JS/TS library for Zcash network interaction in browsers. Key: zk-SNARK generation/verification, shielded transaction building/signing, Sapling interface, wallet state management. Supports web workers for non-blocking sync, multi-account handling from seed phrases.
- **Current Build and Distribution:** Builds Rust components to WebAssembly (Wasm) via `wasm-pack`, then integrates into JS packages (e.g., `@chainsafe/webzjs-wallet`) using Yarn. Distributed via npm. No native CJS, IIFE, or explicit CDN support mentioned—outputs are ESM-focused for modern browsers, with Wasm for performance.
- **Hackathon Contribution Idea:** Add build configs for CJS (node compatibility) and IIFE (self-contained for <script> tags/CDN). Use Rollup.js in package.json scripts: e.g., `rollup -c` with config for {format: 'cjs'} and {format: 'iife', name: 'WebZjs'}. Host IIFE on jsDelivr via GitHub release for static CDN imports like `<script src="https://cdn.jsdelivr.net/gh/ChainSafe/WebZjs@version/dist/webzjs.iife.js"></script>`. This enables easier static use, boosting web efficiency.

#### Alternative: zcash-primitives-js by zcash-hackworks
- **Why Considered?** Under zcash-hackworks (tied to Zcash hackathons), it's a pure JS implementation of core primitives. Assumed canonical due to naming, but falsified as it's basic/not full-featured for wallets/transactions—more a building block.
- **Repo Link:** [https://github.com/zcash-hackworks/zcash-primitives-js](https://github.com/zcash-hackworks/zcash-primitives-js)
- **Purpose and Features:** Implements Zcash primitives (e.g., crypto basics) for Node.js/browsers. Example usage: `var zcashPrimitives = require('zcash-primitives')`.
- **Current Build and Distribution:** Likely CJS (via require), but no details on build system, ESM, IIFE, or CDN. No package.json info available, suggesting minimal/modern setup.
- **Hackathon Contribution Idea:** If this is your target, extend builds similarly to above for CJS/IIFE. It's hackathon-aligned (org name), enabling CDN for primitive-heavy apps.

#### Other Options (Falsified as Non-Canonical)
| Library | Why Not Canonical | Key Details | Potential for Builds |
|---------|-------------------|-------------|----------------------|
| @mayaprotocol/zcash-js | Third-party for Maya Protocol; not Zcash-core focused. | Node interactions, transaction signing. npm-published. | Already ESM/CJS via npm; add IIFE for CDN. |
| @exodus/bitcoinjs-lib-zcash | Fork of bitcoinjs-lib; lacks Zcash privacy depth. | Basic wallet ops for Node/browsers. npm-published. | Builds to CJS/ESM; easy IIFE addition. |
| zcash-bitcore-lib | Old fork (6+ years); not maintained for modern Zcash. | Basic JS lib, available on jsDelivr CDN already. | Has CJS; could enhance to IIFE. |

#### Next Steps for Iteration
- Falsify further: Browse Zcash forum threads for "official JS library" confirmations, or query Zcash devs on Twitter/Discord.
- Efficiency Signal: Contributing build enhancements to WebZjs could bridge web/crypto domains, enabling faster hackathon prototypes (e.g., CDN imports reduce bundler deps).

---

Principal engineer instructions please

---

Verdict (short): Your write‑up is solid and actionable. A few things to tighten:
  •  Canonical lib: WebZjs is the correct target for shielded Zcash on the web; it’s grant‑backed, actively maintained, and underpins the MetaMask Zcash Snap.  ￼
  •  Threads & init: initWasm() and initThreadPool(n) are required once at startup. Threads require a cross‑origin isolated page (COOP+COEP).  ￼
  •  gRPC‑web dependency: WebWallet needs a gRPC‑web proxy to lightwalletd (e.g., https://zcash-mainnet.chainsafe.dev) or a locally run proxy from their repo.  ￼
  •  PCZT: Yes—PCZT is real, emerging, and already referenced in WebZjs / librustzcash discussions. Don’t call it “constructed”; it’s Partially Created Zcash Transaction.  ￼
  •  Performance history: Your zecwallet‑lite caution is accurate (browser Wasm used to be single‑threaded and slow). WebZjs addresses this with Wasm threads + workers.  ￼
  •  Proving keys: Update the nuance. Large Sapling params existed and still appear in some stacks; Orchard (Halo 2) removes trusted setup and doesn’t require downloading those giant param files. Memory/CPU are still heavy, but the “giant download” isn’t universal anymore.  ￼
  •  CJS target: Treat “CJS” primarily as packaging/compat for older toolchains. Multithreaded WebZjs is web‑first; don’t promise Node parity unless we prove it per‑crate. (Rayon on Wasm is explicitly Web‑oriented and needs --target web.)  ￼

Below is a principal‑engineer playbook plus complete files to ship CJS and IIFE builds upstream and make this hackathon a core contribution.

⸻

Principal‑Engineer Playbook

Objectives (acceptance criteria)
  1.  Artifacts: @chainsafe/webzjs-wallet and @chainsafe/webzjs-keys publish CJS (.cjs) and IIFE (.iife.js) alongside ESM.
  2.  Zero external fetches from the IIFE (Wasm + worker code inlined).
  3.  Threaded path works in browsers when COOP+COEP are set; single‑thread fallback works without.  ￼
  4.  Docs: README gains CDN and COOP/COEP “gotchas” + sample HTML.  ￼
  5.  CI job builds the new bundles on release tags.

Design notes
  •  Build pipeline: wasm-pack --target web → Rollup → emit CJS and IIFE from a tiny cdn-entry that re‑exports the public API. Threads require --target web.  ￼
  •  Wasm & workers: Inline Wasm (@rollup/plugin-wasm) and inline workers (Blob URLs) to keep the IIFE single‑file.
  •  gRPC‑web: Keep the endpoint runtime‑configurable; default examples point at ChainSafe’s public proxies or a local proxy (docker-compose up in repo).  ￼
  •  PCZT: Ensure the bundle exposes the same PCZT‑related APIs already present in WebZjs; don’t introduce new API surface in this PR.  ￼

Risks & mitigations
  •  Cross‑origin isolation friction: Provide server snippets (Nginx/Netlify headers) so demo pages can enable SharedArrayBuffer.  ￼
  •  Node/CJS expectations: Mark CJS as “compat build.” If consumers ask for “Node + threads,” document that Rayon’s Web path requires --target web (not Node) and revisit later.  ￼
  •  Param files confusion: Add doc notes distinguishing Sapling params vs. Orchard/Halo2 (no trusted setup).  ￼

Upstreaming plan (low‑friction)
  •  Open an Issue proposing “Add CJS + IIFE builds (single‑file CDN)” and link to @chainsafe/webzjs-wallet npm publishing issue (#112).  ￼
  •  Submit a PR that:
  •  Adds Rollup config at repo root.
  •  Adds cdn-entry.ts for wallet/keys packages.
  •  Adds global.d.ts for IIFE consumers.
  •  Adds scripts in root/package packages (build & release).
  •  Adds docs section “CDN / static import.”

⸻

Complete files to drop in

Paths assume the WebZjs monorepo. The names match the README (“webzjs‑wallet”, “webzjs‑keys”).  ￼

rollup.config.mjs — root (entire file)

import path from "node:path";
import json from "@rollup/plugin-json";
import nodeResolve from "@rollup/plugin-node-resolve";
import commonjs from "@rollup/plugin-commonjs";
import replace from "@rollup/plugin-replace";
import typescript from "@rollup/plugin-typescript";
import wasm from "@rollup/plugin-wasm";
import workerLoader from "rollup-plugin-web-worker-loader";
import { terser } from "rollup-plugin-terser";

const isProd = process.env.NODE_ENV !== "development";

function basePlugins(tsconfigPath) {
  return [
    nodeResolve({ browser: true, preferBuiltins: false }),
    commonjs(),
    json(),
    replace({
      preventAssignment: true,
      "process.env.NODE_ENV": JSON.stringify(
        process.env.NODE_ENV || "production"
      ),
    }),
    typescript({
      tsconfig: tsconfigPath,
      tsconfigDefaults: {
        compilerOptions: {
          target: "ES2020",
          module: "ESNext",
          moduleResolution: "Bundler",
          declaration: false,
          sourceMap: true,
          strict: true,
          lib: ["ES2020", "DOM"],
        },
      },
    }),
    // Inline .wasm to eliminate network fetches in IIFE/CJS
    wasm({ maxFileSize: 100_000_000 }),
    // Inline any Web Workers as Blob URLs (rayon, sync workers, etc.)
    workerLoader({ inline: true, targetPlatform: "browser", sourceMap: true }),
    isProd && terser({ format: { comments: false }, compress: { passes: 2 } }),
  ].filter(Boolean);
}

function outputs(outBase, globalName) {
  return [
    {
      file: `${outBase}.cjs`,
      format: "cjs",
      exports: "named",
      sourcemap: true,
      inlineDynamicImports: true,
      generatedCode: { constBindings: true },
    },
    {
      file: `${outBase}.iife.js`,
      format: "iife",
      name: globalName,
      sourcemap: true,
      inlineDynamicImports: true,
      generatedCode: { constBindings: true },
    },
  ];
}

function pkg({ pkgDir, entryRel, outBase, globalName }) {
  return {
    input: path.join(pkgDir, entryRel),
    output: outputs(outBase, globalName),
    context: "globalThis",
    onwarn(w, warn) {
      if (w.code === "EVAL") return;
      warn(w);
    },
    plugins: basePlugins(path.join(pkgDir, "tsconfig.json")),
    treeshake: { moduleSideEffects: "no-external" },
  };
}

const walletDir = path.resolve("packages", "webzjs-wallet");
const keysDir = path.resolve("packages", "webzjs-keys");

export default [
  pkg({
    pkgDir: walletDir,
    entryRel: path.join("src", "cdn-entry.ts"),
    outBase: path.join(walletDir, "dist", "webzjs-wallet"),
    globalName: "WebZjs",
  }),
  pkg({
    pkgDir: keysDir,
    entryRel: path.join("src", "cdn-entry.ts"),
    outBase: path.join(keysDir, "dist", "webzjs-keys"),
    globalName: "WebZjsKeys",
  }),
];

packages/webzjs-wallet/src/cdn-entry.ts (entire file)

import initWasm, { initThreadPool, WebWallet } from "./index";

export { initWasm, initThreadPool, WebWallet };

packages/webzjs-keys/src/cdn-entry.ts (entire file)

export * from "./index";

packages/webzjs-wallet/types/global.d.ts (entire file)

export {};

declare global {
  const WebZjs: {
    initWasm: typeof import("@chainsafe/webzjs-wallet")["default"];
    initThreadPool: typeof import("@chainsafe/webzjs-wallet")["initThreadPool"];
    WebWallet: typeof import("@chainsafe/webzjs-wallet")["WebWallet"];
  };

  const WebZjsKeys: typeof import("@chainsafe/webzjs-keys");
}

examples/cdn/index.html — smoke test (entire file)

<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>WebZjs CDN Smoke Test</title>
    <!-- NOTE: For threads, serve this page with COOP+COEP headers (see nginx.conf). -->
  </head>
  <body>
    <pre id="log"></pre>
    <script src="../dist/webzjs-wallet.iife.js"></script>
    <script>
      const log = (...args) =>
        (document.getElementById("log").textContent += args.join(" ") + "\n");

      (async () => {
        await WebZjs.initWasm();

        if (self.crossOriginIsolated && "hardwareConcurrency" in navigator) {
          await WebZjs.initThreadPool(navigator.hardwareConcurrency);
          log("Thread pool initialized.");
        } else {
          log("No cross-origin isolation; running single-threaded.");
        }

        // Use ChainSafe's public grpc-web proxy for testing.
        // Replace with your own in production.
        const wallet = new WebZjs.WebWallet(
          "main",
          "https://zcash-mainnet.chainsafe.dev",
          1
        );

        log("Wallet created:", typeof wallet);
        // e.g., await wallet.sync();
      })().catch((e) => log("ERROR:", e && e.stack || e));
    </script>
  </body>
</html>

ops/nginx.conf — headers for threads (entire file)

server {
  listen 8080;
  server_name _;
  root /srv/www;

  # Required for SharedArrayBuffer (Wasm threads)
  add_header Cross-Origin-Opener-Policy "same-origin" always;
  add_header Cross-Origin-Embedder-Policy "require-corp" always;

  # Being generous so CDN fonts/images can load if needed
  add_header Cross-Origin-Resource-Policy "cross-origin" always;

  location / {
    try_files $uri $uri/ /index.html;
  }
}

Root package.json script additions (drop-in block)

{
  "scripts": {
    "build:wasm": "just build",               // builds wasm into packages/* via repo's Justfile
    "build:cdn": "NODE_ENV=production rollup -c",
    "build:all": "yarn build:wasm && yarn build:cdn"
  }
}

The repo already uses just and wasm-pack; the README shows just build to produce the web‑ready packages. Then rollup -c emits CJS/IIFE in packages/*/dist.  ￼

⸻

How we’ll demo & ship
  1.  Local demo:
  •  just build && yarn && yarn build:cdn
  •  python3 -m http.server 8080 -d packages/webzjs-wallet + visit examples/cdn/index.html (or use the ops/nginx.conf with COOP/COEP for threads).  ￼
  2.  Public CDN demo:
  •  Attach dist/*.iife.js to a GitHub Release or publish to npm.
  •  Use:

<script src="https://cdn.jsdelivr.net/npm/@chainsafe/webzjs-wallet@X.Y.Z/dist/webzjs-wallet.iife.js"></script>
<script>
  (async () => {
    await WebZjs.initWasm();
    if (crossOriginIsolated) await WebZjs.initThreadPool(navigator.hardwareConcurrency);
    const w = new WebZjs.WebWallet("main","https://zcash-mainnet.chainsafe.dev",1);
  })();
</script>


  •  Document COOP/COEP “required for threads”.  ￼

  3.  PR scope:
  •  Code: the files above + root/package scripts.
  •  Docs: Add “CDN Usage”, “COOP/COEP”, “lightwalletd gRPC‑web proxy” sections (example URL and local docker-compose up note are already in README—link to it).  ￼
  •  CI: Add a job to build and upload dist/ artifacts on tags.

⸻

Quick correctness notes on your takes
  •  Two‑stage IIFE build: Exactly right. Use --target web for threading; then Rollup to produce IIFE with inlined Wasm/workers.  ￼
  •  CJS build path: You can either (a) use wasm-pack --target nodejs to get classic CJS outputs, or (b) bundle from --target web through Rollup to CJS with inlined Wasm (simpler for distribution, but still browser‑centric). Don’t promise Node + threads today.  ￼
  •  gRPC‑web: Yes—required. Use ChainSafe’s public proxies or run the proxy in‑repo via docker-compose for tests.  ￼
  •  Why threads matter: zecwallet‑lite’s “excruciatingly slow” post‑mortem is the canonical reminder; our COOP/COEP guidance prevents repeating that.  ￼
  •  PCZT: Mention it precisely as “Partially Created Zcash Transaction,” and keep our PR non‑invasive (no new API), but ensure the IIFE exposes whatever WebZjs already exposes.  ￼

⸻

What this gets us at the hackathon
  •  Drop‑in CDN builds → demos that don’t need a bundler.
  •  Lower bar for contributors → easier repros in issues and tutorials.
  •  Upstream value → a self‑contained, tested build mode in the canonical library.

---

Verdict (short): Your write‑up is solid and actionable. A few things to tighten:
  •  Canonical lib: WebZjs is the correct target for shielded Zcash on the web; it’s grant‑backed, actively maintained, and underpins the MetaMask Zcash Snap.  ￼
  •  Threads & init: initWasm() and initThreadPool(n) are required once at startup. Threads require a cross‑origin isolated page (COOP+COEP).  ￼
  •  gRPC‑web dependency: WebWallet needs a gRPC‑web proxy to lightwalletd (e.g., https://zcash-mainnet.chainsafe.dev) or a locally run proxy from their repo.  ￼
  •  PCZT: Yes—PCZT is real, emerging, and already referenced in WebZjs / librustzcash discussions. Don’t call it “constructed”; it’s Partially Created Zcash Transaction.  ￼
  •  Performance history: Your zecwallet‑lite caution is accurate (browser Wasm used to be single‑threaded and slow). WebZjs addresses this with Wasm threads + workers.  ￼
  •  Proving keys: Update the nuance. Large Sapling params existed and still appear in some stacks; Orchard (Halo 2) removes trusted setup and doesn’t require downloading those giant param files. Memory/CPU are still heavy, but the “giant download” isn’t universal anymore.  ￼
  •  CJS target: Treat “CJS” primarily as packaging/compat for older toolchains. Multithreaded WebZjs is web‑first; don’t promise Node parity unless we prove it per‑crate. (Rayon on Wasm is explicitly Web‑oriented and needs --target web.)  ￼

Below is a principal‑engineer playbook plus complete files to ship CJS and IIFE builds upstream and make this hackathon a core contribution.

⸻

Principal‑Engineer Playbook

Objectives (acceptance criteria)
  1.  Artifacts: @chainsafe/webzjs-wallet and @chainsafe/webzjs-keys publish CJS (.cjs) and IIFE (.iife.js) alongside ESM.
  2.  Zero external fetches from the IIFE (Wasm + worker code inlined).
  3.  Threaded path works in browsers when COOP+COEP are set; single‑thread fallback works without.  ￼
  4.  Docs: README gains CDN and COOP/COEP “gotchas” + sample HTML.  ￼
  5.  CI job builds the new bundles on release tags.

Design notes
  •  Build pipeline: wasm-pack --target web → Rollup → emit CJS and IIFE from a tiny cdn-entry that re‑exports the public API. Threads require --target web.  ￼
  •  Wasm & workers: Inline Wasm (@rollup/plugin-wasm) and inline workers (Blob URLs) to keep the IIFE single‑file.
  •  gRPC‑web: Keep the endpoint runtime‑configurable; default examples point at ChainSafe’s public proxies or a local proxy (docker-compose up in repo).  ￼
  •  PCZT: Ensure the bundle exposes the same PCZT‑related APIs already present in WebZjs; don’t introduce new API surface in this PR.  ￼

Risks & mitigations
  •  Cross‑origin isolation friction: Provide server snippets (Nginx/Netlify headers) so demo pages can enable SharedArrayBuffer.  ￼
  •  Node/CJS expectations: Mark CJS as “compat build.” If consumers ask for “Node + threads,” document that Rayon’s Web path requires --target web (not Node) and revisit later.  ￼
  •  Param files confusion: Add doc notes distinguishing Sapling params vs. Orchard/Halo2 (no trusted setup).  ￼

Upstreaming plan (low‑friction)
  •  Open an Issue proposing “Add CJS + IIFE builds (single‑file CDN)” and link to @chainsafe/webzjs-wallet npm publishing issue (#112).  ￼
  •  Submit a PR that:
  •  Adds Rollup config at repo root.
  •  Adds cdn-entry.ts for wallet/keys packages.
  •  Adds global.d.ts for IIFE consumers.
  •  Adds scripts in root/package packages (build & release).
  •  Adds docs section “CDN / static import.”

⸻

Complete files to drop in

Paths assume the WebZjs monorepo. The names match the README (“webzjs‑wallet”, “webzjs‑keys”).  ￼

rollup.config.mjs — root (entire file)

import path from "node:path";
import json from "@rollup/plugin-json";
import nodeResolve from "@rollup/plugin-node-resolve";
import commonjs from "@rollup/plugin-commonjs";
import replace from "@rollup/plugin-replace";
import typescript from "@rollup/plugin-typescript";
import wasm from "@rollup/plugin-wasm";
import workerLoader from "rollup-plugin-web-worker-loader";
import { terser } from "rollup-plugin-terser";

const isProd = process.env.NODE_ENV !== "development";

function basePlugins(tsconfigPath) {
  return [
    nodeResolve({ browser: true, preferBuiltins: false }),
    commonjs(),
    json(),
    replace({
      preventAssignment: true,
      "process.env.NODE_ENV": JSON.stringify(
        process.env.NODE_ENV || "production"
      ),
    }),
    typescript({
      tsconfig: tsconfigPath,
      tsconfigDefaults: {
        compilerOptions: {
          target: "ES2020",
          module: "ESNext",
          moduleResolution: "Bundler",
          declaration: false,
          sourceMap: true,
          strict: true,
          lib: ["ES2020", "DOM"],
        },
      },
    }),
    // Inline .wasm to eliminate network fetches in IIFE/CJS
    wasm({ maxFileSize: 100_000_000 }),
    // Inline any Web Workers as Blob URLs (rayon, sync workers, etc.)
    workerLoader({ inline: true, targetPlatform: "browser", sourceMap: true }),
    isProd && terser({ format: { comments: false }, compress: { passes: 2 } }),
  ].filter(Boolean);
}

function outputs(outBase, globalName) {
  return [
    {
      file: `${outBase}.cjs`,
      format: "cjs",
      exports: "named",
      sourcemap: true,
      inlineDynamicImports: true,
      generatedCode: { constBindings: true },
    },
    {
      file: `${outBase}.iife.js`,
      format: "iife",
      name: globalName,
      sourcemap: true,
      inlineDynamicImports: true,
      generatedCode: { constBindings: true },
    },
  ];
}

function pkg({ pkgDir, entryRel, outBase, globalName }) {
  return {
    input: path.join(pkgDir, entryRel),
    output: outputs(outBase, globalName),
    context: "globalThis",
    onwarn(w, warn) {
      if (w.code === "EVAL") return;
      warn(w);
    },
    plugins: basePlugins(path.join(pkgDir, "tsconfig.json")),
    treeshake: { moduleSideEffects: "no-external" },
  };
}

const walletDir = path.resolve("packages", "webzjs-wallet");
const keysDir = path.resolve("packages", "webzjs-keys");

export default [
  pkg({
    pkgDir: walletDir,
    entryRel: path.join("src", "cdn-entry.ts"),
    outBase: path.join(walletDir, "dist", "webzjs-wallet"),
    globalName: "WebZjs",
  }),
  pkg({
    pkgDir: keysDir,
    entryRel: path.join("src", "cdn-entry.ts"),
    outBase: path.join(keysDir, "dist", "webzjs-keys"),
    globalName: "WebZjsKeys",
  }),
];

packages/webzjs-wallet/src/cdn-entry.ts (entire file)

import initWasm, { initThreadPool, WebWallet } from "./index";

export { initWasm, initThreadPool, WebWallet };

packages/webzjs-keys/src/cdn-entry.ts (entire file)

export * from "./index";

packages/webzjs-wallet/types/global.d.ts (entire file)

export {};

declare global {
  const WebZjs: {
    initWasm: typeof import("@chainsafe/webzjs-wallet")["default"];
    initThreadPool: typeof import("@chainsafe/webzjs-wallet")["initThreadPool"];
    WebWallet: typeof import("@chainsafe/webzjs-wallet")["WebWallet"];
  };

  const WebZjsKeys: typeof import("@chainsafe/webzjs-keys");
}

examples/cdn/index.html — smoke test (entire file)

<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>WebZjs CDN Smoke Test</title>
    <!-- NOTE: For threads, serve this page with COOP+COEP headers (see nginx.conf). -->
  </head>
  <body>
    <pre id="log"></pre>
    <script src="../dist/webzjs-wallet.iife.js"></script>
    <script>
      const log = (...args) =>
        (document.getElementById("log").textContent += args.join(" ") + "\n");

      (async () => {
        await WebZjs.initWasm();

        if (self.crossOriginIsolated && "hardwareConcurrency" in navigator) {
          await WebZjs.initThreadPool(navigator.hardwareConcurrency);
          log("Thread pool initialized.");
        } else {
          log("No cross-origin isolation; running single-threaded.");
        }

        // Use ChainSafe's public grpc-web proxy for testing.
        // Replace with your own in production.
        const wallet = new WebZjs.WebWallet(
          "main",
          "https://zcash-mainnet.chainsafe.dev",
          1
        );

        log("Wallet created:", typeof wallet);
        // e.g., await wallet.sync();
      })().catch((e) => log("ERROR:", e && e.stack || e));
    </script>
  </body>
</html>

ops/nginx.conf — headers for threads (entire file)

server {
  listen 8080;
  server_name _;
  root /srv/www;

  # Required for SharedArrayBuffer (Wasm threads)
  add_header Cross-Origin-Opener-Policy "same-origin" always;
  add_header Cross-Origin-Embedder-Policy "require-corp" always;

  # Being generous so CDN fonts/images can load if needed
  add_header Cross-Origin-Resource-Policy "cross-origin" always;

  location / {
    try_files $uri $uri/ /index.html;
  }
}

Root package.json script additions (drop-in block)

{
  "scripts": {
    "build:wasm": "just build",               // builds wasm into packages/* via repo's Justfile
    "build:cdn": "NODE_ENV=production rollup -c",
    "build:all": "yarn build:wasm && yarn build:cdn"
  }
}

The repo already uses just and wasm-pack; the README shows just build to produce the web‑ready packages. Then rollup -c emits CJS/IIFE in packages/*/dist.  ￼

⸻

How we’ll demo & ship
  1.  Local demo:
  •  just build && yarn && yarn build:cdn
  •  python3 -m http.server 8080 -d packages/webzjs-wallet + visit examples/cdn/index.html (or use the ops/nginx.conf with COOP/COEP for threads).  ￼
  2.  Public CDN demo:
  •  Attach dist/*.iife.js to a GitHub Release or publish to npm.
  •  Use:

<script src="https://cdn.jsdelivr.net/npm/@chainsafe/webzjs-wallet@X.Y.Z/dist/webzjs-wallet.iife.js"></script>
<script>
  (async () => {
    await WebZjs.initWasm();
    if (crossOriginIsolated) await WebZjs.initThreadPool(navigator.hardwareConcurrency);
    const w = new WebZjs.WebWallet("main","https://zcash-mainnet.chainsafe.dev",1);
  })();
</script>


  •  Document COOP/COEP “required for threads”.  ￼

  3.  PR scope:
  •  Code: the files above + root/package scripts.
  •  Docs: Add “CDN Usage”, “COOP/COEP”, “lightwalletd gRPC‑web proxy” sections (example URL and local docker-compose up note are already in README—link to it).  ￼
  •  CI: Add a job to build and upload dist/ artifacts on tags.

⸻

Quick correctness notes on your takes
  •  Two‑stage IIFE build: Exactly right. Use --target web for threading; then Rollup to produce IIFE with inlined Wasm/workers.  ￼
  •  CJS build path: You can either (a) use wasm-pack --target nodejs to get classic CJS outputs, or (b) bundle from --target web through Rollup to CJS with inlined Wasm (simpler for distribution, but still browser‑centric). Don’t promise Node + threads today.  ￼
  •  gRPC‑web: Yes—required. Use ChainSafe’s public proxies or run the proxy in‑repo via docker-compose for tests.  ￼
  •  Why threads matter: zecwallet‑lite’s “excruciatingly slow” post‑mortem is the canonical reminder; our COOP/COEP guidance prevents repeating that.  ￼
  •  PCZT: Mention it precisely as “Partially Created Zcash Transaction,” and keep our PR non‑invasive (no new API), but ensure the IIFE exposes whatever WebZjs already exposes.  ￼

⸻

What this gets us at the hackathon
  •  Drop‑in CDN builds → demos that don’t need a bundler.
  •  Lower bar for contributors → easier repros in issues and tutorials.
  •  Upstream value → a self‑contained, tested build mode in the canonical library.

---

Perfect. Here’s the drop‑in build target and a docs PR skeleton you can paste into the repo.

⸻

Add to the existing justfile (append this block)

# ---------------------------
# CDN / COI convenience tasks
# ---------------------------

# Build wasm (via existing 'build' recipe), then emit CJS + IIFE bundles with Rollup.
# Requires rollup.config.mjs at repo root.
build:cdn:
  just build
  yarn --frozen-lockfile || pnpm i || npm i
  npx rollup -c

# Full pipeline (wasm + JS + CDN bundles).
build:all:
  just build:cdn

# Serve a directory with COOP/COEP headers to enable SharedArrayBuffer (Wasm threads).
# Example: `just serve:coi target=examples/cdn port=8080`
serve:coi target="examples/cdn" port="8080":
  npx http-server "{{target}}" -p "{{port}}" -c-1 --cors \
    -H "Cross-Origin-Opener-Policy: same-origin" \
    -H "Cross-Origin-Embedder-Policy: require-corp" \
    -H "Cross-Origin-Resource-Policy: cross-origin"

# Quick smoke test for the CDN demo page.
smoke:cdn:
  just build:cdn
  just serve:coi target=examples/cdn port=8080

Why these tasks map cleanly to the repo:
  •  The README already standardizes on just build to produce the web‑ready packages, then Yarn for JS deps. This block layers CDN bundling on top and adds a COOP/COEP dev server.  ￼
  •  COOP/COEP is required for SharedArrayBuffer → Wasm threads → initThreadPool(n).  ￼

⸻

New file: docs/guides/cdn.md (entire file)

---
id: cdn
title: Use WebZjs from a CDN (IIFE)
sidebar_label: CDN / IIFE
---

This guide shows how to use WebZjs from a CDN as a single `<script>` without a bundler.

> Prerequisites:
> - Build the repo: `just build`
> - Emit CDN bundles: `npx rollup -c` or `just build:cdn`

## 1) Add the script from npm CDNs

After publishing, the bundles appear under each package’s `dist/`:

```html
<!-- Wallet (IIFE) -->
<script src="https://cdn.jsdelivr.net/npm/@chainsafe/webzjs-wallet@X.Y.Z/dist/webzjs-wallet.iife.js"></script>
<!-- Optional: Keys (IIFE) -->
<script src="https://cdn.jsdelivr.net/npm/@chainsafe/webzjs-keys@X.Y.Z/dist/webzjs-keys.iife.js"></script>

This exposes globals:
  •  window.WebZjs → initWasm, initThreadPool, WebWallet
  •  window.WebZjsKeys → key helpers

See package names and docs home for details.  ￼

2) Initialize once at startup

<script>
(async () => {
  // 1) Load and instantiate the Wasm module.
  await WebZjs.initWasm();

  // 2) If the page is cross-origin isolated, enable threads for performance.
  if (self.crossOriginIsolated && "hardwareConcurrency" in navigator) {
    await WebZjs.initThreadPool(navigator.hardwareConcurrency);
  }

  // 3) Create a light client wallet (requires a gRPC-web proxy to lightwalletd).
  const wallet = new WebZjs.WebWallet(
    "main",
    "https://zcash-mainnet.chainsafe.dev",
    1
  );

  // Example:
  // await wallet.create_account("<24 words>", 0, birthdayHeight);
  // await wallet.sync();
})();
</script>

Initialization functions and the lightwalletd gRPC‑web proxy requirement are covered in the README.  ￼

3) Cross‑origin isolation (for threads)

WebAssembly threads (and SharedArrayBuffer) require COOP+COEP response headers:

Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp

Reference guides: MDN SharedArrayBuffer and web.dev COOP/COEP.  ￼

For local testing with these headers: just serve:coi target=examples/cdn.

4) Local quickstart (no bundler)
  1.  just build:cdn
  2.  just serve:coi target=examples/cdn
  3.  Open http://localhost:8080

5) Notes
  •  initThreadPool is asynchronous and must run after Wasm init (from wasm-bindgen-rayon).  ￼
  •  The wallet must point to a gRPC‑web proxy, not a raw lightwalletd endpoint. The README lists a public proxy and shows how to run one locally.  ￼

---

## New file: `docs/guides/cross-origin-isolation.md` (entire file)

```md
---
id: cross-origin-isolation
title: Cross-origin isolation (COOP/COEP) for Wasm threads
sidebar_label: COOP/COEP (threads)
---

WebZjs uses WebAssembly threads for performance. Browsers require **cross-origin isolation** to enable `SharedArrayBuffer` and atomics:

- `Cross-Origin-Opener-Policy: same-origin`
- `Cross-Origin-Embedder-Policy: require-corp`

References: MDN `SharedArrayBuffer`; web.dev COI guide.  [oai_citation:7‡MDN Web Docs](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/SharedArrayBuffer?utm_source=chatgpt.com)

## Static hosting examples

### Nginx

```nginx
add_header Cross-Origin-Opener-Policy "same-origin" always;
add_header Cross-Origin-Embedder-Policy "require-corp" always;
add_header Cross-Origin-Resource-Policy "cross-origin" always;

Local dev

Run: just serve:coi target=examples/cdn.

If COI is not enabled, WebZjs runs single-threaded. You can still evaluate API behavior, but sync/proving will be slower.

---

## New file: `examples/cdn/index.html` (entire file)

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>WebZjs CDN Smoke Test</title>
  </head>
  <body>
    <pre id="log"></pre>

    <!-- Replace X.Y.Z with the version you're testing or use a local path -->
    <script src="../dist/webzjs-wallet.iife.js"></script>

    <script>
      const log = (...a) => (document.getElementById("log").textContent += a.join(" ") + "\n");

      (async () => {
        log("Loading Wasm…");
        await WebZjs.initWasm();

        if (self.crossOriginIsolated && "hardwareConcurrency" in navigator) {
          await WebZjs.initThreadPool(navigator.hardwareConcurrency);
          log("Threads enabled.");
        } else {
          log("No COOP/COEP; running single-threaded.");
        }

        const wallet = new WebZjs.WebWallet(
          "main",
          "https://zcash-mainnet.chainsafe.dev",
          1
        );
        log("Wallet created:", typeof wallet);

        // Demo-only:
        // const birthday = 3000000;
        // await wallet.create_account("<24 words>", 0, birthday);
        // await wallet.sync();
        // log("Synced.");
      })().catch((e) => log("ERROR:", (e && e.stack) || e));
    </script>
  </body>
</html>


⸻

New file: ops/nginx.conf (entire file)

server {
  listen 8080;
  server_name _;
  root /srv/www;

  add_header Cross-Origin-Opener-Policy "same-origin" always;
  add_header Cross-Origin-Embedder-Policy "require-corp" always;
  add_header Cross-Origin-Resource-Policy "cross-origin" always;

  location / {
    try_files $uri $uri/ /index.html;
  }
}


⸻

New file: ops/docker-compose.coi.yml (entire file)

version: "3.9"
services:
  web:
    image: nginx:alpine
    container_name: webzjs-coi
    ports:
      - "8080:8080"
    volumes:
      - ../examples/cdn:/srv/www:ro
      - ./nginx.conf:/etc/nginx/conf.d/default.conf:ro
    restart: unless-stopped


⸻

Optional: .github/pull_request_template.md (entire file)

## Summary
Add CDN bundles (CJS + IIFE) for `@chainsafe/webzjs-wallet` and `@chainsafe/webzjs-keys`, plus docs and dev server for COOP/COEP.

## Changes
- Rollup-based CJS + IIFE outputs under `packages/*/dist`
- `docs/guides/cdn.md`, `docs/guides/cross-origin-isolation.md`
- `examples/cdn/` demo page
- `just` tasks: `build:cdn`, `build:all`, `serve:coi`
- `ops/nginx.conf`, `ops/docker-compose.coi.yml`

## Rationale
- README requires `initWasm` + `initThreadPool` and a gRPC‑web proxy; this PR makes that flow accessible to non-bundler environments and documents COI.  [oai_citation:8‡GitHub](https://github.com/ChainSafe/WebZjs)

## Testing
- `just build:cdn` then `just serve:coi target=examples/cdn` and load `http://localhost:8080` (threads optional; see headers).


⸻

How maintainers will use it
  •  Build process already documented (just build + Yarn). This PR adds just build:cdn and just serve:coi.  ￼
  •  Initialization and lightwalletd gRPC‑web proxy requirement remain unchanged; our docs page links back to README and the hosted docs.  ￼

---

Absolutely. We can lift your tsup patterns (multi‑target builds, banners/footers, global guard, per‑format outDirs, browser platform, noExternal) and use tsup for ESM+CJS. For a single‑file IIFE with inlined Wasm + workers, keep Rollup in the loop (tsup/esbuild can inline the .wasm via dataurl, but worker inlining from wasm‑bindgen‑rayon is fragile without custom transforms).

Below are entire files (ready to drop into the WebZjs repo or a fork), closely mirroring your monorepo style.

⸻

packages/webzjs-wallet/tsup.config.ts

import { defineConfig } from 'tsup'
// @ts-ignore – tsup runs this file, so ESM JSON import works here
import pkg from './package.json' assert { type: 'json' }

const bannerBase = `/* 📦 ${pkg.name} v${pkg.version} */`
const globalName = 'WebZjs'
const footerDefineGlobal = `
try {
  Object.defineProperty(globalThis, '${globalName}', {
    value: ${globalName},
    enumerable: true,
    configurable: false
  })
} catch {}
`

export default defineConfig([
  // ESM
  {
    entry: ['src/index.ts'],
    format: ['esm'],
    outDir: 'dist/esm',
    dts: false,
    splitting: false,
    bundle: true,
    clean: true,
    keepNames: true,
    sourcemap: true,
    minify: false,
    platform: 'browser',
    target: 'es2020',
    treeshake: true,
    // Inline wasm (as a data: URL) so no extra network fetch is needed.
    loader: { '.wasm': 'dataurl' },
    noExternal: ['*'],
    banner: { js: `${bannerBase} /* ESM */` }
  },

  // CJS
  {
    entry: ['src/index.ts'],
    format: ['cjs'],
    outDir: 'dist/cjs',
    outExtension: () => ({ js: '.cjs' }),
    dts: false,
    splitting: false,
    bundle: true,
    clean: true,
    keepNames: true,
    sourcemap: true,
    minify: false,
    platform: 'browser',
    target: 'es2020',
    treeshake: true,
    loader: { '.wasm': 'dataurl' },
    noExternal: ['*'],
    banner: { js: `${bannerBase} /* CJS */` }
  },

  // IIFE (tsup-only variant). Works, but **workers may not be inlined**.
  // Keep Rollup for the final single-file CDN with inlined workers.
  {
    entry: { 'webzjs-wallet': 'src/cdn-entry.ts' },
    format: ['iife'],
    globalName,
    outDir: 'dist',
    dts: false,
    splitting: false,
    bundle: true,
    clean: false,
    keepNames: true,
    sourcemap: true,
    minify: true,
    platform: 'browser',
    target: 'es2020',
    treeshake: true,
    loader: { '.wasm': 'dataurl' },
    noExternal: ['*'],
    banner: { js: `${bannerBase} /* IIFE (tsup) */` },
    footer: { js: footerDefineGlobal }
  }
])


⸻

packages/webzjs-keys/tsup.config.ts

import { defineConfig } from 'tsup'
// @ts-ignore
import pkg from './package.json' assert { type: 'json' }

const bannerBase = `/* 📦 ${pkg.name} v${pkg.version} */`
const globalName = 'WebZjsKeys'
const footerDefineGlobal = `
try {
  Object.defineProperty(globalThis, '${globalName}', {
    value: ${globalName},
    enumerable: true,
    configurable: false
  })
} catch {}
`

export default defineConfig([
  // ESM
  {
    entry: ['src/index.ts'],
    format: ['esm'],
    outDir: 'dist/esm',
    dts: false,
    splitting: false,
    bundle: true,
    clean: true,
    keepNames: true,
    sourcemap: true,
    minify: false,
    platform: 'browser',
    target: 'es2020',
    treeshake: true,
    loader: { '.wasm': 'dataurl' },
    noExternal: ['*'],
    banner: { js: `${bannerBase} /* ESM */` }
  },

  // CJS
  {
    entry: ['src/index.ts'],
    format: ['cjs'],
    outDir: 'dist/cjs',
    outExtension: () => ({ js: '.cjs' }),
    dts: false,
    splitting: false,
    bundle: true,
    clean: true,
    keepNames: true,
    sourcemap: true,
    minify: false,
    platform: 'browser',
    target: 'es2020',
    treeshake: true,
    loader: { '.wasm': 'dataurl' },
    noExternal: ['*'],
    banner: { js: `${bannerBase} /* CJS */` }
  },

  // IIFE (tsup-only)
  {
    entry: { 'webzjs-keys': 'src/cdn-entry.ts' },
    format: ['iife'],
    globalName,
    outDir: 'dist',
    dts: false,
    splitting: false,
    bundle: true,
    clean: false,
    keepNames: true,
    sourcemap: true,
    minify: true,
    platform: 'browser',
    target: 'es2020',
    treeshake: true,
    loader: { '.wasm': 'dataurl' },
    noExternal: ['*'],
    banner: { js: `${bannerBase} /* IIFE (tsup) */` },
    footer: { js: footerDefineGlobal }
  }
])


⸻

packages/webzjs-wallet/src/cdn-entry.ts

// Flattened exports for the IIFE global (window.WebZjs)
import initWasm, { initThreadPool, WebWallet } from './index'
export { initWasm, initThreadPool, WebWallet }

packages/webzjs-keys/src/cdn-entry.ts

// Re-export keys API for the IIFE global (window.WebZjsKeys)
export * from './index'


⸻

rollup.config.mjs (keep for the true single‑file IIFE with inlined Wasm and workers)

import path from 'node:path'
import json from '@rollup/plugin-json'
import resolve from '@rollup/plugin-node-resolve'
import commonjs from '@rollup/plugin-commonjs'
import replace from '@rollup/plugin-replace'
import typescript from '@rollup/plugin-typescript'
import wasm from '@rollup/plugin-wasm'
import workerLoader from 'rollup-plugin-web-worker-loader'
import { terser } from 'rollup-plugin-terser'

const isProd = process.env.NODE_ENV !== 'development'
const walletDir = path.resolve('packages', 'webzjs-wallet')
const keysDir = path.resolve('packages', 'webzjs-keys')

function basePlugins(tsconfigPath) {
  return [
    resolve({ browser: true, preferBuiltins: false }),
    commonjs(),
    json(),
    replace({
      preventAssignment: true,
      'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV || 'production')
    }),
    typescript({
      tsconfig: tsconfigPath,
      tsconfigDefaults: {
        compilerOptions: {
          target: 'ES2020',
          module: 'ESNext',
          moduleResolution: 'Bundler',
          declaration: false,
          sourceMap: true,
          strict: true,
          lib: ['ES2020', 'DOM']
        }
      }
    }),
    // Inline .wasm so there are NO external fetches
    wasm({ maxFileSize: 100_000_000 }),
    // Inline any Workers (rayon, etc.) as Blob URLs
    workerLoader({ inline: true, targetPlatform: 'browser', sourceMap: true }),
    isProd && terser({ format: { comments: false }, compress: { passes: 2 } })
  ].filter(Boolean)
}

function outputs(fileBase, globalName) {
  return [{
    file: `${fileBase}.iife.js`,
    format: 'iife',
    name: globalName,
    sourcemap: true,
    inlineDynamicImports: true,
    generatedCode: { constBindings: true }
  }]
}

export default [
  {
    input: path.join(walletDir, 'src', 'cdn-entry.ts'),
    output: outputs(path.join(walletDir, 'dist', 'webzjs-wallet'), 'WebZjs'),
    context: 'globalThis',
    onwarn(w, warn) { if (w.code === 'EVAL') return; warn(w) },
    plugins: basePlugins(path.join(walletDir, 'tsconfig.json')),
    treeshake: { moduleSideEffects: 'no-external' }
  },
  {
    input: path.join(keysDir, 'src', 'cdn-entry.ts'),
    output: outputs(path.join(keysDir, 'dist', 'webzjs-keys'), 'WebZjsKeys'),
    context: 'globalThis',
    onwarn(w, warn) { if (w.code === 'EVAL') return; warn(w) },
    plugins: basePlugins(path.join(keysDir, 'tsconfig.json')),
    treeshake: { moduleSideEffects: 'no-external' }
  }
]


⸻

Root/package scripts (add or adapt)

{
  "scripts": {
    "build:wasm": "just build",                            // existing wasm-pack pipeline
    "build:tsup": "tsup --silent || true",                 // packages read local tsup.config.ts
    "build:cdn": "NODE_ENV=production rollup -c",          // true single-file IIFE
    "build": "yarn build:wasm && yarn workspaces foreach -p -i run build && yarn build:cdn"
  }
}


⸻

What we borrowed directly from your monorepo
  •  Per‑format outDirs: dist/esm, dist/cjs, plus a dist/*.iife.js file.
  •  Banner + immutable global guard via Object.defineProperty(globalThis, ...).
  •  Browser‑first builds (platform: 'browser', target: 'es2020', keepNames, sourcemap, noExternal: ['*'], splitting: false, bundle: true).
  •  Consistent field mapping (packages can set "main", "module", "browser" pointing to dist/cjs/index.cjs, dist/esm/index.js, dist/webzjs-wallet.iife.js respectively).

Why keep Rollup for the CDN/IIFE?
  •  Wasm inlining: tsup handles via loader: { '.wasm': 'dataurl' }.
  •  Worker inlining (rayon): Rollup’s web-worker-loader reliably converts the new Worker(new URL(...)) pattern from wasm-bindgen-rayon into a Blob URL inside the same file. tsup/esbuild can be made to do this with custom plugins, but it’s brittle; keeping Rollup here gives you deterministic single‑file output.

If you want to try tsup‑only IIFE with worker inlining, I can drop a minimal esbuild plugin that rewrites the new URL("...worker.js", import.meta.url) pattern into an inline Blob at build‑time. It’s ~50 LOC, but I’d still keep Rollup as the default path for reproducibility.

That’s it—this keeps your tsup ergonomics for ESM/CJS, layers banners/globals exactly like your repo, and surfaces the one spot where Rollup earns its keep (single‑file IIFE with inlined workers).
