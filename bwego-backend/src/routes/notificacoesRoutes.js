const express = require('express');
const notificacoesController = require('../controllers/notificacoesController');
const authMiddleware = require('../middlewares/authMiddleware');

const router = express.Router();

router.use(authMiddleware);
router.get('/', notificacoesController.listarNotificacoes);
router.get('/contagem', notificacoesController.obterContagem);
router.patch('/lidas', notificacoesController.marcarTodasComoLidas);

module.exports = router;
