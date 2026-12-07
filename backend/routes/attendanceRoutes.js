const express = require('express');
const router = express.Router();
const {
  getOverview,
  getSubjectWiseAttendance,
  getCalendarAttendance,
  getBunkPlanner,
  getSubjectAttendanceHistory,
} = require('../controllers/attendanceController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { ROLES } = require('../models/User');

router.use(protect, authorize(ROLES.STUDENT));

router.get('/overview', getOverview);
router.get('/subjects', getSubjectWiseAttendance);
router.get('/calendar', getCalendarAttendance);
router.get('/bunk-planner/:subjectId', getBunkPlanner);
router.get('/:subjectId', getSubjectAttendanceHistory);

module.exports = router;
