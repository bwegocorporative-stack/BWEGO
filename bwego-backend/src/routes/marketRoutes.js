const express = require('express');
const router = express.Router();
const marketController = require('../controllers/marketController');
const authMiddleware = require('../middlewares/authMiddleware');

router.use(authMiddleware);
router.post('/pedidos', marketController.criarPedido);
router.get('/pedidos', marketController.listarPedidos);

module.exports = router;
