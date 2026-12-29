# ARC-UX-001 Integration contract
Status: isolated prototype, NOT wired into production.
- Keep existing index.html and its go() navigation as the source of truth until route mapping is verified.
- The prototype has six routes; this is NOT a claim that the live site has only six pages.
- Before wiring, enumerate all existing view IDs, deep links, unsaved diary/story guards, and back behavior.
- No auto-save, no reading diary text, no new identity storage.
- Regression gate: run node cross-project/arcana-ux-core.test.mjs and node cross-project/arcana-ux-contract.test.mjs; then manually test mobile, offline, history, seven spreads and image availability.
- Preserve all original photo bytes and historical zodiac art. Asset existence/licensing remains separately unverified.
- Never merge into main until actual browser and backend regression results are recorded.
