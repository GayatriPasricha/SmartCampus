const express = require('express');
const router = express.Router();
const { getAnnouncements, getAnnouncementById } = require('../controllers/announcementController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { ROLES } = require('../models/User');

router.use(protect, authorize(ROLES.STUDENT, ROLES.TEACHER, ROLES.ADMIN));

router.get('/', getAnnouncements);
router.get('/:id', getAnnouncementById);

module.exports = router;
