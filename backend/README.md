# BO-CHEN YEH · The Book of Arcana — V1.0
An original medieval mystical tarot experience. The public GitHub Pages front end and the Cloudflare Worker companion use the same compiled HTML. The previous personal photo/seasonal/game journal remains separately accessible.
## Build and test
`bash scripts/build.sh` compiles the engine, browser client, and Worker. `node scripts/test.mjs` tests three spreads, question-level persistence, replay, visitor authorization, record isolation, deletion and CORS using an in-memory SQLite adapter.
## Experience
- Eight story chambers use BO-CHEN YEH's own previously published IG landscape photos.
- 78-card symbolic deck, three spreads (1/3/5), upright/reversed; original 22 major arcana paintings and four minor suit illustration families, distinct rank labels. Original art sheets in tarot-assets/.
- One independent shuffle per question. The journey timeline retains each completed spread; follow-up suggestions and new topics have separate chapter or journey state. Reading interpretations are curated symbolic content, not AI-generated forecasts or scientific predictions.
- Guest visits are not automatically tracked. Opt-in visitor memory requires a nickname, preference, consent and a 256-bit recovery secret. Store the hash only; token is in browser storage. Users may save a whole journey with consent, restore it, continue, delete a specific journey, or erase all personal records. The service is not end-to-end encrypted.
- Five original classical-inspired music moods are user-activated: welcome, draw ritual, reading interpretation, warm letter and archive.
## API and database
GET /api/health, POST /api/tarot (stateless); POST /api/visitors; GET/PATCH/DELETE /api/me; POST /api/visit; GET/POST/DELETE /api/readings and /api/letters; GET /api/journeys; GET/PUT/DELETE /api/journeys/:id. Authenticated queries scope by visitor ID; PUT requires explicit consent and validates spread size, unique card IDs and origin. D1 migrations are append-only: 0000 original visitors/readings/letters; 0001 tarot_journeys and tarot_turns. The former natal chart feature and calculation endpoint have been removed. Legacy records are not silently deleted. No credentials are in source.
