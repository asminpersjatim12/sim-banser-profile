ALTER TABLE training_participants ADD COLUMN attendance_owner TEXT;

CREATE INDEX IF NOT EXISTS idx_training_participants_attendance_owner
  ON training_participants(training_id, attendance_owner);
