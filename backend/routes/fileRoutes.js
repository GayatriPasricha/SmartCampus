const express = require('express');
const router = express.Router();
const {
  downloadSubmissionFile,
  downloadAssignmentAttachment,
  downloadStudyMaterialFile,
} = require('../controllers/fileController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/submissions/:submissionId', downloadSubmissionFile);
router.get('/assignments/:assignmentId', downloadAssignmentAttachment);
router.get('/materials/:materialId', downloadStudyMaterialFile);

module.exports = router;
