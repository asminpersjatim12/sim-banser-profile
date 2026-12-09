CREATE TABLE IF NOT EXISTS training_material_attendance (
  training_id INTEGER NOT NULL REFERENCES training_events(id),
  member_id INTEGER NOT NULL REFERENCES members(id),
  material_number INTEGER NOT NULL CHECK (material_number BETWEEN 1 AND 22),
  attendance_date TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('hadir', 'izin', 'sakit', 'alpa')),
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  PRIMARY KEY (training_id, member_id, material_number)
);

CREATE INDEX IF NOT EXISTS idx_training_material_attendance_date
  ON training_material_attendance(training_id, attendance_date);
