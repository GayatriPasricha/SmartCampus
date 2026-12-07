const express = require('express');
const router = express.Router();
const {
  getStudentProfile,
  getMyNotifications,
  markNotificationRead,
} = require('../controllers/studentController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { ROLES } = require('../models/User');

router.use(protect, authorize(ROLES.STUDENT));

router.get('/me', getStudentProfile);
router.get('/notifications', getMyNotifications);
router.patch('/notifications/:id/read', markNotificationRead);

module.exports = router;
