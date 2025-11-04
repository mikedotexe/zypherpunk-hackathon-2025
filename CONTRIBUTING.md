# Contributing Guide

Thank you for your interest in contributing to WebZjs CDN Builds!

## Project Goal

This repository is a **fork-ready contribution** designed for upstreaming to [ChainSafe/WebZjs](https://github.com/ChainSafe/WebZjs). Our goal is to add CDN-ready build outputs (CJS and IIFE) to make Zcash privacy technology more accessible to web developers.

## Getting Started

### Prerequisites

- Node.js 18+
- Yarn 4+
- Docker (optional, for local testing with COI headers)
- Git

### Setup

1. **Clone the repository:**
   ```bash
   git clone https://github.com/your-fork/webzjs-cdn-builds.git
   cd webzjs-cdn-builds
   ```

2. **Install dependencies:**
   ```bash
   yarn install
   ```

3. **Build the project:**
   ```bash
   yarn build:all
   ```

4. **Test locally:**
   ```bash
   just serve
   # Open: http://localhost:8080/examples/cdn/index.html
   ```

## Development Workflow

### Making Changes

1. **Create a branch:**
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. **Make your changes** in the appropriate directory:
   - Build system: `rollup.config.mjs`, `package.json`
   - Source code: `packages/*/src/`
   - Documentation: `docs/guides/`
   - Examples: `examples/cdn/`

3. **Test your changes:**
   ```bash
   yarn build:all
   just verify
   just serve
   ```

4. **Type check:**
   ```bash
   yarn typecheck
   ```

5. **Commit your changes:**
   ```bash
   git add .
   git commit -m "feat: add your feature description"
   ```

### Commit Message Format

Follow [Conventional Commits](https://www.conventionalcommits.org/):

- `feat:` - New feature
- `fix:` - Bug fix
- `docs:` - Documentation changes
- `chore:` - Build process or auxiliary tool changes
- `refactor:` - Code refactoring
- `test:` - Adding or updating tests
- `perf:` - Performance improvements

**Examples:**
```
feat: add CJS build support
fix: resolve WASM inlining issue in Rollup
docs: update CDN usage guide with examples
chore: update dependencies to latest versions
```

## Code Style

### TypeScript

- Use TypeScript strict mode
- Export named exports (avoid default exports)
- Document all public APIs with JSDoc
- Use `async/await` instead of `.then()`

**Example:**
```typescript
/**
 * Initialize the WebAssembly module
 * @returns Promise that resolves when WASM is ready
 * @example
 * await initWasm();
 */
export async function initWasm(): Promise<void> {
  // Implementation
}
```

### File Naming

- TypeScript files: `kebab-case.ts`
- Classes: `PascalCase`
- Functions: `camelCase`
- Constants: `UPPER_SNAKE_CASE`

### Directory Structure

```
packages/package-name/
├── src/
│   ├── index.ts          # ESM entry point
│   └── cdn-entry.ts      # CJS/IIFE entry point
├── types/
│   └── global.d.ts       # Global type definitions
├── dist/                 # Build outputs (gitignored)
├── package.json
└── tsconfig.json
```

## Testing

### Manual Testing

1. **Build verification:**
   ```bash
   just verify
   ```

2. **Browser testing:**
   ```bash
   just serve
   # Test in: Chrome, Firefox, Safari, Edge
   ```

3. **Bundle size check:**
   ```bash
   just sizes
   ```

### Automated Testing (CI)

Pull requests trigger GitHub Actions workflows that:
- Build on multiple Node.js versions
- Run type checking
- Verify build outputs
- Test Docker setup
- Check bundle sizes

## Documentation

### Writing Guides

- Use clear, concise language
- Include code examples
- Add troubleshooting sections
- Link to related documentation

### Updating Documentation

When you:
- Add a new feature → Update `docs/guides/cdn.md`
- Change build system → Update `CLAUDE.md`
- Modify APIs → Update JSDoc and `types/global.d.ts`
- Add examples → Update `README.md`

## Upstream Contribution Strategy

This project is designed for upstreaming to ChainSafe/WebZjs. When ready:

### 1. Open GitHub Issue

Use `GITHUB_ISSUE_DRAFT.md` as a template:
- Reference existing issue #102
- Explain motivation and use cases
- Describe technical approach
- Request feedback from maintainers

### 2. Submit Pull Request

Use `PULL_REQUEST_TEMPLATE.md` as a template:
- Link to the GitHub issue
- Provide comprehensive testing evidence
- Include before/after comparisons
- Address potential concerns proactively

### 3. Address Feedback

- Respond promptly to reviewer comments
- Make requested changes
- Update documentation as needed
- Be open to alternative approaches

## Project Structure

### Core Files

- `rollup.config.mjs` - Build configuration
- `package.json` - Root package with workspaces
- `tsconfig.json` - TypeScript configuration
- `justfile` - Task automation

### Packages

- `packages/webzjs-wallet/` - Main wallet library
- `packages/webzjs-keys/` - Key management library

### Documentation

- `docs/guides/cdn.md` - CDN usage guide
- `docs/guides/cross-origin-isolation.md` - COI setup guide
- `CLAUDE.md` - Claude Code guidance
- `README.md` - Project overview

### Examples

- `examples/cdn/index.html` - Interactive demo

### Operations

- `ops/nginx.conf` - nginx with COOP/COEP headers
- `ops/docker-compose.coi.yml` - Docker setup

### CI/CD

- `.github/workflows/cdn-build.yml` - Build and release automation

## Common Tasks

### Adding a New Package

1. Create directory structure:
   ```bash
   mkdir -p packages/new-package/src packages/new-package/types
   ```

2. Add `package.json` with exports field

3. Create entry points:
   - `src/index.ts` (ESM)
   - `src/cdn-entry.ts` (CJS/IIFE)

4. Add TypeScript types:
   - `types/global.d.ts`

5. Update `rollup.config.mjs` with new config

### Updating Dependencies

```bash
# Update workspace package
yarn workspace @chainsafe/webzjs-wallet add dependency@version

# Update root dependencies
yarn add -W dependency@version

# Update all dependencies
yarn up
```

### Troubleshooting Build Issues

See [CLAUDE.md](CLAUDE.md) for detailed troubleshooting guides.

## Questions?

- **Project-specific:** Open an issue in this repository
- **Upstream questions:** Check [ChainSafe/WebZjs issues](https://github.com/ChainSafe/WebZjs/issues)
- **Zcash questions:** Visit [Zcash Community Forum](https://forum.zcashcommunity.com/)

## Code of Conduct

This project follows the [Contributor Covenant Code of Conduct](https://www.contributor-covenant.org/). By participating, you are expected to uphold this code.

## License

By contributing, you agree that your contributions will be licensed under the MIT License. See [LICENSE](LICENSE) for details.

## Acknowledgments

Thank you for helping make Zcash privacy technology more accessible! Your contributions support:

- Web developers building on Zcash
- Educational content creators
- The broader Zcash ecosystem
- Privacy-preserving technology adoption

**Happy coding!**
