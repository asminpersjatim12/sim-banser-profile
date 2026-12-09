ALTER TABLE training_participants
  ADD COLUMN special_unit_code TEXT REFERENCES special_units(code);
