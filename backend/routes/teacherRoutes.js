const express = require('express');
const router = express.Router();
const {
  getTeacherOverview,
  getTeacherClasses,
  getClassStudents,
  getClassAttendanceForDate,
  markClassAttendance,
  getTeacherAssignments,
  getAssignmentSubmissions,
  createTeacherAssignment,
  updateTeacherAssignment,
  deleteTeacherAssignment,
  getTeacherSubmissions,
  gradeSubmission,
  getTeacherMaterials,
  createTeacherMaterial,
  deleteTeacherMaterial,
  getTeacherMarks,
  upsertTeacherMarks,
  toggleAssessmentVisibility,
  updateTeacherMark,
  deleteTeacherMark,
  getTeacherProfile,
  getTeacherNotifications,
  markTeacherNotificationRead,
} = require('../controllers/teacherController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { uploadResource } = require('../middleware/uploadMiddleware');
const { ROLES } = require('../models/User');

router.use(protect, authorize(ROLES.TEACHER));

router.get('/overview', getTeacherOverview);
router.get('/classes', getTeacherClasses);
router.get('/classes/:offeringId/students', getClassStudents);
router.get('/attendance', getClassAttendanceForDate);
router.post('/attendance', markClassAttendance);
router.get('/assignments', getTeacherAssignments);
router.get('/assignments/:id/submissions', getAssignmentSubmissions);
router.post('/assignments', uploadResource.single('attachment'), createTeacherAssignment);
router.put('/assignments/:id', uploadResource.single('attachment'), updateTeacherAssignment);
router.delete('/assignments/:id', deleteTeacherAssignment);
router.get('/submissions', getTeacherSubmissions);
router.put('/submissions/:id/grade', gradeSubmission);
router.get('/materials', getTeacherMaterials);
router.post('/materials', uploadResource.single('file'), createTeacherMaterial);
router.delete('/materials/:id', deleteTeacherMaterial);
router.get('/marks', getTeacherMarks);
router.post('/marks', upsertTeacherMarks);
router.patch('/marks/visibility', toggleAssessmentVisibility);
router.patch('/marks/:id', updateTeacherMark);
router.delete('/marks/:id', deleteTeacherMark);
router.get('/profile', getTeacherProfile);
router.get('/notifications', getTeacherNotifications);
router.patch('/notifications/:id/read', markTeacherNotificationRead);

module.exports = router;
