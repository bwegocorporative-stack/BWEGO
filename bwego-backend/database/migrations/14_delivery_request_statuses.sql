ALTER TABLE delivery_solicitacoes
    MODIFY COLUMN estado ENUM(
        'aguardando_aprovacao',
        'aguardando_confirmacao',
        'em_preparacao',
        'a_caminho',
        'concluido',
        'cancelado'
    ) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'aguardando_aprovacao';
