CREATE TABLE tarot_journeys (
 id TEXT PRIMARY KEY,
 visitor_id TEXT NOT NULL REFERENCES visitors(id) ON DELETE CASCADE,
 title TEXT NOT NULL,
 focus TEXT NOT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX tarot_journeys_owner ON tarot_journeys(visitor_id,updated_at);
--> statement-breakpoint
CREATE TABLE tarot_turns (
 id TEXT PRIMARY KEY,
 journey_id TEXT NOT NULL REFERENCES tarot_journeys(id) ON DELETE CASCADE,
 visitor_id TEXT NOT NULL REFERENCES visitors(id) ON DELETE CASCADE,
 seq INTEGER NOT NULL,
 question TEXT NOT NULL,
 focus TEXT NOT NULL,
 spread TEXT NOT NULL,
 cards_json TEXT NOT NULL,
 created_at TEXT NOT NULL,
 UNIQUE(journey_id,seq)
);
--> statement-breakpoint
CREATE INDEX tarot_turns_owner ON tarot_turns(visitor_id,journey_id,seq);
