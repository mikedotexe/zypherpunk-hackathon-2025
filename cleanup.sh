#!/bin/bash
#
# Cleanup obsolete files before git push/submission
# Run this to remove old archives, superseded docs, and build artifacts
#

set -e

echo "🧹 Starting cleanup of obsolete files..."
echo ""

# Function to safely remove file/dir if it exists
safe_remove() {
  if [ -e "$1" ]; then
    echo "  ✓ Removing: $1"
    rm -rf "$1"
  else
    echo "  ⊘ Not found: $1"
  fi
}

# Archives (obsolete)
echo "📦 Removing archives..."
safe_remove "archives/"
safe_remove "zypher.zip"
safe_remove "create_archive.sh"

# Old documentation (superseded)
echo ""
echo "📄 Removing superseded documentation..."
safe_remove "ARCHIVE_README.md"
safe_remove "TEST_RESULTS.md"
safe_remove "VERIFICATION_CHECKLIST.md"
safe_remove "PROJECT_SUMMARY.md"

# Optional: Remove draft templates if not using
echo ""
echo "📝 Optional: Remove templates? (y/N)"
read -r -n 1 -p "Remove GITHUB_ISSUE_DRAFT.md and PULL_REQUEST_TEMPLATE.md? " response
echo ""
if [[ "$response" =~ ^[Yy]$ ]]; then
  safe_remove "GITHUB_ISSUE_DRAFT.md"
  safe_remove "PULL_REQUEST_TEMPLATE.md"
  safe_remove "CONTRIBUTING.md"
  echo "  ✓ Templates removed"
else
  echo "  ⊘ Keeping templates"
fi

# Build artifacts & caches (should be gitignored)
echo ""
echo "🗑️  Removing build artifacts and caches..."
safe_remove ".rollup.cache/"
safe_remove "test-results/"
safe_remove "playwright-report/"
safe_remove "tsconfig.tsbuildinfo"
safe_remove ".DS_Store"

# Clean up this script itself?
echo ""
echo "🔥 Remove cleanup script? (y/N)"
read -r -n 1 -p "Remove cleanup.sh after completion? " response
echo ""
REMOVE_SELF=false
if [[ "$response" =~ ^[Yy]$ ]]; then
  REMOVE_SELF=true
fi

echo ""
echo "✅ Cleanup complete!"
echo ""
echo "📊 Summary:"
echo "  Removed: Obsolete archives, superseded docs, build caches"
echo "  Kept: Essential code, current docs, test evidence"
echo ""
echo "🔍 Next steps:"
echo "  1. Review: git status"
echo "  2. Test: yarn build && yarn test:smoke"
echo "  3. Commit: git add -A && git commit -m 'Clean up obsolete files'"
echo ""

if [ "$REMOVE_SELF" = true ]; then
  echo "🔥 Removing cleanup script..."
  rm -- "$0"
fi
