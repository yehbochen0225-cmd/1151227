CREATE TABLE daily_entries (
 visitor_id TEXT NOT NULL REFERENCES visitors(id) ON DELETE CASCADE,
 day TEXT NOT NULL,
 mood TEXT NOT NULL,
 focus TEXT NOT NULL,
 event TEXT NOT NULL,
 reflection TEXT NOT NULL,
 next_step TEXT NOT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 PRIMARY KEY(visitor_id,day)
);
--> statement-breakpoint
CREATE INDEX daily_entries_year ON daily_entries(visitor_id,day);
--> statement-breakpoint
CREATE TABLE story_entries (
 id TEXT PRIMARY KEY,
 visitor_id TEXT NOT NULL REFERENCES visitors(id) ON DELETE CASCADE,
 realm TEXT NOT NULL,
 branch INTEGER NOT NULL CHECK(branch BETWEEN 0 AND 2),
 route TEXT NOT NULL,
 mood TEXT NOT NULL,
 experience TEXT NOT NULL,
 reflection TEXT NOT NULL,
 day TEXT NOT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX story_entries_owner ON story_entries(visitor_id,created_at);
