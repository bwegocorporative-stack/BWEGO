CREATE TABLE IF NOT EXISTS delivery_solicitacoes (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    codigo_pedido VARCHAR(60) NOT NULL UNIQUE,
    usuario_id BIGINT UNSIGNED NOT NULL,
    nome_produto VARCHAR(200) NOT NULL,
    descricao TEXT NOT NULL,
    foto_url TEXT NOT NULL,
    estado ENUM(
        'aguardando_aprovacao',
        'aguardando_confirmacao',
        'em_preparacao',
        'a_caminho',
        'concluido',
        'cancelado'
    ) NOT NULL DEFAULT 'aguardando_aprovacao',
    preco DECIMAL(12,2) NULL,
    resposta_admin TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_delivery_solicitacoes_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuarios(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    INDEX idx_delivery_solicitacoes_usuario (usuario_id),
    INDEX idx_delivery_solicitacoes_estado (estado),
    INDEX idx_delivery_solicitacoes_data (created_at)
) ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_unicode_ci;
