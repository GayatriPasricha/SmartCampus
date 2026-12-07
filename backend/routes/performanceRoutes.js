const express = require('express');
const router = express.Router();
const {
  getPerformanceOverview,
  getSubjectPerformance,
  getGradeCards,
} = require('../controllers/performanceController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { ROLES } = require('../models/User');

router.use(protect, authorize(ROLES.STUDENT));

router.get('/overview', getPerformanceOverview);
router.get('/subjects', getSubjectPerformance);
router.get('/grade-cards', getGradeCards);

module.exports = router;
