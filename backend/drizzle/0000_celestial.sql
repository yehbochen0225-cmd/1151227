CREATE TABLE visitors (
 id TEXT PRIMARY KEY,
 token_hash TEXT NOT NULL UNIQUE,
 nickname TEXT NOT NULL,
 focus TEXT NOT NULL,
 tone TEXT NOT NULL,
 consent_at TEXT NOT NULL,
 created_at TEXT NOT NULL,
 last_seen TEXT NOT NULL,
 last_day TEXT NOT NULL,
 visit_count INTEGER NOT NULL DEFAULT 1
);
--> statement-breakpoint
CREATE TABLE readings (
 id TEXT PRIMARY KEY,
 visitor_id TEXT NOT NULL REFERENCES visitors(id) ON DELETE CASCADE,
 kind TEXT NOT NULL CHECK(kind IN ('chart','tarot','daily')),
 title TEXT NOT NULL,
 summary TEXT NOT NULL,
 created_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX readings_by_visitor ON readings(visitor_id,created_at);
--> statement-breakpoint
CREATE TABLE letters (
 id TEXT PRIMARY KEY,
 visitor_id TEXT NOT NULL REFERENCES visitors(id) ON DELETE CASCADE,
 mood TEXT NOT NULL,
 note TEXT NOT NULL,
 created_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX letters_by_visitor ON letters(visitor_id,created_at);
