-- ============================================================================
-- Program Palestina - Dompet Dhuafa
-- Skema Database MySQL 8+ (InnoDB, utf8mb4_unicode_ci) — Bilingual (ID & EN)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS dd_palestina
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE dd_palestina;

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ----------------------------------------------------------------------------
-- 1. Tabel programs (ID + EN)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS programs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  title VARCHAR(180) NOT NULL,
  title_en VARCHAR(180) DEFAULT NULL,
  slug VARCHAR(160) NOT NULL,
  summary TEXT NOT NULL,
  summary_en TEXT DEFAULT NULL,
  category VARCHAR(80) NOT NULL,
  category_en VARCHAR(80) DEFAULT NULL,
  donate_url VARCHAR(500) NOT NULL DEFAULT 'https://digital.dompetdhuafa.org/donasi/palestina',
  is_featured TINYINT(1) NOT NULL DEFAULT 0,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_programs_slug (slug),
  KEY idx_programs_featured_updated (is_featured, updated_at),
  KEY idx_programs_category (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. Tabel news (ID + EN)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS news (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  program_id BIGINT UNSIGNED NOT NULL,
  title VARCHAR(220) NOT NULL,
  title_en VARCHAR(220) DEFAULT NULL,
  slug VARCHAR(180) NOT NULL,
  excerpt VARCHAR(420) NOT NULL,
  excerpt_en VARCHAR(420) DEFAULT NULL,
  content MEDIUMTEXT NOT NULL,
  content_en MEDIUMTEXT DEFAULT NULL,
  cover_image VARCHAR(500) NOT NULL,
  published_at DATETIME NOT NULL,
  seo_title VARCHAR(160) DEFAULT NULL,
  seo_title_en VARCHAR(160) DEFAULT NULL,
  seo_description VARCHAR(320) DEFAULT NULL,
  seo_description_en VARCHAR(320) DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_news_slug (slug),
  KEY idx_news_published_at (published_at DESC),
  KEY idx_news_program_published (program_id, published_at DESC),
  CONSTRAINT fk_news_program
    FOREIGN KEY (program_id) REFERENCES programs (id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. Tabel media_photos (ID + EN)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS media_photos (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  program_id BIGINT UNSIGNED NOT NULL,
  title VARCHAR(200) NOT NULL,
  title_en VARCHAR(200) DEFAULT NULL,
  alt_text VARCHAR(255) NOT NULL,
  alt_text_en VARCHAR(255) DEFAULT NULL,
  image_url VARCHAR(500) NOT NULL,
  caption VARCHAR(500) DEFAULT NULL,
  caption_en VARCHAR(500) DEFAULT NULL,
  donate_url VARCHAR(500) NOT NULL DEFAULT 'https://digital.dompetdhuafa.org/donasi/palestina',
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_media_photos_program_sort (program_id, sort_order, id),
  KEY idx_media_photos_sort_created (sort_order, created_at DESC),
  CONSTRAINT fk_media_photos_program
    FOREIGN KEY (program_id) REFERENCES programs (id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. Tabel media_videos (ID + EN)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS media_videos (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  program_id BIGINT UNSIGNED NOT NULL,
  title VARCHAR(200) NOT NULL,
  title_en VARCHAR(200) DEFAULT NULL,
  thumbnail_url VARCHAR(500) NOT NULL,
  video_embed_url VARCHAR(500) NOT NULL,
  duration_sec INT UNSIGNED NOT NULL DEFAULT 0,
  donate_url VARCHAR(500) NOT NULL DEFAULT 'https://digital.dompetdhuafa.org/donasi/palestina',
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_media_videos_program_sort (program_id, sort_order, id),
  KEY idx_media_videos_sort_created (sort_order, created_at DESC),
  CONSTRAINT fk_media_videos_program
    FOREIGN KEY (program_id) REFERENCES programs (id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 5. Tabel admin_users (untuk autentikasi Panel Admin)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS admin_users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  username VARCHAR(64) NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(32) NOT NULL DEFAULT 'admin',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_admin_users_username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 6. Tabel site_settings (Pengaturan Umum & Tampilan Web ID + EN)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS site_settings (
  setting_key VARCHAR(64) NOT NULL,
  setting_value TEXT NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (setting_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 7. Tabel faqs (Pertanyaan yang Sering Diajukan ID + EN)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS faqs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  question VARCHAR(255) NOT NULL,
  question_en VARCHAR(255) DEFAULT NULL,
  answer TEXT NOT NULL,
  answer_en TEXT DEFAULT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_faqs_active_sort (is_active, sort_order, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 8. Tabel seo_redirects (Redirect Manager 301 / 302)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS seo_redirects (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  source_path VARCHAR(255) NOT NULL,
  target_url VARCHAR(500) NOT NULL,
  status_code SMALLINT UNSIGNED NOT NULL DEFAULT 301,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  hit_count INT UNSIGNED NOT NULL DEFAULT 0,
  notes VARCHAR(255) DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_seo_redirects_source (source_path),
  KEY idx_seo_redirects_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
