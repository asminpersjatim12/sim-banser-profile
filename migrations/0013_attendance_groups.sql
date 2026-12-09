ALTER TABLE attendance_sessions ADD COLUMN company_number INTEGER NOT NULL DEFAULT 1;
ALTER TABLE attendance_sessions ADD COLUMN platoon_number INTEGER NOT NULL DEFAULT 1;

CREATE INDEX IF NOT EXISTS idx_attendance_sessions_group
  ON attendance_sessions(training_id, attendance_date, company_number, platoon_number, status);
