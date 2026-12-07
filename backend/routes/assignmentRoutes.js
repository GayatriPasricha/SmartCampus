const express = require('express');
const router = express.Router();
const {
  getAssignments,
  getAssignmentById,
  submitAssignment,
} = require('../controllers/assignmentController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { uploadSubmission } = require('../middleware/uploadMiddleware');
const { ROLES } = require('../models/User');

router.use(protect, authorize(ROLES.STUDENT));

router.get('/', getAssignments);
router.get('/:id', getAssignmentById);
router.post('/:id/submit', uploadSubmission.single('file'), submitAssignment);

module.exports = router;
