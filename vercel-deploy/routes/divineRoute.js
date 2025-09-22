const express = require('express');
const router = express.Router();
const { getPlumDivineResult } = require('../controllers/divineController');

// 梅花易数算卦接口（POST请求）
router.post('/plum-divine', getPlumDivineResult);

module.exports = router;