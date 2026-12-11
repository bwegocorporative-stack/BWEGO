CREATE TABLE IF NOT EXISTS notificacoes (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    usuario_id BIGINT UNSIGNED NOT NULL,
    titulo VARCHAR(180) NOT NULL,
    mensagem VARCHAR(1000) NOT NULL,
    tipo ENUM('viagem', 'entrega', 'pedido', 'pagamento', 'sistema', 'promocao') NOT NULL DEFAULT 'sistema',
    referencia_id BIGINT UNSIGNED NULL,
    lida TINYINT(1) NOT NULL DEFAULT 0,
    criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY idx_notificacoes_usuario_lida (usuario_id, lida, criado_em)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET @notificacoes_fk_users = (
    SELECT COUNT(*)
    FROM information_schema.KEY_COLUMN_USAGE
    WHERE CONSTRAINT_SCHEMA = DATABASE()
      AND TABLE_NAME = 'notificacoes'
      AND COLUMN_NAME = 'usuario_id'
      AND REFERENCED_TABLE_NAME = 'users'
      AND CONSTRAINT_NAME = 'fk_notificacoes_usuario'
);

SET @drop_notificacoes_fk = IF(
    @notificacoes_fk_users > 0,
    'ALTER TABLE notificacoes DROP FOREIGN KEY fk_notificacoes_usuario',
    'SELECT 1'
);
PREPARE drop_notificacoes_fk_stmt FROM @drop_notificacoes_fk;
EXECUTE drop_notificacoes_fk_stmt;
DEALLOCATE PREPARE drop_notificacoes_fk_stmt;

SET @notificacoes_fk_usuarios = (
    SELECT COUNT(*)
    FROM information_schema.KEY_COLUMN_USAGE
    WHERE CONSTRAINT_SCHEMA = DATABASE()
      AND TABLE_NAME = 'notificacoes'
      AND COLUMN_NAME = 'usuario_id'
      AND REFERENCED_TABLE_NAME = 'usuarios'
      AND CONSTRAINT_NAME = 'fk_notificacoes_usuario'
);

SET @notificacoes_orfas = (
    SELECT COUNT(*)
    FROM notificacoes n
    LEFT JOIN usuarios u ON u.id = n.usuario_id
    WHERE u.id IS NULL
);

SET @add_notificacoes_fk = IF(
    @notificacoes_fk_usuarios = 0 AND @notificacoes_orfas = 0,
    'ALTER TABLE notificacoes ADD CONSTRAINT fk_notificacoes_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE ON UPDATE CASCADE',
    'SELECT 1'
);
PREPARE add_notificacoes_fk_stmt FROM @add_notificacoes_fk;
EXECUTE add_notificacoes_fk_stmt;
DEALLOCATE PREPARE add_notificacoes_fk_stmt;
