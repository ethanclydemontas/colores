DROP TABLE IF EXISTS palettes;

CREATE TABLE palettes (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  c1 CHAR(6) NOT NULL,
  c2 CHAR(6) NOT NULL,
  c3 CHAR(6) NOT NULL,
  c4 CHAR(6) NOT NULL,
  tags VARCHAR(255) NOT NULL DEFAULT '',
  colors VARCHAR(255) NOT NULL DEFAULT '',
  owner_hash CHAR(64) NULL,
  likes INT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_palettes_created (created_at),
  INDEX idx_palettes_likes (likes),
  INDEX idx_palettes_tags (tags)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO palettes (c1, c2, c3, c4, tags, colors, likes, created_at) VALUES
('f4afaf', 'e85e5e', 'cd1d1d', '7d1212', '', 'red', 12, '2026-12-01 14:40:00'),
('f8dbbf', 'f3c495', 'efad6c', 'ea9643', '', 'orange', 0, '2026-12-01 10:15:00'),
('faf6c6', 'f6ed8e', 'f1e455', 'eddb1d', '', 'yellow', 19, '2026-11-30 21:00:00'),
('a5e9ab', '64d86e', '2fbc3b', '1f7a26', '', 'green', 40, '2026-11-29 12:00:00'),
('abcced', '68a3df', '2b7aca', '1d5287', '', 'blue', 23, '2026-11-28 17:20:00'),
('c7a5e9', '9e64d8', '752fbc', '4c1f7a', '', 'purple', 65, '2026-11-27 14:30:00'),
('f1b1dc', 'e363b9', 'c72391', '791558', '', 'pink', 38, '2026-11-26 08:40:00'),
('b06c3b', '8e562f', '6b4124', '492c18', '', 'brown', 125, '2026-11-22 11:10:00'),
('362e4c', '272137', '181422', '09080d', '', 'black', 85, '2026-11-18 17:20:00'),
('fdfdfc', 'f5f4f1', 'eeebe6', 'e7e2da', '', 'white', 160, '2026-11-12 13:10:00'),
('d9d9d9', 'a6a6a6', '737373', '404040', '', 'gray', 105, '2026-11-08 12:10:00'),

-- pastel
('fbcfe8', 'fde68a', 'bbf7d0', 'bfdbfe', 'pastel', 'pink,yellow,green,blue', 145, '2026-11-05 09:30:00'),
-- vintage
('d79921', 'cc241d', '98971a', 'b16286', 'vintage', 'orange,red,yellow,pink', 95, '2026-11-03 18:25:00'),
-- retro
('f5c2e7', 'cba6f7', '89b4fa', 'fab387', 'retro', 'pink,purple,blue,orange', 240, '2026-09-15 12:00:00'),
-- neon
('ff79c6', 'bd93f9', '8be9fd', '50fa7b', 'neon', 'pink,purple,blue,green', 310, '2026-07-18 16:40:00'),
-- light
('f8fafc', 'e2e8f0', 'f3f4f6', 'e0f2fe', 'light', 'blue,white', 390, '2026-03-11 13:50:00'),
-- dark
('2e3440', '3b4252', '434c5e', '4c566a', 'dark', 'black,blue', 350, '2026-01-20 11:20:00'),
-- warm
('ff5722', 'ff9800', 'ffc107', '795548', 'warm', 'red,orange,yellow,brown', 425, '2025-12-10 15:10:00'),
-- cold
('8fbcbb', '88c0d0', '81a1c1', '5e81ac', 'cold', 'blue', 620, '2025-11-15 08:30:00'),
-- summer
('facc15', 'fb923c', '2dd4bf', '0ea5e9', 'summer', 'yellow,orange,blue', 900, '2025-11-01 14:15:00'),
-- fall
('d79921', 'd65d0e', 'cc241d', '689d6a', 'fall', 'orange,brown,red,green', 1100, '2025-10-22 12:45:00'),
-- winter
('eceff4', 'd8dee9', '81a1c1', '5e81ac', 'winter', 'white,blue', 780, '2025-10-15 17:35:00'),
-- spring
('a6e3a1', '94e2d5', 'f5c2e7', '89dceb', 'spring', 'green,blue,pink', 1300, '2025-10-08 09:05:00'),

-- rainbow
('e40303', 'ff8c00', '008026', '750787', 'pride', 'red,orange,green,pink', 42, '2026-12-01 15:30:00'),
-- trans
('5bcefa', 'f5a9b8', 'ffffff', 'f5a9b8', 'pride', 'blue,red,white', 75, '2026-11-29 17:35:00'),
-- bisexual
('d60270', '9b4f96', '0038a8', '9b4f96', 'pride', 'pink,blue', 118, '2026-11-24 13:15:00'),
-- pansexual
('ff218c', 'ffd800', '21b1ff', 'ff218c', 'pride', 'pink,yellow,blue', 184, '2026-11-15 09:15:00'),
-- lesbian
('d52d00', 'ef7627', 'ffffff', 'd162a4', 'pride', 'red,orange,white,pink', 220, '2026-10-27 21:00:00'),
-- non-binary
('fff430', 'ffffff', '9c59d1', '2d2d2d', 'pride', 'yellow,white,purple,black', 375, '2026-09-11 08:10:00'),
-- asexual
('000000', 'a3a3a3', 'ffffff', '800080', 'pride', 'black,gray,white,pink', 590, '2026-07-26 16:40:00'),
-- progress
('e40303', '613915', '5bcefa', 'f5a9b8', 'pride', 'red,brown,blue', 860, '2026-05-18 11:25:00');
