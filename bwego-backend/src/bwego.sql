-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1:3306
-- Tempo de geração: 09/12/2026 às 12:55
-- Versão do servidor: 8.4.7
-- Versão do PHP: 8.3.28

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Banco de dados: `bwego`
--

-- --------------------------------------------------------

--
-- Estrutura para tabela `auth_session_versions`
--

DROP TABLE IF EXISTS `auth_session_versions`;
CREATE TABLE IF NOT EXISTS `auth_session_versions` (
  `user_id` bigint UNSIGNED NOT NULL,
  `version` int UNSIGNED NOT NULL DEFAULT '0',
  PRIMARY KEY (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estrutura para tabela `avaliacoes`
--

DROP TABLE IF EXISTS `avaliacoes`;
CREATE TABLE IF NOT EXISTS `avaliacoes` (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `usuario_avaliador_id` bigint UNSIGNED NOT NULL,
  `usuario_avaliado_id` bigint UNSIGNED DEFAULT NULL,
  `viagem_id` bigint UNSIGNED DEFAULT NULL,
  `entrega_id` bigint UNSIGNED DEFAULT NULL,
  `pedido_id` bigint UNSIGNED DEFAULT NULL,
  `nota` tinyint UNSIGNED NOT NULL,
  `comentario` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `criado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_avaliacoes_avaliador` (`usuario_avaliador_id`),
  KEY `fk_avaliacoes_viagem` (`viagem_id`),
  KEY `fk_avaliacoes_entrega` (`entrega_id`),
  KEY `fk_avaliacoes_pedido` (`pedido_id`),
  KEY `idx_avaliacoes_avaliado` (`usuario_avaliado_id`,`criado_em`)
) ;

-- --------------------------------------------------------

--
-- Estrutura para tabela `carteiras`
--

DROP TABLE IF EXISTS `carteiras`;
CREATE TABLE IF NOT EXISTS `carteiras` (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `usuario_id` bigint UNSIGNED NOT NULL,
  `saldo` decimal(14,2) NOT NULL DEFAULT '0.00',
  `moeda` char(3) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'AOA',
  `estado` enum('ativa','bloqueada','encerrada') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ativa',
  `criado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `atualizado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_carteiras_usuario` (`usuario_id`)
) ;

--
-- Despejando dados para a tabela `carteiras`
--

INSERT INTO `carteiras` (`id`, `usuario_id`, `saldo`, `moeda`, `estado`, `criado_em`, `atualizado_em`) VALUES
(8, 3, 500.00, 'AOA', 'ativa', '2026-11-07 10:33:00', '2026-12-08 16:41:06'),
(11, 1, 100.00, 'AOA', 'ativa', '2026-11-07 10:34:47', '2026-11-07 10:34:47'),
(12, 2, 0.00, 'AOA', 'ativa', '2026-11-07 10:34:47', '2026-11-07 10:34:47'),
(68, 4, 20000.00, 'AOA', 'ativa', '2026-12-08 14:49:56', '2026-12-08 16:42:44');

-- --------------------------------------------------------

--
-- Estrutura para tabela `categorias_produtos`
--

DROP TABLE IF EXISTS `categorias_produtos`;
CREATE TABLE IF NOT EXISTS `categorias_produtos` (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `parceiro_id` bigint UNSIGNED DEFAULT NULL,
  `nome` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `descricao` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `ativo` tinyint(1) NOT NULL DEFAULT '1',
  `criado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_categorias_parceiro` (`parceiro_id`,`ativo`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Despejando dados para a tabela `categorias_produtos`
--

INSERT INTO `categorias_produtos` (`id`, `parceiro_id`, `nome`, `descricao`, `ativo`, `criado_em`) VALUES
(1, NULL, 'ARROZ', 'Arroz Tio Lucas 1KG', 1, '2026-11-07 14:36:40'),
(2, NULL, 'Massas', 'Massas em cereais', 1, '2026-12-08 13:22:40');

-- --------------------------------------------------------

--
-- Estrutura para tabela `comprovativos_entrega`
--

DROP TABLE IF EXISTS `comprovativos_entrega`;
CREATE TABLE IF NOT EXISTS `comprovativos_entrega` (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `entrega_id` bigint UNSIGNED NOT NULL,
  `url_arquivo` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `public_id` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `tipo` enum('foto','assinatura','codigo') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'foto',
  `criado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_comprovativos_entrega` (`entrega_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estrutura para tabela `cupons`
--

DROP TABLE IF EXISTS `cupons`;
CREATE TABLE IF NOT EXISTS `cupons` (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `codigo` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `descricao` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `tipo` enum('percentual','valor_fixo') COLLATE utf8mb4_unicode_ci NOT NULL,
  `valor` decimal(12,2) NOT NULL,
  `valor_minimo` decimal(12,2) NOT NULL DEFAULT '0.00',
  `limite_utilizacoes` int UNSIGNED DEFAULT NULL,
  `utilizacoes` int UNSIGNED NOT NULL DEFAULT '0',
  `inicio_em` datetime NOT NULL,
  `termina_em` datetime NOT NULL,
  `ativo` tinyint(1) NOT NULL DEFAULT '1',
  `criado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_cupons_codigo` (`codigo`),
  KEY `idx_cupons_ativo_periodo` (`ativo`,`inicio_em`,`termina_em`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estrutura para tabela `cupons_utilizados`
--

DROP TABLE IF EXISTS `cupons_utilizados`;
CREATE TABLE IF NOT EXISTS `cupons_utilizados` (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `cupom_id` bigint UNSIGNED NOT NULL,
  `usuario_id` bigint UNSIGNED NOT NULL,
  `viagem_id` bigint UNSIGNED DEFAULT NULL,
  `pedido_id` bigint UNSIGNED DEFAULT NULL,
  `valor_desconto` decimal(12,2) NOT NULL,
  `utilizado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_cupons_utilizados_cupom` (`cupom_id`),
  KEY `fk_cupons_utilizados_viagem` (`viagem_id`),
  KEY `fk_cupons_utilizados_pedido` (`pedido_id`),
  KEY `idx_cupom_utilizado_usuario` (`usuario_id`,`utilizado_em`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estrutura para tabela `delivery_solicitacoes`
--

DROP TABLE IF EXISTS `delivery_solicitacoes`;
CREATE TABLE IF NOT EXISTS `delivery_solicitacoes` (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `codigo_pedido` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL,
  `usuario_id` bigint UNSIGNED NOT NULL,
  `nome_produto` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `descricao` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `foto_url` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `estado` enum('aguardando_aprovacao','aguardando_confirmacao','em_preparacao','a_caminho','concluido','cancelado') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'aguardando_aprovacao',
  `preco` decimal(12,2) DEFAULT NULL,
  `resposta_admin` text COLLATE utf8mb4_unicode_ci,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `codigo_pedido` (`codigo_pedido`),
  KEY `idx_delivery_solicitacoes_usuario` (`usuario_id`),
  KEY `idx_delivery_solicitacoes_estado` (`estado`),
  KEY `idx_delivery_solicitacoes_data` (`created_at`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Despejando dados para a tabela `delivery_solicitacoes`
--

INSERT INTO `delivery_solicitacoes` (`id`, `codigo_pedido`, `usuario_id`, `nome_produto`, `descricao`, `foto_url`, `estado`, `preco`, `resposta_admin`, `created_at`, `updated_at`) VALUES
(1, 'PED-20261208-10831A7AA2611E82', 3, 'PIZZA', '4 CAIXA DE PIZZA.\r\n\r\nCazenga para viana', 'https://res.cloudinary.com/mjithijq/image/upload/v1796731235/bwego/delivery/iuqmgelpnv9m77ert2s8.jpg', 'em_preparacao', 4500.00, 'Deve pagar o valor para confirmar a viagem.', '2026-12-08 12:00:35', '2026-12-08 12:02:57');

-- --------------------------------------------------------

--
-- Estrutura para tabela `documentos_motoristas`
--

DROP TABLE IF EXISTS `documentos_motoristas`;
CREATE TABLE IF NOT EXISTS `documentos_motoristas` (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `motorista_id` bigint UNSIGNED NOT NULL,
  `tipo` enum('bi','carta_conducao','livrete','seguro','outro') COLLATE utf8mb4_unicode_ci NOT NULL,
  `numero_documento` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `url_arquivo` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `public_id` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `data_validade` date DEFAULT NULL,
  `estado` enum('pendente','aprovado','rejeitado','expirado') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pendente',
  `observacao` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `criado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `atualizado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_documentos_motorista_estado` (`motorista_id`,`estado`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estrutura para tabela `enderecos`
--

DROP TABLE IF EXISTS `enderecos`;
CREATE TABLE IF NOT EXISTS `enderecos` (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `usuario_id` bigint UNSIGNED NOT NULL,
  `nome` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Casa',
  `endereco` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `referencia` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `cidade` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Luanda',
  `provincia` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Luanda',
  `latitude` decimal(10,7) NOT NULL,
  `longitude` decimal(10,7) NOT NULL,
  `principal` tinyint(1) NOT NULL DEFAULT '0',
  `criado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_enderecos_usuario` (`usuario_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estrutura para tabela `enderecos_usuarios`
--

DROP TABLE IF EXISTS `enderecos_usuarios`;
CREATE TABLE IF NOT EXISTS `enderecos_usuarios` (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `usuario_id` bigint UNSIGNED NOT NULL,
  `etiqueta` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Outro',
  `destinatario` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `telefone_destinatario` varchar(25) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `endereco` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `referencia` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `municipio` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `provincia` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `latitude` decimal(10,7) DEFAULT NULL,
  `longitude` decimal(10,7) DEFAULT NULL,
  `principal` tinyint(1) NOT NULL DEFAULT '0',
  `criado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `atualizado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_enderecos_usuario` (`usuario_id`),
  KEY `idx_enderecos_principal` (`usuario_id`,`principal`)
) ;

-- --------------------------------------------------------

--
-- Estrutura para tabela `entregas`
--

DROP TABLE IF EXISTS `entregas`;
CREATE TABLE IF NOT EXISTS `entregas` (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `codigo_entrega` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `usuario_id` bigint UNSIGNED NOT NULL,
  `motorista_id` bigint UNSIGNED DEFAULT NULL,
  `tipo_entrega` enum('documentos','encomendas','supermercado','farmacia','alimentacao','outros') COLLATE utf8mb4_unicode_ci DEFAULT 'encomendas',
  `descricao` text COLLATE utf8mb4_unicode_ci,
  `observacoes` text COLLATE utf8mb4_unicode_ci,
  `remetente_nome` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `remetente_telefone` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `origem_nome` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `origem_endereco` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `origem_latitude` decimal(10,8) DEFAULT NULL,
  `origem_longitude` decimal(11,8) DEFAULT NULL,
  `destinatario_nome` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `destinatario_telefone` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `destino_nome` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `destino_endereco` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `destino_latitude` decimal(10,8) DEFAULT NULL,
  `destino_longitude` decimal(11,8) DEFAULT NULL,
  `quantidade` int UNSIGNED DEFAULT '1',
  `peso_kg` decimal(10,2) DEFAULT NULL,
  `valor_declarado` decimal(12,2) DEFAULT '0.00',
  `distancia_km` decimal(10,2) DEFAULT '0.00',
  `duracao_estimada_minutos` int DEFAULT NULL,
  `preco_estimado` decimal(12,2) NOT NULL DEFAULT '0.00',
  `preco_final` decimal(12,2) DEFAULT NULL,
  `taxa_plataforma` decimal(12,2) DEFAULT '0.00',
  `moeda` varchar(10) COLLATE utf8mb4_unicode_ci DEFAULT 'AOA',
  `estado` enum('pendente','procurando_estafeta','aceite','a_caminho_recolha','recolhida','em_transito','entregue','cancelada','rejeitada') COLLATE utf8mb4_unicode_ci DEFAULT 'pendente',
  `estado_pagamento` enum('pendente','pago','falhado','reembolsado') COLLATE utf8mb4_unicode_ci DEFAULT 'pendente',
  `metodo_pagamento` enum('dinheiro','carteira','multicaixa','transferencia') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `codigo_confirmacao` varchar(10) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `comprovativo_entrega` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `recebido_por` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `motivo_cancelamento` text COLLATE utf8mb4_unicode_ci,
  `cancelado_por` enum('cliente','estafeta','administrador') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `avaliacao_cliente` decimal(2,1) DEFAULT NULL,
  `comentario_cliente` text COLLATE utf8mb4_unicode_ci,
  `data_solicitacao` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `data_aceite` datetime DEFAULT NULL,
  `data_recolha` datetime DEFAULT NULL,
  `data_entrega` datetime DEFAULT NULL,
  `data_cancelamento` datetime DEFAULT NULL,
  `data_atualizacao` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `codigo_entrega` (`codigo_entrega`),
  KEY `idx_entrega_usuario` (`usuario_id`),
  KEY `idx_entrega_motorista` (`motorista_id`),
  KEY `idx_entrega_estado` (`estado`),
  KEY `idx_entrega_tipo` (`tipo_entrega`),
  KEY `idx_entrega_pagamento` (`estado_pagamento`),
  KEY `idx_entrega_data` (`data_solicitacao`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estrutura para tabela `estoque`
--

DROP TABLE IF EXISTS `estoque`;
CREATE TABLE IF NOT EXISTS `estoque` (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `produto_id` bigint UNSIGNED NOT NULL,
  `quantidade` int NOT NULL DEFAULT '0',
  `quantidade_reservada` int NOT NULL DEFAULT '0',
  `atualizado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_estoque_produto` (`produto_id`)
) ;

-- --------------------------------------------------------

--
-- Estrutura para tabela `gestores`
--

DROP TABLE IF EXISTS `gestores`;
CREATE TABLE IF NOT EXISTS `gestores` (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `nome` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `telefone` varchar(25) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(190) COLLATE utf8mb4_unicode_ci NOT NULL,
  `funcao` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `foto_url` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `foto_public_id` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `senha_hash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `ativo` tinyint(1) NOT NULL DEFAULT '1',
  `ultimo_login` datetime DEFAULT NULL,
  `criado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `atualizado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_gestores_email` (`email`),
  UNIQUE KEY `uq_gestores_telefone` (`telefone`),
  KEY `idx_gestores_ativo` (`ativo`)
) ;

--
-- Despejando dados para a tabela `gestores`
--

INSERT INTO `gestores` (`id`, `nome`, `telefone`, `email`, `funcao`, `foto_url`, `foto_public_id`, `senha_hash`, `ativo`, `ultimo_login`, `criado_em`, `atualizado_em`) VALUES
(1, 'Luís Bombo', '943174558', 'luisbombo@gmail.com', 'Gestor de Sistema', 'https://res.cloudinary.com/mjithijq/image/upload/v1796738426/bwego/perfis/1796738423433-479792626.jpg', 'bwego/perfis/1796738423433-479792626', '$2b$12$jJDmgBtzkSzc7NZY70mFru3lI/C3Sn2jO0G78nu2ZHfM6Z2Dkv2cG', 1, NULL, '2026-11-07 18:11:35', '2026-12-08 14:00:26'),
(2, 'Lúcio  Leitão', '937006822', 'lucioaguinaldogaspar9@gmail.com', 'Gestor de Sistema', 'https://res.cloudinary.com/mjithijq/image/upload/v1794075700/bwego/perfis/1794075697099-219037424.jpg', 'bwego/perfis/1794075697099-219037424', '$2b$12$82PyFLcdAARNBnhiKKddBuspioDe9zjXyF2DZXHN6U1tappx7ehMy', 1, '2026-11-13 06:56:43', '2026-11-07 18:14:54', '2026-11-13 05:56:43');

-- --------------------------------------------------------

--
-- Estrutura para tabela `historico_entregas`
--

DROP TABLE IF EXISTS `historico_entregas`;
CREATE TABLE IF NOT EXISTS `historico_entregas` (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `entrega_id` bigint UNSIGNED NOT NULL,
  `estado` enum('pendente','aceite','recolhida','em_transito','entregue','cancelada') COLLATE utf8mb4_unicode_ci NOT NULL,
  `alterado_por` bigint UNSIGNED DEFAULT NULL,
  `observacao` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `criado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_historico_entregas_usuario` (`alterado_por`),
  KEY `idx_historico_entregas_data` (`entrega_id`,`criado_em`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estrutura para tabela `historico_localizacoes`
--

DROP TABLE IF EXISTS `historico_localizacoes`;
CREATE TABLE IF NOT EXISTS `historico_localizacoes` (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `viagem_id` bigint UNSIGNED NOT NULL,
  `motorista_id` bigint UNSIGNED NOT NULL,
  `latitude` decimal(10,7) NOT NULL,
  `longitude` decimal(10,7) NOT NULL,
  `registado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_hist_local_motorista` (`motorista_id`),
  KEY `idx_hist_local_viagem_tempo` (`viagem_id`,`registado_em`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estrutura para tabela `historico_pedidos`
--

DROP TABLE IF EXISTS `historico_pedidos`;
CREATE TABLE IF NOT EXISTS `historico_pedidos` (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `pedido_id` bigint UNSIGNED NOT NULL,
  `estado` enum('pendente','confirmado','em_preparacao','pronto','em_entrega','entregue','cancelado') COLLATE utf8mb4_unicode_ci NOT NULL,
  `alterado_por` bigint UNSIGNED DEFAULT NULL,
  `observacao` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `criado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_historico_pedido_usuario` (`alterado_por`),
  KEY `idx_historico_pedido_data` (`pedido_id`,`criado_em`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estrutura para tabela `historico_viagens`
--

DROP TABLE IF EXISTS `historico_viagens`;
CREATE TABLE IF NOT EXISTS `historico_viagens` (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `viagem_id` bigint UNSIGNED NOT NULL,
  `estado` enum('pendente','aceite','motorista_a_caminho','passageiro_a_bordo','em_andamento','concluida','cancelada') COLLATE utf8mb4_unicode_ci NOT NULL,
  `alterado_por` bigint UNSIGNED DEFAULT NULL,
  `observacao` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `criado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_historico_viagens_usuario` (`alterado_por`),
  KEY `idx_historico_viagens_viagem_data` (`viagem_id`,`criado_em`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estrutura para tabela `imagens_produtos`
--

DROP TABLE IF EXISTS `imagens_produtos`;
CREATE TABLE IF NOT EXISTS `imagens_produtos` (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `produto_id` bigint UNSIGNED NOT NULL,
  `url_imagem` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `public_id` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `principal` tinyint(1) NOT NULL DEFAULT '0',
  `criado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_imagens_produto` (`produto_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estrutura para tabela `itens_pedidos`
--

DROP TABLE IF EXISTS `itens_pedidos`;
CREATE TABLE IF NOT EXISTS `itens_pedidos` (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `pedido_id` bigint UNSIGNED NOT NULL,
  `produto_id` bigint UNSIGNED NOT NULL,
  `nome_produto` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `descricao_produto` text COLLATE utf8mb4_unicode_ci,
  `quantidade` int UNSIGNED NOT NULL DEFAULT '1',
  `preco_unitario` decimal(12,2) NOT NULL,
  `desconto` decimal(12,2) NOT NULL DEFAULT '0.00',
  `subtotal` decimal(12,2) NOT NULL DEFAULT '0.00',
  `estado` enum('pendente','confirmado','indisponivel','cancelado','entregue') COLLATE utf8mb4_unicode_ci DEFAULT 'pendente',
  `observacoes` text COLLATE utf8mb4_unicode_ci,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_itens_pedido` (`pedido_id`),
  KEY `idx_itens_produto` (`produto_id`),
  KEY `idx_itens_estado` (`estado`)
) ;

-- --------------------------------------------------------

--
-- Estrutura para tabela `localizacoes_motoristas`
--

DROP TABLE IF EXISTS `localizacoes_motoristas`;
CREATE TABLE IF NOT EXISTS `localizacoes_motoristas` (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `motorista_id` bigint UNSIGNED NOT NULL,
  `latitude` decimal(10,7) NOT NULL,
  `longitude` decimal(10,7) NOT NULL,
  `velocidade` decimal(6,2) DEFAULT NULL,
  `direcao` decimal(6,2) DEFAULT NULL,
  `atualizado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_localizacao_motorista` (`motorista_id`),
  KEY `idx_localizacao_coordenadas` (`latitude`,`longitude`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estrutura para tabela `motoristas`
--

DROP TABLE IF EXISTS `motoristas`;
CREATE TABLE IF NOT EXISTS `motoristas` (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `usuario_id` bigint UNSIGNED NOT NULL,
  `numero_carta_conducao` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `categoria_carta` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `validade_carta` date NOT NULL,
  `numero_bi` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `data_nascimento` date NOT NULL,
  `marca_veiculo` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `modelo_veiculo` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `matricula` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `cor_veiculo` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `ano_veiculo` year DEFAULT NULL,
  `capacidade_passageiros` int DEFAULT '4',
  `documento_bi` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `documento_carta` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `documento_veiculo` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `foto_motorista` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `estado_aprovacao` enum('pendente','aprovado','rejeitado','suspenso') COLLATE utf8mb4_unicode_ci DEFAULT 'pendente',
  `disponibilidade` enum('disponivel','ocupado','offline') COLLATE utf8mb4_unicode_ci DEFAULT 'offline',
  `avaliacao_media` decimal(3,2) DEFAULT '0.00',
  `total_viagens` int UNSIGNED DEFAULT '0',
  `latitude` decimal(10,8) DEFAULT NULL,
  `longitude` decimal(11,8) DEFAULT NULL,
  `localizacao_atualizada_em` timestamp NULL DEFAULT NULL,
  `data_cadastro` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `data_atualizacao` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_motorista_usuario` (`usuario_id`),
  UNIQUE KEY `uk_motorista_carta` (`numero_carta_conducao`),
  UNIQUE KEY `uk_motorista_matricula` (`matricula`),
  UNIQUE KEY `uk_motorista_bi` (`numero_bi`),
  KEY `idx_motorista_estado` (`estado_aprovacao`),
  KEY `idx_motorista_disponibilidade` (`disponibilidade`),
  KEY `idx_motorista_localizacao` (`latitude`,`longitude`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Despejando dados para a tabela `motoristas`
--

INSERT INTO `motoristas` (`id`, `usuario_id`, `numero_carta_conducao`, `categoria_carta`, `validade_carta`, `numero_bi`, `data_nascimento`, `marca_veiculo`, `modelo_veiculo`, `matricula`, `cor_veiculo`, `ano_veiculo`, `capacidade_passageiros`, `documento_bi`, `documento_carta`, `documento_veiculo`, `foto_motorista`, `estado_aprovacao`, `disponibilidade`, `avaliacao_media`, `total_viagens`, `latitude`, `longitude`, `localizacao_atualizada_em`, `data_cadastro`, `data_atualizacao`) VALUES
(1, 2, 'TESTE-CARTA-1793980441888', 'B', '2030-12-31', 'TESTE-BI-1793980441888', '1990-01-01', 'Toyota', 'Corolla', 'TESTE-80441888', 'Branco', '2020', 4, NULL, NULL, NULL, NULL, 'aprovado', 'offline', 0.00, 0, NULL, NULL, NULL, '2026-11-06 15:54:03', '2026-12-08 09:16:49'),
(2, 4, 'LD-45-60-21', 'c', '2030-12-14', '010054123456', '1999-12-05', 'Suzuki S-presso', 'Toyota', 'LDA-91-41-AL', 'Cinzento Escuro', '2025', 4, NULL, NULL, NULL, NULL, 'aprovado', 'ocupado', 0.00, 1, -8.96782234, 13.25659633, '2026-12-08 19:04:26', '2026-11-07 11:24:01', '2026-12-08 19:04:26');

-- --------------------------------------------------------

--
-- Estrutura para tabela `notificacoes`
--

DROP TABLE IF EXISTS `notificacoes`;
CREATE TABLE IF NOT EXISTS `notificacoes` (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `usuario_id` bigint UNSIGNED NOT NULL,
  `titulo` varchar(180) COLLATE utf8mb4_unicode_ci NOT NULL,
  `mensagem` varchar(1000) COLLATE utf8mb4_unicode_ci NOT NULL,
  `tipo` enum('viagem','entrega','pedido','pagamento','sistema','promocao') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'sistema',
  `referencia_id` bigint UNSIGNED DEFAULT NULL,
  `lida` tinyint(1) NOT NULL DEFAULT '0',
  `criado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_notificacoes_usuario_lida` (`usuario_id`,`lida`,`criado_em`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estrutura para tabela `pagamentos`
--

DROP TABLE IF EXISTS `pagamentos`;
CREATE TABLE IF NOT EXISTS `pagamentos` (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `codigo_pagamento` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL,
  `usuario_id` bigint UNSIGNED NOT NULL,
  `pedido_id` bigint UNSIGNED DEFAULT NULL,
  `viagem_id` bigint UNSIGNED DEFAULT NULL,
  `tipo_servico` enum('viagem','entrega','supermercado','farmacia','restaurante','loja','outro') COLLATE utf8mb4_unicode_ci NOT NULL,
  `valor` decimal(12,2) NOT NULL,
  `taxa_servico` decimal(12,2) NOT NULL DEFAULT '0.00',
  `desconto` decimal(12,2) NOT NULL DEFAULT '0.00',
  `valor_total` decimal(12,2) NOT NULL,
  `moeda` varchar(5) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'AOA',
  `metodo_pagamento` enum('dinheiro','multicaixa_express','transferencia','carteira','cartao') COLLATE utf8mb4_unicode_ci NOT NULL,
  `estado` enum('pendente','processando','pago','falhado','cancelado','reembolsado','parcialmente_reembolsado') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pendente',
  `referencia_transacao` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `provedor_pagamento` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `descricao` text COLLATE utf8mb4_unicode_ci,
  `comprovativo_url` text COLLATE utf8mb4_unicode_ci,
  `motivo_falha` text COLLATE utf8mb4_unicode_ci,
  `motivo_reembolso` text COLLATE utf8mb4_unicode_ci,
  `data_pagamento` datetime DEFAULT NULL,
  `data_reembolso` datetime DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `codigo_pagamento` (`codigo_pagamento`),
  KEY `idx_pagamentos_usuario` (`usuario_id`),
  KEY `idx_pagamentos_pedido` (`pedido_id`),
  KEY `idx_pagamentos_viagem` (`viagem_id`),
  KEY `idx_pagamentos_estado` (`estado`),
  KEY `idx_pagamentos_metodo` (`metodo_pagamento`),
  KEY `idx_pagamentos_data` (`created_at`),
  KEY `idx_pagamentos_referencia` (`referencia_transacao`)
) ;

--
-- Despejando dados para a tabela `pagamentos`
--

INSERT INTO `pagamentos` (`id`, `codigo_pagamento`, `usuario_id`, `pedido_id`, `viagem_id`, `tipo_servico`, `valor`, `taxa_servico`, `desconto`, `valor_total`, `moeda`, `metodo_pagamento`, `estado`, `referencia_transacao`, `provedor_pagamento`, `descricao`, `comprovativo_url`, `motivo_falha`, `motivo_reembolso`, `data_pagamento`, `data_reembolso`, `created_at`, `updated_at`) VALUES
(3, 'PAG-20261107-B106E32A837A63E2', 3, NULL, NULL, 'outro', 500.00, 0.00, 0.00, 500.00, 'AOA', 'multicaixa_express', 'pago', 'PAG-20261107-B106E32A837A63E2', 'bwego_wallet', 'Recarga de carteira', NULL, NULL, NULL, '2026-12-08 13:13:05', NULL, '2026-11-07 10:37:23', '2026-12-08 12:13:05'),
(4, 'TRF-20261208-BFE955962E0A884F', 3, NULL, NULL, 'outro', 200.00, 0.00, 0.00, 200.00, 'AOA', 'carteira', 'pago', 'TRF-20261208-BFE955962E0A884F', NULL, 'Transferência para Jordão Dos Santos', NULL, NULL, NULL, '2026-12-08 17:38:26', NULL, '2026-12-08 16:38:26', '2026-12-08 16:38:26'),
(5, 'TRF-20261208-88515EC029EC13B2', 4, NULL, NULL, 'outro', 200.00, 0.00, 0.00, 200.00, 'AOA', 'carteira', 'pago', 'TRF-20261208-88515EC029EC13B2', NULL, 'Transferência para Augusto Firmino', NULL, NULL, NULL, '2026-12-08 17:41:06', NULL, '2026-12-08 16:41:06', '2026-12-08 16:41:06'),
(6, 'PAG-20261208-4085E124FC50DDE0', 4, NULL, NULL, 'outro', 20000.00, 0.00, 0.00, 20000.00, 'AOA', 'multicaixa_express', 'pago', 'PAG-20261208-4085E124FC50DDE0', 'bwego_wallet', 'Recarga de carteira', NULL, NULL, NULL, '2026-12-08 17:42:44', NULL, '2026-12-08 16:41:38', '2026-12-08 16:42:44');

-- --------------------------------------------------------

--
-- Estrutura para tabela `parceiros`
--

DROP TABLE IF EXISTS `parceiros`;
CREATE TABLE IF NOT EXISTS `parceiros` (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `usuario_id` bigint UNSIGNED DEFAULT NULL,
  `nome_comercial` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `nome_empresa` varchar(200) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `nif` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `tipo_empresa` enum('supermercado','farmacia','restaurante','loja','mercearia','distribuidor','outros') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'outros',
  `descricao` text COLLATE utf8mb4_unicode_ci,
  `email` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `telefone` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `telefone_secundario` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `website` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `provincia` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `municipio` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `bairro` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `endereco` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `latitude` decimal(10,8) DEFAULT NULL,
  `longitude` decimal(11,8) DEFAULT NULL,
  `logotipo` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `imagem_capa` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `documento_nif` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `documento_alvara` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `documento_identificacao` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `horario_abertura` time DEFAULT NULL,
  `horario_fechamento` time DEFAULT NULL,
  `funcionamento_24h` tinyint(1) DEFAULT '0',
  `aceita_entregas` tinyint(1) DEFAULT '1',
  `aceita_recolha_local` tinyint(1) DEFAULT '1',
  `taxa_comissao` decimal(5,2) DEFAULT '0.00',
  `estado_aprovacao` enum('pendente','aprovado','rejeitado','suspenso') COLLATE utf8mb4_unicode_ci DEFAULT 'pendente',
  `estado_funcionamento` enum('aberto','fechado','temporariamente_fechado') COLLATE utf8mb4_unicode_ci DEFAULT 'fechado',
  `avaliacao_media` decimal(3,2) DEFAULT '0.00',
  `total_avaliacoes` int UNSIGNED DEFAULT '0',
  `motivo_rejeicao` text COLLATE utf8mb4_unicode_ci,
  `data_aprovacao` datetime DEFAULT NULL,
  `data_cadastro` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `data_atualizacao` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_parceiro_nif` (`nif`),
  KEY `idx_parceiro_usuario` (`usuario_id`),
  KEY `idx_parceiro_tipo` (`tipo_empresa`),
  KEY `idx_parceiro_estado` (`estado_aprovacao`),
  KEY `idx_parceiro_funcionamento` (`estado_funcionamento`),
  KEY `idx_parceiro_localizacao` (`latitude`,`longitude`),
  KEY `idx_parceiro_municipio` (`municipio`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Despejando dados para a tabela `parceiros`
--

INSERT INTO `parceiros` (`id`, `usuario_id`, `nome_comercial`, `nome_empresa`, `nif`, `tipo_empresa`, `descricao`, `email`, `telefone`, `telefone_secundario`, `website`, `provincia`, `municipio`, `bairro`, `endereco`, `latitude`, `longitude`, `logotipo`, `imagem_capa`, `documento_nif`, `documento_alvara`, `documento_identificacao`, `horario_abertura`, `horario_fechamento`, `funcionamento_24h`, `aceita_entregas`, `aceita_recolha_local`, `taxa_comissao`, `estado_aprovacao`, `estado_funcionamento`, `avaliacao_media`, `total_avaliacoes`, `motivo_rejeicao`, `data_aprovacao`, `data_cadastro`, `data_atualizacao`) VALUES
(1, NULL, 'ARREIOU', 'Superhello, Lda', '5417054259', 'supermercado', 'A Arreiou é a primeira rede de supermercados com o modelo hard discount em Angola. Fundada em 2019, a empresa foca-se em disponibilizar produtos alimentares e da cesta básica com uma política de preços baixos diários', 'geral@arreiou.com', '+244 923 309 054', NULL, NULL, 'Luanda', 'Kilamba Kiaxi', NULL, 'Rua Dom Moisés Alves de Pinho (ou Rua Dom Eduardo André Muaca, Lote C4 — Edifício Nuvi), Bairro Palanca, Município do Kilamba Kiaxi, Luanda, Angola.', NULL, NULL, 'https://res.cloudinary.com/mjithijq/image/upload/v1794060433/bwego/perfis/1794060430726-564828346.jpg', NULL, NULL, NULL, NULL, NULL, NULL, 0, 1, 1, 0.00, 'aprovado', 'fechado', 0.00, 0, NULL, NULL, '2026-11-07 13:48:43', '2026-11-07 14:07:12'),
(2, NULL, 'MECOFARMA', 'MECOFARMA ANGOLA', '5401127251', 'farmacia', 'A Mecofarma é a maior e mais antiga rede de farmácias e pet-shops em Angola, com quase três décadas de experiência no mercado farmacêutico nacional. Fundada em 1997, a empresa destaca-se como uma das marcas mais sólidas, fiáveis e reconhecidas no setor da saúde, bem-estar e nutrição no país.', 'apoio_cliente@mecofarma.ao', '+244 946 286 049', NULL, NULL, 'Luanda', ' Luanda (Distrito Urbano da Maianga)', NULL, 'Presidente Marien N\'Gouabi, nº 47, Distrito Urbano da Maianga, Luanda', NULL, NULL, 'https://res.cloudinary.com/mjithijq/image/upload/v1794060799/bwego/perfis/1794060796739-853044613.jpg', NULL, NULL, NULL, NULL, NULL, NULL, 0, 1, 1, 0.00, 'aprovado', 'fechado', 0.00, 0, NULL, NULL, '2026-11-07 14:13:18', '2026-11-07 14:13:24');

-- --------------------------------------------------------

--
-- Estrutura para tabela `pedidos`
--

DROP TABLE IF EXISTS `pedidos`;
CREATE TABLE IF NOT EXISTS `pedidos` (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `codigo_pedido` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `usuario_id` bigint UNSIGNED NOT NULL,
  `parceiro_id` bigint UNSIGNED DEFAULT NULL,
  `motorista_id` bigint UNSIGNED DEFAULT NULL,
  `tipo` enum('supermercado','farmacia','restaurante','loja','outro') COLLATE utf8mb4_unicode_ci NOT NULL,
  `estado` enum('pendente','confirmado','preparando','pronto','aguardando_motorista','em_entrega','entregue','cancelado','reembolsado') COLLATE utf8mb4_unicode_ci DEFAULT 'pendente',
  `endereco_recolha` text COLLATE utf8mb4_unicode_ci,
  `latitude_recolha` decimal(10,8) DEFAULT NULL,
  `longitude_recolha` decimal(11,8) DEFAULT NULL,
  `endereco_entrega` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `latitude_entrega` decimal(10,8) DEFAULT NULL,
  `longitude_entrega` decimal(11,8) DEFAULT NULL,
  `subtotal` decimal(12,2) NOT NULL DEFAULT '0.00',
  `taxa_entrega` decimal(12,2) NOT NULL DEFAULT '0.00',
  `desconto` decimal(12,2) NOT NULL DEFAULT '0.00',
  `valor_total` decimal(12,2) NOT NULL DEFAULT '0.00',
  `metodo_pagamento` enum('dinheiro','multicaixa_express','transferencia','carteira') COLLATE utf8mb4_unicode_ci NOT NULL,
  `estado_pagamento` enum('pendente','pago','falhado','reembolsado') COLLATE utf8mb4_unicode_ci DEFAULT 'pendente',
  `observacoes` text COLLATE utf8mb4_unicode_ci,
  `motivo_cancelamento` text COLLATE utf8mb4_unicode_ci,
  `data_confirmacao` datetime DEFAULT NULL,
  `data_preparacao` datetime DEFAULT NULL,
  `data_recolha` datetime DEFAULT NULL,
  `data_entrega` datetime DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `codigo_pedido` (`codigo_pedido`),
  KEY `idx_pedidos_usuario` (`usuario_id`),
  KEY `idx_pedidos_parceiro` (`parceiro_id`),
  KEY `idx_pedidos_motorista` (`motorista_id`),
  KEY `idx_pedidos_estado` (`estado`),
  KEY `idx_pedidos_tipo` (`tipo`),
  KEY `idx_pedidos_data` (`created_at`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estrutura para tabela `produtos`
--

DROP TABLE IF EXISTS `produtos`;
CREATE TABLE IF NOT EXISTS `produtos` (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `parceiro_id` bigint UNSIGNED NOT NULL,
  `codigo_produto` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `nome` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `slug` varchar(220) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `descricao` text COLLATE utf8mb4_unicode_ci,
  `categoria` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `subcategoria` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `preco` decimal(12,2) NOT NULL DEFAULT '0.00',
  `preco_promocional` decimal(12,2) DEFAULT NULL,
  `moeda` varchar(10) COLLATE utf8mb4_unicode_ci DEFAULT 'AOA',
  `quantidade_stock` int UNSIGNED DEFAULT '0',
  `stock_minimo` int UNSIGNED DEFAULT '0',
  `controlar_stock` tinyint(1) DEFAULT '1',
  `marca` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `unidade_medida` enum('unidade','kg','g','litro','ml','pacote','caixa','outro') COLLATE utf8mb4_unicode_ci DEFAULT 'unidade',
  `peso` decimal(10,3) DEFAULT NULL,
  `imagem_principal` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `estado` enum('ativo','inativo','esgotado','suspenso') COLLATE utf8mb4_unicode_ci DEFAULT 'ativo',
  `destaque` tinyint(1) DEFAULT '0',
  `observacoes` text COLLATE utf8mb4_unicode_ci,
  `total_vendas` int UNSIGNED DEFAULT '0',
  `total_visualizacoes` int UNSIGNED DEFAULT '0',
  `data_cadastro` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `data_atualizacao` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_produto_codigo_parceiro` (`parceiro_id`,`codigo_produto`),
  KEY `idx_produto_parceiro` (`parceiro_id`),
  KEY `idx_produto_nome` (`nome`),
  KEY `idx_produto_categoria` (`categoria`),
  KEY `idx_produto_estado` (`estado`),
  KEY `idx_produto_preco` (`preco`),
  KEY `idx_produto_destaque` (`destaque`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Despejando dados para a tabela `produtos`
--

INSERT INTO `produtos` (`id`, `parceiro_id`, `codigo_produto`, `nome`, `slug`, `descricao`, `categoria`, `subcategoria`, `preco`, `preco_promocional`, `moeda`, `quantidade_stock`, `stock_minimo`, `controlar_stock`, `marca`, `unidade_medida`, `peso`, `imagem_principal`, `estado`, `destaque`, `observacoes`, `total_vendas`, `total_visualizacoes`, `data_cadastro`, `data_atualizacao`) VALUES
(1, 1, '1234567890', 'ARROZ TIO LUCAS', NULL, 'O Arroz Tio Lucas não pertence à Arreiou, mas sim ao Carrinho Group, sendo uma das marcas de produção nacional mais conhecidas e consumidas em Angola.', 'ARROZ', NULL, 1000.00, 900.00, 'AOA', 0, 0, 1, NULL, '', NULL, 'https://res.cloudinary.com/mjithijq/image/upload/v1794064048/bwego/perfis/1794064045258-985098363.jpg', 'ativo', 0, NULL, 0, 0, '2026-11-07 15:07:27', '2026-11-07 15:07:27'),
(2, 1, NULL, 'Massa Sparguete', NULL, 'Massa Sparguete\r\n1x20 pc', 'Massas', NULL, 5400.00, 5100.00, 'AOA', 0, 0, 1, NULL, '', NULL, 'https://res.cloudinary.com/mjithijq/image/upload/v1796736315/bwego/perfis/1796736313364-143211980.jpg', 'ativo', 0, NULL, 0, 0, '2026-12-08 13:25:15', '2026-12-08 13:25:15');

-- --------------------------------------------------------

--
-- Estrutura para tabela `reembolsos`
--

DROP TABLE IF EXISTS `reembolsos`;
CREATE TABLE IF NOT EXISTS `reembolsos` (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `pagamento_id` bigint UNSIGNED NOT NULL,
  `valor` decimal(12,2) NOT NULL,
  `motivo` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `estado` enum('pendente','processado','falhado') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pendente',
  `referencia_provedor` varchar(190) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `processado_em` datetime DEFAULT NULL,
  `criado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_reembolsos_pagamento_estado` (`pagamento_id`,`estado`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estrutura para tabela `sessoes`
--

DROP TABLE IF EXISTS `sessoes`;
CREATE TABLE IF NOT EXISTS `sessoes` (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `usuario_id` bigint UNSIGNED NOT NULL,
  `token_hash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `dispositivo` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `plataforma` enum('android','ios','web','outro') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'outro',
  `expira_em` datetime NOT NULL,
  `revogada` tinyint(1) NOT NULL DEFAULT '0',
  `criado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_sessoes_usuario_revogada` (`usuario_id`,`revogada`),
  KEY `idx_sessoes_expira` (`expira_em`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estrutura para tabela `transacoes_carteira`
--

DROP TABLE IF EXISTS `transacoes_carteira`;
CREATE TABLE IF NOT EXISTS `transacoes_carteira` (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `carteira_id` bigint UNSIGNED NOT NULL,
  `pagamento_id` bigint UNSIGNED DEFAULT NULL,
  `tipo` enum('credito','debito','reembolso','ajuste') COLLATE utf8mb4_unicode_ci NOT NULL,
  `valor` decimal(14,2) NOT NULL,
  `saldo_anterior` decimal(14,2) NOT NULL,
  `saldo_posterior` decimal(14,2) NOT NULL,
  `descricao` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `referencia` varchar(190) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `criado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_transacoes_pagamento` (`pagamento_id`),
  KEY `idx_transacoes_carteira_data` (`carteira_id`,`criado_em`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Despejando dados para a tabela `transacoes_carteira`
--

INSERT INTO `transacoes_carteira` (`id`, `carteira_id`, `pagamento_id`, `tipo`, `valor`, `saldo_anterior`, `saldo_posterior`, `descricao`, `referencia`, `criado_em`) VALUES
(3, 8, 3, 'credito', 500.00, 0.00, 500.00, 'Recarga Bwé Go Wallet autorizada', 'PAG-20261107-B106E32A837A63E2', '2026-12-08 12:13:05'),
(4, 8, 4, 'debito', 200.00, 500.00, 300.00, 'Transferência enviada para Jordão Dos Santos', 'TRF-20261208-BFE955962E0A884F', '2026-12-08 16:38:26'),
(5, 68, 4, 'credito', 200.00, 0.00, 200.00, 'Transferência recebida', 'TRF-20261208-BFE955962E0A884F', '2026-12-08 16:38:26'),
(6, 68, 5, 'debito', 200.00, 200.00, 0.00, 'Transferência enviada para Augusto Firmino', 'TRF-20261208-88515EC029EC13B2', '2026-12-08 16:41:06'),
(7, 8, 5, 'credito', 200.00, 300.00, 500.00, 'Transferência recebida', 'TRF-20261208-88515EC029EC13B2', '2026-12-08 16:41:06'),
(8, 68, 6, 'credito', 20000.00, 0.00, 20000.00, 'Recarga Bwé Go Wallet autorizada', 'PAG-20261208-4085E124FC50DDE0', '2026-12-08 16:42:44');

-- --------------------------------------------------------

--
-- Estrutura para tabela `users`
--

DROP TABLE IF EXISTS `users`;
CREATE TABLE IF NOT EXISTS `users` (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `nome` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(190) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `telefone` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `senha` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `tipo` enum('cliente','motorista','admin','parceiro') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'cliente',
  `foto_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `foto_public_id` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `ativo` tinyint(1) NOT NULL DEFAULT '1',
  `email_verificado` tinyint(1) NOT NULL DEFAULT '0',
  `telefone_verificado` tinyint(1) NOT NULL DEFAULT '0',
  `ultimo_login` datetime DEFAULT NULL,
  `criado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `atualizado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_telefone` (`telefone`),
  UNIQUE KEY `uq_users_email` (`email`),
  KEY `idx_users_tipo_ativo` (`tipo`,`ativo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estrutura para tabela `usuarios`
--

DROP TABLE IF EXISTS `usuarios`;
CREATE TABLE IF NOT EXISTS `usuarios` (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `nome` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(190) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `telefone` varchar(25) COLLATE utf8mb4_unicode_ci NOT NULL,
  `senha_hash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `tipo` enum('cliente','motorista','admin','parceiro') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'cliente',
  `foto_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `foto_public_id` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `email_verificado` tinyint(1) NOT NULL DEFAULT '0',
  `telefone_verificado` tinyint(1) NOT NULL DEFAULT '0',
  `ativo` tinyint(1) NOT NULL DEFAULT '1',
  `ultimo_login` datetime DEFAULT NULL,
  `criado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `atualizado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_usuarios_telefone` (`telefone`),
  UNIQUE KEY `uq_usuarios_email` (`email`),
  KEY `idx_usuarios_tipo` (`tipo`),
  KEY `idx_usuarios_ativo` (`ativo`),
  KEY `idx_usuarios_criado_em` (`criado_em`)
) ;

--
-- Despejando dados para a tabela `usuarios`
--

INSERT INTO `usuarios` (`id`, `nome`, `email`, `telefone`, `senha_hash`, `tipo`, `foto_url`, `foto_public_id`, `email_verificado`, `telefone_verificado`, `ativo`, `ultimo_login`, `criado_em`, `atualizado_em`) VALUES
(1, 'Mário Manuel', 'mariomanuel@gmail.com', '921212324', '$2b$12$wG6d.BR2TK.t4uedqcv0pOX1YArsZztU9zt3Bb5jJBeO/DHVs..MC', 'cliente', 'https://res.cloudinary.com/mjithijq/image/upload/v1794076559/bwego/perfis/1794076555299-934723986.jpg', 'bwego/perfis/1794076555299-934723986', 0, 0, 1, '2026-11-06 17:37:08', '2026-11-06 15:53:51', '2026-11-07 18:35:57'),
(2, 'Motorista Teste Integracao', 'motoristateste@gmail.com', '9983980441888', '$2b$12$YPfklAHBbzS3OeK4PbofDOPemcQCDpJakPh.myRedX/dPsJq3Tuni', 'motorista', NULL, NULL, 0, 0, 1, '2026-11-06 17:20:09', '2026-11-06 15:54:03', '2026-11-07 18:24:10'),
(3, 'Augusto Firmino', 'gugufirmino1@gmail.com', '942081324', '$2b$12$HnKHnhvb6vnSUUuk1wbyzOfzt1HU8X5ABqSSj.dFX60x/o4E6ue2m', 'cliente', 'https://res.cloudinary.com/mjithijq/image/upload/v1796744746/bwego/perfis/1796744741990-897084865.jpg', 'bwego/perfis/1796744741990-897084865', 0, 0, 1, '2026-12-08 17:37:44', '2026-11-06 16:06:56', '2026-12-08 16:37:44'),
(4, 'Jordão Dos Santos', 'jordao@gmail.com', '923456789', '$2b$12$ZRVkxCv3N6HQ5l65gL39.O8bjmAcY1gpHWbBH5tmtq1fmcAj9UsZi', 'motorista', 'https://res.cloudinary.com/mjithijq/image/upload/v1794050641/bwego/perfis/1794050638110-871245788.jpg', 'bwego/perfis/1794050638110-871245788', 0, 0, 1, '2026-12-08 16:02:13', '2026-11-07 11:24:01', '2026-12-08 15:02:13'),
(5, 'BWÉ GO CORPORATIVE', 'bwegocorporative@gmail.com', '924222742', '$2b$12$FgMC4bKrEl54ObcIyKcwIuQXoPw3RRQuvnMOlYdOuAz7c0tR5Zx6O', 'admin', NULL, NULL, 0, 0, 1, '2026-12-07 13:08:18', '2026-11-07 12:39:39', '2026-12-07 12:08:18');

-- --------------------------------------------------------

--
-- Estrutura para tabela `veiculos`
--

DROP TABLE IF EXISTS `veiculos`;
CREATE TABLE IF NOT EXISTS `veiculos` (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `motorista_id` bigint UNSIGNED NOT NULL,
  `marca` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `modelo` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `cor` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `matricula` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `ano` smallint UNSIGNED DEFAULT NULL,
  `categoria` enum('economico','conforto','premium','moto','van') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'economico',
  `capacidade` tinyint UNSIGNED NOT NULL DEFAULT '4',
  `foto_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `foto_public_id` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `ativo` tinyint(1) NOT NULL DEFAULT '1',
  `criado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `atualizado_em` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_veiculos_matricula` (`matricula`),
  KEY `idx_veiculos_motorista_ativo` (`motorista_id`,`ativo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estrutura para tabela `viagens`
--

DROP TABLE IF EXISTS `viagens`;
CREATE TABLE IF NOT EXISTS `viagens` (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `usuario_id` bigint UNSIGNED NOT NULL,
  `motorista_id` bigint UNSIGNED DEFAULT NULL,
  `origem_nome` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `origem_endereco` text COLLATE utf8mb4_unicode_ci,
  `origem_latitude` decimal(10,8) NOT NULL,
  `origem_longitude` decimal(11,8) NOT NULL,
  `destino_nome` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `destino_endereco` text COLLATE utf8mb4_unicode_ci,
  `destino_latitude` decimal(10,8) NOT NULL,
  `destino_longitude` decimal(11,8) NOT NULL,
  `distancia_km` decimal(10,2) DEFAULT '0.00',
  `duracao_estimada_minutos` int DEFAULT NULL,
  `duracao_real_minutos` int DEFAULT NULL,
  `tipo_viagem` enum('imediata','agendada') COLLATE utf8mb4_unicode_ci DEFAULT 'imediata',
  `categoria` enum('economico','conforto','premium','moto') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'economico',
  `data_agendada` datetime DEFAULT NULL,
  `numero_passageiros` int DEFAULT '1',
  `preco_estimado` decimal(12,2) NOT NULL DEFAULT '0.00',
  `preco_final` decimal(12,2) DEFAULT NULL,
  `taxa_plataforma` decimal(12,2) DEFAULT '0.00',
  `moeda` varchar(10) COLLATE utf8mb4_unicode_ci DEFAULT 'AOA',
  `estado` enum('pendente','procurando_motorista','aceite','motorista_a_caminho','motorista_chegou','em_andamento','concluida','cancelada','rejeitada') COLLATE utf8mb4_unicode_ci DEFAULT 'pendente',
  `motivo_cancelamento` text COLLATE utf8mb4_unicode_ci,
  `cancelado_por` enum('passageiro','motorista','administrador') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `estado_pagamento` enum('pendente','pago','falhado','reembolsado') COLLATE utf8mb4_unicode_ci DEFAULT 'pendente',
  `metodo_pagamento` enum('dinheiro','carteira','multicaixa','transferencia') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `avaliacao_passageiro` decimal(2,1) DEFAULT NULL,
  `comentario_passageiro` text COLLATE utf8mb4_unicode_ci,
  `avaliacao_motorista` decimal(2,1) DEFAULT NULL,
  `comentario_motorista` text COLLATE utf8mb4_unicode_ci,
  `data_solicitacao` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `data_aceite` datetime DEFAULT NULL,
  `data_inicio` datetime DEFAULT NULL,
  `data_conclusao` datetime DEFAULT NULL,
  `data_cancelamento` datetime DEFAULT NULL,
  `data_atualizacao` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_viagem_usuario` (`usuario_id`),
  KEY `idx_viagem_motorista` (`motorista_id`),
  KEY `idx_viagem_estado` (`estado`),
  KEY `idx_viagem_pagamento` (`estado_pagamento`),
  KEY `idx_viagem_data` (`data_solicitacao`),
  KEY `idx_viagem_agendada` (`data_agendada`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Despejando dados para a tabela `viagens`
--

INSERT INTO `viagens` (`id`, `usuario_id`, `motorista_id`, `origem_nome`, `origem_endereco`, `origem_latitude`, `origem_longitude`, `destino_nome`, `destino_endereco`, `destino_latitude`, `destino_longitude`, `distancia_km`, `duracao_estimada_minutos`, `duracao_real_minutos`, `tipo_viagem`, `categoria`, `data_agendada`, `numero_passageiros`, `preco_estimado`, `preco_final`, `taxa_plataforma`, `moeda`, `estado`, `motivo_cancelamento`, `cancelado_por`, `estado_pagamento`, `metodo_pagamento`, `avaliacao_passageiro`, `comentario_passageiro`, `avaliacao_motorista`, `comentario_motorista`, `data_solicitacao`, `data_aceite`, `data_inicio`, `data_conclusao`, `data_cancelamento`, `data_atualizacao`) VALUES
(2, 3, NULL, 'Município do Cazenga', 'Grafanil Bar, Município do Cazenga, Luanda, Angola', -8.85383040, 13.30260650, 'Luanda, Município do Kilamba Kiaxi, Angola', 'Luanda, Município do Kilamba Kiaxi, Angola', -8.85747759, 13.28838732, 2.10, 6, NULL, 'imediata', 'economico', NULL, 1, 1500.00, NULL, 0.00, 'AOA', 'cancelada', 'Sem motivo informado.', 'passageiro', 'pendente', 'dinheiro', NULL, NULL, NULL, NULL, '2026-11-07 11:16:26', NULL, NULL, NULL, '2026-11-07 12:16:52', '2026-11-07 11:16:52'),
(3, 3, NULL, 'Município do Cazenga', 'Grafanil Bar, Município do Cazenga, Luanda, Angola', -8.85383040, 13.30260650, 'Grafanil Bar, Município do Cazenga, Luanda, Angola', 'Grafanil Bar, Município do Cazenga, Luanda, Angola', -8.85986014, 13.31250373, 1.66, 4, NULL, 'imediata', 'moto', NULL, 1, 1000.00, NULL, 0.00, 'AOA', 'cancelada', 'Sem motivo informado.', 'passageiro', 'pendente', 'dinheiro', NULL, NULL, NULL, NULL, '2026-11-07 11:18:08', NULL, NULL, NULL, '2026-11-07 12:18:36', '2026-11-07 11:18:36'),
(4, 3, 2, 'Instituto Superior Politécnico Kalandula de Angola (ISPEKA), Luanda, Angola', 'Instituto Superior Politécnico Kalandula de Angola (ISPEKA), Luanda, Angola', -8.96782234, 13.25659633, 'Chimbicato, Luanda, Angola', 'Chimbicato, Luanda, Angola', -8.93402821, 13.26043988, 4.92, 12, 0, 'imediata', 'economico', NULL, 1, 2900.00, 2900.00, 0.00, 'AOA', 'concluida', NULL, NULL, 'pendente', 'carteira', 2.0, 'Bom motorista de aplicativo, condize muito bem!', NULL, NULL, '2026-12-08 13:05:23', '2026-12-08 14:47:03', '2026-12-08 15:16:15', '2026-12-08 15:16:20', NULL, '2026-12-08 14:17:41'),
(5, 3, 2, 'Instituto Superior Politécnico Kalandula de Angola (ISPEKA), Luanda, Angola', 'Instituto Superior Politécnico Kalandula de Angola (ISPEKA), Luanda, Angola', -8.96782234, 13.25659633, 'Camama, Luanda, Angola', 'Camama, Luanda, Angola', -8.94386382, 13.26171330, 3.54, 9, NULL, 'imediata', 'conforto', NULL, 1, 3300.00, NULL, 0.00, 'AOA', 'aceite', NULL, NULL, 'pendente', 'carteira', NULL, NULL, NULL, NULL, '2026-12-08 15:00:58', '2026-12-08 16:07:15', NULL, NULL, NULL, '2026-12-08 15:07:15');

--
-- Restrições para tabelas despejadas
--

--
-- Restrições para tabelas `auth_session_versions`
--
ALTER TABLE `auth_session_versions`
  ADD CONSTRAINT `fk_auth_session_versions_user` FOREIGN KEY (`user_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Restrições para tabelas `avaliacoes`
--
ALTER TABLE `avaliacoes`
  ADD CONSTRAINT `fk_avaliacoes_avaliado` FOREIGN KEY (`usuario_avaliado_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_avaliacoes_avaliador` FOREIGN KEY (`usuario_avaliador_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_avaliacoes_entrega` FOREIGN KEY (`entrega_id`) REFERENCES `entregas` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_avaliacoes_pedido` FOREIGN KEY (`pedido_id`) REFERENCES `pedidos` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_avaliacoes_viagem` FOREIGN KEY (`viagem_id`) REFERENCES `viagens` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Restrições para tabelas `carteiras`
--
ALTER TABLE `carteiras`
  ADD CONSTRAINT `fk_carteiras_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

--
-- Restrições para tabelas `categorias_produtos`
--
ALTER TABLE `categorias_produtos`
  ADD CONSTRAINT `fk_categorias_parceiro` FOREIGN KEY (`parceiro_id`) REFERENCES `parceiros` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Restrições para tabelas `comprovativos_entrega`
--
ALTER TABLE `comprovativos_entrega`
  ADD CONSTRAINT `fk_comprovativos_entrega` FOREIGN KEY (`entrega_id`) REFERENCES `entregas` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Restrições para tabelas `cupons_utilizados`
--
ALTER TABLE `cupons_utilizados`
  ADD CONSTRAINT `fk_cupons_utilizados_cupom` FOREIGN KEY (`cupom_id`) REFERENCES `cupons` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_cupons_utilizados_pedido` FOREIGN KEY (`pedido_id`) REFERENCES `pedidos` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_cupons_utilizados_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_cupons_utilizados_viagem` FOREIGN KEY (`viagem_id`) REFERENCES `viagens` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Restrições para tabelas `delivery_solicitacoes`
--
ALTER TABLE `delivery_solicitacoes`
  ADD CONSTRAINT `fk_delivery_solicitacoes_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

--
-- Restrições para tabelas `documentos_motoristas`
--
ALTER TABLE `documentos_motoristas`
  ADD CONSTRAINT `fk_documentos_motoristas_motorista` FOREIGN KEY (`motorista_id`) REFERENCES `motoristas` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Restrições para tabelas `enderecos`
--
ALTER TABLE `enderecos`
  ADD CONSTRAINT `fk_enderecos_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Restrições para tabelas `enderecos_usuarios`
--
ALTER TABLE `enderecos_usuarios`
  ADD CONSTRAINT `fk_enderecos_usuarios_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Restrições para tabelas `entregas`
--
ALTER TABLE `entregas`
  ADD CONSTRAINT `fk_entrega_motorista` FOREIGN KEY (`motorista_id`) REFERENCES `motoristas` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_entrega_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

--
-- Restrições para tabelas `estoque`
--
ALTER TABLE `estoque`
  ADD CONSTRAINT `fk_estoque_produto` FOREIGN KEY (`produto_id`) REFERENCES `produtos` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Restrições para tabelas `historico_entregas`
--
ALTER TABLE `historico_entregas`
  ADD CONSTRAINT `fk_historico_entregas_entrega` FOREIGN KEY (`entrega_id`) REFERENCES `entregas` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_historico_entregas_usuario` FOREIGN KEY (`alterado_por`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Restrições para tabelas `historico_localizacoes`
--
ALTER TABLE `historico_localizacoes`
  ADD CONSTRAINT `fk_hist_local_motorista` FOREIGN KEY (`motorista_id`) REFERENCES `motoristas` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_hist_local_viagem` FOREIGN KEY (`viagem_id`) REFERENCES `viagens` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Restrições para tabelas `historico_pedidos`
--
ALTER TABLE `historico_pedidos`
  ADD CONSTRAINT `fk_historico_pedido` FOREIGN KEY (`pedido_id`) REFERENCES `pedidos` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_historico_pedido_usuario` FOREIGN KEY (`alterado_por`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Restrições para tabelas `historico_viagens`
--
ALTER TABLE `historico_viagens`
  ADD CONSTRAINT `fk_historico_viagens_usuario` FOREIGN KEY (`alterado_por`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_historico_viagens_viagem` FOREIGN KEY (`viagem_id`) REFERENCES `viagens` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Restrições para tabelas `imagens_produtos`
--
ALTER TABLE `imagens_produtos`
  ADD CONSTRAINT `fk_imagens_produto` FOREIGN KEY (`produto_id`) REFERENCES `produtos` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Restrições para tabelas `itens_pedidos`
--
ALTER TABLE `itens_pedidos`
  ADD CONSTRAINT `fk_itens_pedidos_pedido` FOREIGN KEY (`pedido_id`) REFERENCES `pedidos` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_itens_pedidos_produto` FOREIGN KEY (`produto_id`) REFERENCES `produtos` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

--
-- Restrições para tabelas `localizacoes_motoristas`
--
ALTER TABLE `localizacoes_motoristas`
  ADD CONSTRAINT `fk_localizacoes_motoristas_motorista` FOREIGN KEY (`motorista_id`) REFERENCES `motoristas` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Restrições para tabelas `motoristas`
--
ALTER TABLE `motoristas`
  ADD CONSTRAINT `fk_motorista_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Restrições para tabelas `notificacoes`
--
ALTER TABLE `notificacoes`
  ADD CONSTRAINT `fk_notificacoes_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Restrições para tabelas `pagamentos`
--
ALTER TABLE `pagamentos`
  ADD CONSTRAINT `fk_pagamentos_pedido` FOREIGN KEY (`pedido_id`) REFERENCES `pedidos` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_pagamentos_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_pagamentos_viagem` FOREIGN KEY (`viagem_id`) REFERENCES `viagens` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

--
-- Restrições para tabelas `parceiros`
--
ALTER TABLE `parceiros`
  ADD CONSTRAINT `fk_parceiro_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Restrições para tabelas `pedidos`
--
ALTER TABLE `pedidos`
  ADD CONSTRAINT `fk_pedidos_motorista` FOREIGN KEY (`motorista_id`) REFERENCES `motoristas` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_pedidos_parceiro` FOREIGN KEY (`parceiro_id`) REFERENCES `parceiros` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_pedidos_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

--
-- Restrições para tabelas `produtos`
--
ALTER TABLE `produtos`
  ADD CONSTRAINT `fk_produto_parceiro` FOREIGN KEY (`parceiro_id`) REFERENCES `parceiros` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

--
-- Restrições para tabelas `reembolsos`
--
ALTER TABLE `reembolsos`
  ADD CONSTRAINT `fk_reembolsos_pagamento` FOREIGN KEY (`pagamento_id`) REFERENCES `pagamentos` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

--
-- Restrições para tabelas `sessoes`
--
ALTER TABLE `sessoes`
  ADD CONSTRAINT `fk_sessoes_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Restrições para tabelas `transacoes_carteira`
--
ALTER TABLE `transacoes_carteira`
  ADD CONSTRAINT `fk_transacoes_carteira` FOREIGN KEY (`carteira_id`) REFERENCES `carteiras` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_transacoes_pagamento` FOREIGN KEY (`pagamento_id`) REFERENCES `pagamentos` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Restrições para tabelas `veiculos`
--
ALTER TABLE `veiculos`
  ADD CONSTRAINT `fk_veiculos_motorista` FOREIGN KEY (`motorista_id`) REFERENCES `motoristas` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Restrições para tabelas `viagens`
--
ALTER TABLE `viagens`
  ADD CONSTRAINT `fk_viagem_motorista` FOREIGN KEY (`motorista_id`) REFERENCES `motoristas` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_viagem_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
