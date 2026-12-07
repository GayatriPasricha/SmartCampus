const express = require('express');
const router = express.Router();
const {
  getMyComplaints,
  createComplaint,
  getComplaintById,
} = require('../controllers/complaintController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { ROLES } = require('../models/User');

router.use(protect, authorize(ROLES.STUDENT));

router.get('/my', getMyComplaints);
router.post('/', createComplaint);
router.get('/:id', getComplaintById);

module.exports = router;
