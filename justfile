# justfile - Task automation for WebZjs CDN builds
# Install just: https://github.com/casey/just

# Default recipe (run when just is called without arguments)
default:
    @just --list

# Install dependencies
install:
    yarn install

# Build all formats (ESM + CJS + IIFE)
build-all:
    yarn build:all

# Build CDN formats only (CJS + IIFE)
build-cdn:
    yarn build:cdn

# Build ESM only (default)
build:
    yarn build

# Clean build artifacts
clean:
    yarn clean
    rm -rf packages/*/dist
    @echo "✓ Build artifacts cleaned"

# Type check without emitting
typecheck:
    yarn typecheck

# Serve with Cross-Origin Isolation headers (Docker)
serve:
    @echo "Starting development server with COOP/COEP headers..."
    @echo "Open: http://localhost:8080/examples/cdn/index.html"
    docker-compose -f ops/docker-compose.coi.yml up

# Stop development server
serve-stop:
    docker-compose -f ops/docker-compose.coi.yml down

# Open CDN example in browser
demo:
    @echo "Building project..."
    @just build-cdn
    @echo "Opening demo..."
    @open examples/cdn/index.html || xdg-open examples/cdn/index.html

# Run all checks (typecheck + build)
check:
    @echo "Running type checks..."
    @just typecheck
    @echo "Running build..."
    @just build-all
    @echo "✓ All checks passed"

# Build and serve
dev:
    @just build-cdn
    @just serve

# Create distribution packages
dist: clean build-all
    @echo "Creating distribution packages..."
    cd packages/webzjs-wallet && npm pack
    cd packages/webzjs-keys && npm pack
    @echo "✓ Distribution packages created"

# Show package sizes
sizes:
    @echo "Package sizes:"
    @echo ""
    @echo "WebZjs Wallet:"
    @ls -lh packages/webzjs-wallet/dist/*.js 2>/dev/null || echo "  (not built yet)"
    @echo ""
    @echo "WebZjs Keys:"
    @ls -lh packages/webzjs-keys/dist/*.js 2>/dev/null || echo "  (not built yet)"

# Verify build outputs exist
verify:
    #!/usr/bin/env bash
    set -e
    echo "Verifying build outputs..."

    files=(
        "packages/webzjs-wallet/dist/index.esm.js"
        "packages/webzjs-wallet/dist/index.cjs"
        "packages/webzjs-wallet/dist/webzjs-wallet.iife.js"
        "packages/webzjs-wallet/dist/webzjs-wallet.iife.min.js"
        "packages/webzjs-keys/dist/index.esm.js"
        "packages/webzjs-keys/dist/index.cjs"
        "packages/webzjs-keys/dist/webzjs-keys.iife.js"
        "packages/webzjs-keys/dist/webzjs-keys.iife.min.js"
    )

    missing=0
    for file in "${files[@]}"; do
        if [ -f "$file" ]; then
            echo "✓ $file"
        else
            echo "✗ $file (missing)"
            missing=$((missing + 1))
        fi
    done

    echo ""
    if [ $missing -eq 0 ]; then
        echo "✓ All build outputs present"
    else
        echo "✗ $missing files missing. Run: just build-all"
        exit 1
    fi

# Check COI headers on running server
check-headers:
    @echo "Checking Cross-Origin Isolation headers..."
    @curl -sI http://localhost:8080/examples/cdn/index.html | grep -i "cross-origin" || echo "✗ COI headers not found"

# Watch mode (requires watchexec or similar)
watch:
    @echo "Watching for changes..."
    watchexec -w packages -e ts,js just build-cdn

# Help/documentation
help:
    @echo "WebZjs CDN Build System"
    @echo ""
    @echo "Common tasks:"
    @echo "  just build-cdn    Build CJS and IIFE formats"
    @echo "  just build-all    Build all formats (ESM + CJS + IIFE)"
    @echo "  just serve        Start dev server with COI headers"
    @echo "  just dev          Build and serve"
    @echo "  just demo         Build and open demo in browser"
    @echo "  just clean        Remove build artifacts"
    @echo "  just verify       Check that all builds exist"
    @echo "  just sizes        Show build output sizes"
    @echo ""
    @echo "For more tasks, run: just --list"
