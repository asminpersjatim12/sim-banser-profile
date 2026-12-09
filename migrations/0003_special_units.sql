CREATE TABLE IF NOT EXISTS special_units (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  training_program TEXT NOT NULL,
  logo_path TEXT NOT NULL,
  sort_order INTEGER NOT NULL UNIQUE
);

INSERT OR IGNORE INTO special_units (code, name, description, training_program, logo_path, sort_order) VALUES
  ('bagana', 'BAGANA', 'Banser Tanggap Bencana', 'DIKLATSUS', '/assets/special-units/bagana.png', 1),
  ('balakar', 'BALAKAR', 'Satuan Khusus Banser', 'DIKLATSUS', '/assets/special-units/balakar.png', 2),
  ('balantas', 'BALANTAS', 'Banser Lalu Lintas', 'DIKLATSUS', '/assets/special-units/balantas.png', 3),
  ('basada', 'BASADA', 'Banser Husada', 'DIKLATSUS', '/assets/special-units/basada.png', 4),
  ('cpb', 'CPB', 'Corp Provost Banser', 'DIKLATSUS', '/assets/special-units/cpb.png', 5),
  ('protokoler', 'PROTOKOLER', 'Banser Protokoler', 'DIKLATSUS', '/assets/special-units/protokoler.png', 6);
