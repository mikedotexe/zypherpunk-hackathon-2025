# Files to Remove Before Git Push/Submission

## 🗑️ Recommended Deletions

### Archive Files (Obsolete)
These are old archives from previous iterations:
- `archives/` - Entire directory with old zip files
- `zypher.zip` - Duplicate archive in root
- `create_archive.sh` - Archive creation script (not needed)

### Old Documentation (Superseded)
These docs are outdated or replaced by newer versions:
- `ARCHIVE_README.md` - Old README (superseded by current README.md)
- `TEST_RESULTS.md` - Old test results (superseded by TEST_RESULTS_TSUP.md)
- `VERIFICATION_CHECKLIST.md` - Pre-implementation checklist (completed)
- `PROJECT_SUMMARY.md` - Initial summary (superseded by current docs)
- `GITHUB_ISSUE_DRAFT.md` - Draft issue (use when ready to post)
- `PULL_REQUEST_TEMPLATE.md` - PR template (use when ready to submit)

### Build Artifacts & Caches (Should be in .gitignore)
- `.rollup.cache/` - Rollup cache (we use tsup now)
- `test-results/` - Playwright test artifacts
- `playwright-report/` - Playwright HTML reports
- `tsconfig.tsbuildinfo` - TypeScript build info cache
- `.DS_Store` - macOS system file

### Keep for Reference (Optional)
These might be useful for hackathon judges/reviewers:
- `PROJECT_SCOPE.md` - Original requirements (shows planning)
- `TESTING_COMPLETE.md` - Test evidence (shows thoroughness)
- `INLINING_COMPLETE.md` - Latest implementation (shows completion)
- `TEST_RESULTS_TSUP.md` - Comprehensive test results

---

## ✅ Recommended Actions

### 1. Delete Obsolete Files
```bash
# Archives
rm -rf archives/
rm zypher.zip
rm create_archive.sh

# Old docs
rm ARCHIVE_README.md
rm TEST_RESULTS.md
rm VERIFICATION_CHECKLIST.md
rm PROJECT_SUMMARY.md

# Caches (should be gitignored anyway)
rm -rf .rollup.cache/
rm -rf test-results/
rm -rf playwright-report/
rm tsconfig.tsbuildinfo
rm .DS_Store
```

### 2. Keep but Review
Decide if these add value for submission:
- `GITHUB_ISSUE_DRAFT.md` - Delete if not posting issue yet
- `PULL_REQUEST_TEMPLATE.md` - Delete if not submitting PR yet
- `CONTRIBUTING.md` - Keep if encouraging contributions

### 3. Update .gitignore
Add missing entries:
```bash
# Build caches
.rollup.cache/
tsconfig.tsbuildinfo

# Test artifacts
test-results/
playwright-report/

# OS files
.DS_Store

# Archives (if creating locally)
archives/
*.zip
```

---

## 📁 Final Clean Structure

After cleanup, root should contain:

### Essential Code
- `package.json`, `yarn.lock`, `tsconfig.json`
- `packages/` - Source code
- `tools/` - Build plugins
- `scripts/` - Build/utility scripts
- `tests/` - Test suite
- `examples/` - Demo HTML
- `ops/` - Deployment configs
- `docs/` - Documentation

### Essential Documentation
- `README.md` - Main documentation
- `CLAUDE.md` - Developer guide
- `LICENSE` - MIT license
- `justfile` - Task automation
- `playwright.config.ts` - Test config
- `serve-coi.py` - Local dev server

### Evidence/Reference (Keep for Submission)
- `PROJECT_SCOPE.md` - Original requirements
- `TEST_RESULTS_TSUP.md` - Test evidence
- `INLINING_COMPLETE.md` - Implementation summary
- `TESTING_COMPLETE.md` - Completion evidence

### Optional (Delete if not using)
- `CONTRIBUTING.md` - If not accepting contributions yet
- `GITHUB_ISSUE_DRAFT.md` - If not posting issue yet
- `PULL_REQUEST_TEMPLATE.md` - If not submitting PR yet

---

## 🔍 Size Reduction

**Before cleanup:** ~350KB+ in obsolete files
**After cleanup:** Remove ~300KB+ of unnecessary files

Files to delete total:
- archives/zypher.zip: ~120KB
- zypher.zip: ~60KB
- Old markdown files: ~100KB+
- Cache directories: varies

---

## ⚠️ Important Notes

1. **Check .gitignore** - Ensure build artifacts are already ignored
2. **Git status** - Review what's currently tracked
3. **Backup first** - Consider creating a backup branch
4. **Test after cleanup** - Run `yarn build && yarn test:smoke` to ensure nothing broke

---

## 🎯 For Hackathon Submission

**Recommended approach:**
1. Delete all obsolete files
2. Keep evidence files (PROJECT_SCOPE.md, TEST_RESULTS_TSUP.md, etc.)
3. Ensure .gitignore covers all build artifacts
4. Clean git history (optional: `git filter-branch` if needed)
5. Final test: Fresh clone → `yarn install && yarn build && yarn test:smoke`

**This presents:**
- ✅ Clean, professional codebase
- ✅ Clear evidence of thoroughness
- ✅ No confusing obsolete files
- ✅ Easy for judges to navigate

