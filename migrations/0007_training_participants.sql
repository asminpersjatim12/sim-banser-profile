CREATE TABLE IF NOT EXISTS training_participants (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  training_id INTEGER NOT NULL REFERENCES training_events(id),
  member_id INTEGER NOT NULL REFERENCES members(id),
  screening_status TEXT NOT NULL DEFAULT 'menunggu'
    CHECK (screening_status IN ('menunggu', 'lolos', 'tidak_lolos')),
  created_at TEXT NOT NULL,
  UNIQUE (training_id, member_id)
);

CREATE INDEX IF NOT EXISTS idx_training_participants_screening
  ON training_participants(training_id, screening_status);

INSERT OR IGNORE INTO training_participants (training_id, member_id, screening_status, created_at)
SELECT training_id, member_id, 'lolos', MIN(created_at)
FROM attendance_records
WHERE attendance_type = 'peserta'
GROUP BY training_id, member_id;
