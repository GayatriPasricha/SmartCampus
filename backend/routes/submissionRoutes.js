const express = require('express');
const router = express.Router();
const { getMySubmissions } = require('../controllers/assignmentController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { ROLES } = require('../models/User');

router.use(protect, authorize(ROLES.STUDENT));
router.get('/my', getMySubmissions);

module.exports = router;
