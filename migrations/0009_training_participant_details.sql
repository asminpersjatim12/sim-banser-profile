ALTER TABLE training_participants ADD COLUMN delegation TEXT NOT NULL DEFAULT '';
ALTER TABLE training_participants ADD COLUMN whatsapp TEXT NOT NULL DEFAULT '';
ALTER TABLE training_participants ADD COLUMN birth_place TEXT NOT NULL DEFAULT '';
ALTER TABLE training_participants ADD COLUMN birth_date TEXT NOT NULL DEFAULT '';
ALTER TABLE training_participants ADD COLUMN national_id TEXT NOT NULL DEFAULT '';
ALTER TABLE training_participants ADD COLUMN address TEXT NOT NULL DEFAULT '';
ALTER TABLE training_participants ADD COLUMN education TEXT NOT NULL DEFAULT '';
ALTER TABLE training_participants ADD COLUMN occupation TEXT NOT NULL DEFAULT '';

CREATE UNIQUE INDEX IF NOT EXISTS idx_training_participants_national_id
  ON training_participants(training_id, national_id)
  WHERE national_id <> '';
