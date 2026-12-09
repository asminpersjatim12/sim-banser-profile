CREATE TABLE IF NOT EXISTS training_programs (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  logo_path TEXT NOT NULL,
  tag_primary TEXT NOT NULL,
  tag_secondary TEXT NOT NULL,
  sort_order INTEGER NOT NULL UNIQUE
);

INSERT OR IGNORE INTO training_programs (code, name, description, logo_path, tag_primary, tag_secondary, sort_order) VALUES
  ('susbalan', 'SUSBALAN', 'Kursus Banser lanjutan sebagai jenjang kaderisasi tingkat wilayah.', '/assets/training-programs/susbalan.png', 'Jenjang lanjutan', 'Wilayah', 1),
  ('suspelat-i', 'SUSPELAT I', 'Pelatihan instruktur tingkat dasar untuk menangani Diklatsar.', '/assets/training-programs/suspelat-i.png', 'Pelatih tingkat dasar', 'Wilayah', 2),
  ('diklatsus', 'DIKLATSUS', 'Pendidikan dan latihan khusus sesuai kualifikasi serta keahlian satuan.', '/assets/training-programs/diklatsus.png', 'Pendidikan kejuruan', 'Khusus', 3);
