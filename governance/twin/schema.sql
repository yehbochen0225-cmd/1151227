PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS snapshot (
  singleton INTEGER PRIMARY KEY CHECK(singleton=1),
  revision INTEGER NOT NULL CHECK(revision>=1), etag TEXT NOT NULL, payload TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS session (
  id TEXT PRIMARY KEY, started TEXT NOT NULL, total INTEGER NOT NULL CHECK(total BETWEEN 1 AND 10),
  status TEXT NOT NULL CHECK(status IN ('open','complete','closed','interrupted'))
);
CREATE TABLE IF NOT EXISTS reveal (
  record_key TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK(kind IN ('daily','event','blessing')),
  date TEXT NOT NULL, card_id INTEGER NOT NULL CHECK(card_id>=0 AND card_id<78),
  reversed INTEGER NOT NULL CHECK(reversed IN (0,1)), session_id TEXT REFERENCES session(id),
  position INTEGER CHECK(position BETWEEN 0 AND 9),
  CHECK((kind='event' AND session_id IS NOT NULL AND position IS NOT NULL) OR
        (kind<>'event' AND session_id IS NULL AND position IS NULL)),
  UNIQUE(session_id,position)
);
CREATE UNIQUE INDEX IF NOT EXISTS ritual_day ON reveal(kind,date) WHERE kind<>'event';
CREATE INDEX IF NOT EXISTS reveal_card ON reveal(card_id,date) WHERE kind<>'blessing';
CREATE TABLE IF NOT EXISTS letter_day(date TEXT PRIMARY KEY);
CREATE TABLE IF NOT EXISTS variant (
  identity TEXT PRIMARY KEY, kind TEXT NOT NULL, record_key TEXT NOT NULL
);
