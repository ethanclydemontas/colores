CREATE DATABASE IF NOT EXISTS colores CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE colores;

CREATE TABLE IF NOT EXISTS palettes (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  c1 CHAR(6) NOT NULL,
  c2 CHAR(6) NOT NULL,
  c3 CHAR(6) NOT NULL,
  c4 CHAR(6) NOT NULL,
  tags VARCHAR(255) NOT NULL DEFAULT '',
  likes INT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_palettes_created (created_at),
  INDEX idx_palettes_likes (likes)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO palettes (c1, c2, c3, c4, tags) VALUES
('f6bdc0', 'f7ede2', 'f5cac3', '84a59d', 'pastel,light,happy'),
('264653', '2a9d8f', 'e9c46a', 'f4a261', 'vintage,warm,summer'),
('e63946', 'f1faee', 'a8dadc', '457b9d', 'retro,cold,happy'),
('1b1b3a', '693668', 'a74482', 'f84aa7', 'neon,dark,retro'),
('d4a373', 'faedcd', 'fefae0', 'e9edc9', 'gold,warm,fall'),
('e0fbfc', 'c2dfe3', '9db4c0', '5c6b73', 'cold,light,winter'),
('ffbe0b', 'fb5607', 'ff006e', '8338ec', 'neon,summer,happy'),
('606c38', '283618', 'fefae0', 'dda15e', 'vintage,dark,fall'),
('cdb4db', 'ffc8dd', 'ffafcc', 'bde0fe', 'pastel,light,spring'),
('f1e3d3', 'c9b79c', 'a44a3f', '312f2f', 'warm,vintage,fall'),
('caf0f8', '90e0ef', '00b4d8', '0077b6', 'cold,light,winter'),
('ffddd2', 'e29578', '83c5be', '006d77', 'summer,happy,retro'),
('d8e2dc', 'ffe5d9', 'ffcad4', 'f4acb7', 'pastel,spring,light'),
('3d405b', '81b29a', 'f2cc8f', 'e07a5f', 'vintage,warm,retro'),
('2b2d42', '8d99ae', 'edf2f4', 'ef233c', 'dark,cold,retro'),
('f7b267', 'f79d65', 'f4845f', 'f27059', 'warm,summer,happy');
