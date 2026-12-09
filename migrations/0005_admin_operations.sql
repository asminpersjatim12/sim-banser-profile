CREATE TABLE IF NOT EXISTS members (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  membership_number TEXT UNIQUE,
  full_name TEXT NOT NULL,
  district TEXT NOT NULL DEFAULT '',
  unit_name TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS training_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  program_code TEXT NOT NULL REFERENCES training_programs(code),
  name TEXT NOT NULL,
  location TEXT NOT NULL DEFAULT '',
  starts_on TEXT NOT NULL,
  ends_on TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS skolat_letters (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  training_id INTEGER NOT NULL REFERENCES training_events(id),
  letter_number TEXT NOT NULL UNIQUE,
  issued_on TEXT NOT NULL,
  subject TEXT NOT NULL,
  skolat_structure TEXT NOT NULL,
  document_url TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS attendance_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  training_id INTEGER NOT NULL REFERENCES training_events(id),
  member_id INTEGER NOT NULL REFERENCES members(id),
  attendance_type TEXT NOT NULL CHECK (attendance_type IN ('peserta', 'skolat')),
  attendance_date TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('hadir', 'izin', 'sakit', 'alpa')),
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  UNIQUE (training_id, member_id, attendance_type, attendance_date)
);

CREATE INDEX IF NOT EXISTS idx_training_events_dates
  ON training_events(starts_on, ends_on);

CREATE INDEX IF NOT EXISTS idx_skolat_letters_training
  ON skolat_letters(training_id);

CREATE INDEX IF NOT EXISTS idx_attendance_training_date
  ON attendance_records(training_id, attendance_date);
