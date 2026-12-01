CREATE TABLE IF NOT EXISTS palettes (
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
