const express = require('express');
const router = express.Router();
const { getMaterials, getMaterialById } = require('../controllers/materialController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { ROLES } = require('../models/User');

router.use(protect, authorize(ROLES.STUDENT));

router.get('/', getMaterials);
router.get('/:id', getMaterialById);

module.exports = router;
