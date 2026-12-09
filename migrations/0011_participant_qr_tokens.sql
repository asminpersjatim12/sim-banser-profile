CREATE TABLE IF NOT EXISTS participant_qr_tokens (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  training_id INTEGER NOT NULL REFERENCES training_events(id),
  member_id INTEGER NOT NULL REFERENCES members(id),
  token TEXT NOT NULL UNIQUE,
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  created_at TEXT NOT NULL,
  UNIQUE (training_id, member_id)
);

CREATE INDEX IF NOT EXISTS idx_participant_qr_tokens_lookup
  ON participant_qr_tokens(training_id, token, active);
