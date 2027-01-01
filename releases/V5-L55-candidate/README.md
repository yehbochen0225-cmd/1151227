# V5-L55 跨分頁保存保全（候選）
Base: Sites V5-L54 `da6295f77431bc9f57c95fd8c55d29ca3f79b5ee`. Site source synchronization failed before edits; this patch is NOT deployed. No source reset, no main merge, no private diary data.

Apply only to matching local checkout after verifying the source:
```sh
git apply --check arcana-v5-l55-candidate.patch
git apply arcana-v5-l55-candidate.patch
# apply regression-extension.patch to the baseline test file in a separate candidate checkout
git apply --check regression-extension.patch
git apply regression-extension.patch
node public-review-l54-check.cjs BASELINE_DIST dist
```
Existing title/version retained for compatibility in this candidate; bump cache-busting/version only during verified publication. 559 simulated regressions passed with 10 new tests; 303 dist/assets files match original private baseline; the source checkout (including originals) is unchanged. Both patches pass git apply --check against Sites source. Compare-before-write narrows race window but is not atomic across browser tabs; browser-device QA still pending. Recovery export uses existing journal-backup scope (not all local preferences or unsubmitted text). No new media; no network or server diary.
