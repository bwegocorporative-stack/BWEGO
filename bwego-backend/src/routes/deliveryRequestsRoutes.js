const express = require('express');
const router = express.Router();
const authMiddleware = require('../middlewares/authMiddleware');
const upload = require('../middlewares/uploadDeliveryImage');
const controller = require('../controllers/deliveryRequestsController');

router.use(authMiddleware);
router.get('/pedidos', controller.listarSolicitacoesCliente);
router.post('/pedidos', upload.single('foto'), controller.criarSolicitacao);
router.patch('/pedidos/:id/responder', controller.responderSolicitacao);

module.exports = router;
