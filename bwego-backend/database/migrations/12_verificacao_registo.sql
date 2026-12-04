CREATE TABLE IF NOT EXISTS verificacao_registo (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    registration_id CHAR(36) NOT NULL,
    email_hash CHAR(64) NOT NULL,
    phone_hash CHAR(64) NOT NULL,
    ip_hash CHAR(64) NOT NULL,
    email_code_hash CHAR(64) NULL,
    phone_code_hash CHAR(64) NULL,
    email_attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
    phone_attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
    expires_at DATETIME NOT NULL,
    verified_at DATETIME NULL,
    registration_token_hash CHAR(64) NULL,
    registration_token_expires_at DATETIME NULL,
    used_at DATETIME NULL,
    invalidated_at DATETIME NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_verificacao_registo_registration (registration_id),
    KEY idx_verificacao_registo_email_created (email_hash, created_at),
    KEY idx_verificacao_registo_phone_created (phone_hash, created_at),
    KEY idx_verificacao_registo_ip_created (ip_hash, created_at),
    KEY idx_verificacao_registo_token (registration_token_hash)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;
