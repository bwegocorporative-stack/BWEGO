
const jwt = require('jsonwebtoken');
const mysql = require('../config/db');

// ============================================
// MIDDLEWARE DE AUTENTICAÇÃO BWÉ GO
// ============================================

const authMiddleware = async (req, res, next) => {
    try {
        const authorization = req.headers.authorization;

        // Verificar se existe token
        if (!authorization) {
            return res.status(401).json({
                sucesso: false,
                mensagem: 'Acesso negado. Token não fornecido.'
            });
        }

        // Verificar formato Bearer
        const partes = authorization.trim().split(/\s+/);
        if (partes.length !== 2 || partes[0] !== 'Bearer') {
            return res.status(401).json({
                sucesso: false,
                mensagem: 'Formato do token inválido. Utilize Bearer.'
            });
        }

        const token = partes[1];

        // Verificar JWT
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        if (decoded.tipo !== 'gestor') {
            const [versions] = await mysql.execute(
                'SELECT version FROM auth_session_versions WHERE user_id = ? LIMIT 1',
                [decoded.id]
            );
            const currentVersion = Number(versions[0]?.version || 0);

            if (Number(decoded.sessionVersion || 0) !== currentVersion) {
                return res.status(401).json({
                    sucesso: false,
                    mensagem: 'Token inválido ou expirado.'
                });
            }
        }

        if (decoded.tipo === 'gestor' && req.baseUrl !== '/api/admin') {
            return res.status(403).json({
                sucesso: false,
                mensagem: 'Gestores só podem aceder à área de gestão.'
            });
        }

        // Disponibilizar utilizador autenticado
        req.user = decoded;

        next();

    } catch (erro) {
        console.error('Erro de autenticação:', erro.message);

        return res.status(401).json({
            sucesso: false,
            mensagem: 'Token inválido ou expirado.'
        });
    }
};

module.exports = authMiddleware;
