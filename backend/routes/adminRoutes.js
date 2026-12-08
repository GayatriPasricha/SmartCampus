const express = require('express');
const router = express.Router();
const {
  getAdminOverview,
  getAdminMeta,
  getAdminStudents,
  createAdminStudent,
  updateAdminStudent,
  deleteAdminStudent,
  getAdminTeachers,
  createAdminTeacher,
  updateAdminTeacher,
  deleteAdminTeacher,
  restoreAdminUser,
  getAdminMarks,
  upsertAdminMarks,
  updateAdminMark,
  deleteAdminMark,
  getAdminAnnouncements,
  createAdminAnnouncement,
  updateAdminAnnouncement,
  deleteAdminAnnouncement,
  getAdminComplaints,
  updateAdminComplaintStatus,
  createSpecialization,
  updateSpecialization,
  createClassGroup,
  updateClassGroup,
  createSubject,
  updateSubject,
  createCourseOffering,
  updateCourseOffering,
} = require('../controllers/adminController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { ROLES } = require('../models/User');

router.use(protect, authorize(ROLES.ADMIN));

router.get('/overview', getAdminOverview);
router.get('/meta', getAdminMeta);

router.get('/students', getAdminStudents);
router.post('/students', createAdminStudent);
router.put('/students/:id', updateAdminStudent);
router.delete('/students/:id', deleteAdminStudent);

router.get('/teachers', getAdminTeachers);
router.post('/teachers', createAdminTeacher);
router.put('/teachers/:id', updateAdminTeacher);
router.delete('/teachers/:id', deleteAdminTeacher);
router.patch('/users/:id/restore', restoreAdminUser);

router.get('/complaints', getAdminComplaints);
router.patch('/complaints/:id', updateAdminComplaintStatus);

router.post('/specializations', createSpecialization);
router.put('/specializations/:id', updateSpecialization);

router.post('/class-groups', createClassGroup);
router.put('/class-groups/:id', updateClassGroup);

router.post('/subjects', createSubject);
router.put('/subjects/:id', updateSubject);

router.post('/offerings', createCourseOffering);
router.put('/offerings/:id', updateCourseOffering);

router.get('/marks', getAdminMarks);
router.post('/marks', upsertAdminMarks);
router.patch('/marks/:id', updateAdminMark);
router.delete('/marks/:id', deleteAdminMark);

router.get('/announcements', getAdminAnnouncements);
router.post('/announcements', createAdminAnnouncement);
router.put('/announcements/:id', updateAdminAnnouncement);
router.delete('/announcements/:id', deleteAdminAnnouncement);

module.exports = router;
