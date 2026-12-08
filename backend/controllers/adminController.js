const User = require('../models/User');
const { ROLES } = User;
const ClassGroup = require('../models/ClassGroup');
const Subject = require('../models/Subject');
const Specialization = require('../models/Specialization');
const CourseOffering = require('../models/CourseOffering');
const Attendance = require('../models/Attendance');
const Performance = require('../models/Performance');
const Announcement = require('../models/Announcement');
const Notification = require('../models/Notification');
const Complaint = require('../models/Complaint');
const { getTodayIstKey } = require('../utils/dateUtils');

// GET /api/admin/overview
const getAdminOverview = async (req, res, next) => {
  try {
    const todayKey = getTodayIstKey();

    const [
      totalStudents,
      activeStudents,
      totalTeachers,
      totalClasses,
      totalSubjects,
      todayAgg,
      recentAnnouncements,
    ] = await Promise.all([
      User.countDocuments({ role: ROLES.STUDENT }),
      User.countDocuments({ role: ROLES.STUDENT, isActive: true }),
      User.countDocuments({ role: ROLES.TEACHER, isActive: true }),
      ClassGroup.countDocuments(),
      Subject.countDocuments(),
      Attendance.aggregate([
        { $match: { academicDateKey: todayKey } },
        {
          $group: {
            _id: null,
            markedStudents: { $addToSet: '$student' },
            presentStudents: {
              $addToSet: { $cond: [{ $eq: ['$status', 'Present'] }, '$student', '$$REMOVE'] },
            },
            absentStudents: {
              $addToSet: { $cond: [{ $eq: ['$status', 'Absent'] }, '$student', '$$REMOVE'] },
            },
          },
        },
      ]),
      Announcement.find()
        .populate('author', 'name role')
        .sort({ isPinned: -1, publishedAt: -1 })
        .limit(4),
    ]);

    const aggRow = todayAgg[0] || {};
    const studentsPresentToday = (aggRow.presentStudents || []).length;
    const studentsAbsentToday = (aggRow.absentStudents || []).length;
    const studentsMarkedToday = (aggRow.markedStudents || []).length;

    res.status(200).json({
      success: true,
      data: {
        stats: {
          totalStudents,
          activeStudents,
          studentsPresentToday,
          studentsAbsentToday,
          studentsMarkedToday,
          totalTeachers,
          totalClasses,
          totalSubjects,
        },
        recentAnnouncements,
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/meta
const getAdminMeta = async (req, res, next) => {
  try {
    const [classGroups, subjects, specializations, offerings, teachers] = await Promise.all([
      ClassGroup.find().populate('specialization', 'code name').sort({ semester: 1, name: 1 }),
      Subject.find().populate('specialization', 'code name').sort({ code: 1 }),
      Specialization.find().sort({ code: 1 }),
      CourseOffering.find()
        .populate('subject', 'code name credits semester')
        .populate('classGroup', 'name semester academicYear')
        .populate('teacher', 'name facultyId isActive')
        .sort({ academicYear: -1 }),
      User.find({ role: ROLES.TEACHER })
        .select('name facultyId email department isActive')
        .sort({ facultyId: 1, name: 1 }),
    ]);

    res.status(200).json({
      success: true,
      data: { classGroups, subjects, specializations, offerings, teachers },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/students
const getAdminStudents = async (req, res, next) => {
  try {
    const { classGroupId, status, search } = req.query;
    const filter = { role: ROLES.STUDENT };

    if (classGroupId) filter.classGroup = classGroupId;
    if (status === 'ACTIVE') filter.isActive = true;
    if (status === 'INACTIVE') filter.isActive = false;

    if (search && search.trim()) {
      const q = search.trim();
      filter.$or = [
        { name: { $regex: q, $options: 'i' } },
        { rollNumber: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } },
      ];
    }

    const students = await User.find(filter)
      .populate('classGroup', 'name semester academicYear')
      .populate('specialization', 'code name')
      .sort({ rollNumber: 1, name: 1 });

    const studentIds = students.map((s) => s._id);
    const attendanceStats = await Attendance.aggregate([
      { $match: { student: { $in: studentIds } } },
      {
        $group: {
          _id: '$student',
          total: { $sum: 1 },
          present: { $sum: { $cond: [{ $eq: ['$status', 'Present'] }, 1, 0] } },
        },
      },
    ]);

    const attMap = new Map(
      attendanceStats.map((a) => [
        a._id.toString(),
        a.total > 0 ? Math.round((a.present / a.total) * 100) : null,
      ])
    );

    const enriched = students.map((s) => ({
      ...s.toObject(),
      attendancePercentage: attMap.get(s._id.toString()) ?? null,
    }));

    res.status(200).json({
      success: true,
      count: enriched.length,
      data: enriched,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/admin/students
const createAdminStudent = async (req, res, next) => {
  try {
    const {
      name,
      email,
      rollNumber,
      password,
      classGroup,
      specialization,
      semester,
      cgpa,
      section,
    } = req.body;

    if (!name?.trim() || !email?.trim() || !rollNumber?.trim() || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, roll number, and password are required.',
      });
    }

    const existing = await User.findOne({
      $or: [
        { email: email.trim().toLowerCase() },
        { rollNumber: rollNumber.trim().toUpperCase() },
      ],
    });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'A user with this email or roll number already exists.',
      });
    }

    let enrollmentHistory = [];
    if (classGroup) {
      const cgDoc = await ClassGroup.findById(classGroup).select('academicYear semester specialization');
      enrollmentHistory = [
        {
          classGroup,
          semester: semester ? Number(semester) : cgDoc?.semester || 5,
          academicYear: cgDoc?.academicYear || '',
          specialization: specialization || cgDoc?.specialization || null,
          status: 'ACTIVE',
          startedAt: new Date(),
          endedAt: null,
          changedBy: req.user._id,
          reason: 'Initial student creation',
        },
      ];
    }

    const student = await User.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      rollNumber: rollNumber.trim().toUpperCase(),
      password,
      role: ROLES.STUDENT,
      classGroup: classGroup || null,
      specialization: specialization || null,
      semester: semester ? Number(semester) : 5,
      cgpa: cgpa !== '' && cgpa !== undefined && cgpa !== null ? Number(cgpa) : null,
      section: section || '',
      isActive: true,
      enrollmentHistory,
    });

    const populated = await User.findById(student._id)
      .populate('classGroup', 'name semester academicYear')
      .populate('specialization', 'code name');

    res.status(201).json({
      success: true,
      message: 'Student created successfully.',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/admin/students/:id
const updateAdminStudent = async (req, res, next) => {
  try {
    const student = await User.findOne({ _id: req.params.id, role: ROLES.STUDENT });
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }

    const {
      name,
      email,
      rollNumber,
      password,
      classGroup,
      specialization,
      semester,
      cgpa,
      section,
      isActive,
    } = req.body;

    const prevClassGroup = student.classGroup ? student.classGroup.toString() : null;
    const prevSemester = student.semester;

    if (name !== undefined && name.trim()) student.name = name.trim();
    if (email !== undefined && email.trim()) student.email = email.trim().toLowerCase();
    if (rollNumber !== undefined && rollNumber.trim()) {
      student.rollNumber = rollNumber.trim().toUpperCase();
    }
    if (classGroup !== undefined) student.classGroup = classGroup || null;
    if (specialization !== undefined) student.specialization = specialization || null;
    if (semester !== undefined && semester !== '') student.semester = Number(semester);
    if (cgpa !== undefined) {
      student.cgpa = cgpa === '' || cgpa === null ? null : Number(cgpa);
    }
    if (section !== undefined) student.section = section;
    if (typeof isActive === 'boolean') student.isActive = isActive;
    if (password && password.trim()) student.password = password.trim();

    const nextClassGroup = student.classGroup ? student.classGroup.toString() : null;
    const nextSemester = student.semester;
    const classChanged = nextClassGroup && nextClassGroup !== prevClassGroup;
    const semesterChanged = nextSemester && nextSemester !== prevSemester;

    if (classChanged || semesterChanged) {
      const now = new Date();
      for (const entry of student.enrollmentHistory || []) {
        if (entry.status === 'ACTIVE') {
          entry.status = semesterChanged ? 'COMPLETED' : 'TRANSFERRED';
          entry.endedAt = now;
          entry.changedBy = req.user._id;
        }
      }
      if (nextClassGroup) {
        const cgDoc = await ClassGroup.findById(nextClassGroup).select('academicYear semester specialization');
        student.enrollmentHistory.push({
          classGroup: nextClassGroup,
          semester: nextSemester || cgDoc?.semester || 5,
          academicYear: cgDoc?.academicYear || '',
          specialization: student.specialization || cgDoc?.specialization || null,
          status: 'ACTIVE',
          startedAt: now,
          endedAt: null,
          changedBy: req.user._id,
          reason: semesterChanged ? 'Semester progression' : 'Class transfer',
        });
      }
    }

    await student.save();

    const populated = await User.findById(student._id)
      .populate('classGroup', 'name semester academicYear')
      .populate('specialization', 'code name');

    res.status(200).json({
      success: true,
      message: 'Student updated successfully.',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/admin/students/:id (Soft delete preserving academic history)
const deleteAdminStudent = async (req, res, next) => {
  try {
    const student = await User.findOne({ _id: req.params.id, role: ROLES.STUDENT });
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }
    student.isActive = false;
    student.deletedAt = new Date();
    student.deletedBy = req.user._id;
    await student.save();
    res.status(200).json({
      success: true,
      message: 'Student archived (academic history preserved).',
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/teachers
const getAdminTeachers = async (req, res, next) => {
  try {
    const { status, search } = req.query;
    const filter = { role: ROLES.TEACHER };

    if (status === 'ACTIVE') filter.isActive = true;
    if (status === 'INACTIVE') filter.isActive = false;

    if (search && search.trim()) {
      const q = search.trim();
      filter.$or = [
        { name: { $regex: q, $options: 'i' } },
        { facultyId: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } },
        { department: { $regex: q, $options: 'i' } },
      ];
    }

    const [teachers, offerings] = await Promise.all([
      User.find(filter).sort({ facultyId: 1, name: 1 }),
      CourseOffering.find()
        .populate('subject', 'code name')
        .populate('classGroup', 'name semester'),
    ]);

    const offeringsByTeacher = new Map();
    for (const o of offerings) {
      const tid = o.teacher?.toString();
      if (!tid) continue;
      if (!offeringsByTeacher.has(tid)) offeringsByTeacher.set(tid, []);
      offeringsByTeacher.get(tid).push(o);
    }

    const enriched = teachers.map((t) => ({
      ...t.toObject(),
      offerings: offeringsByTeacher.get(t._id.toString()) || [],
    }));

    res.status(200).json({
      success: true,
      count: enriched.length,
      data: enriched,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/admin/teachers
const createAdminTeacher = async (req, res, next) => {
  try {
    const { name, email, facultyId, department, password } = req.body;

    if (!name?.trim() || !email?.trim() || !facultyId?.trim() || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, faculty ID, and password are required.',
      });
    }

    const existing = await User.findOne({
      $or: [
        { email: email.trim().toLowerCase() },
        { facultyId: facultyId.trim().toUpperCase() },
      ],
    });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'A user with this email or faculty ID already exists.',
      });
    }

    const teacher = await User.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      facultyId: facultyId.trim().toUpperCase(),
      department: department?.trim() || 'Department of Computer Science',
      password,
      role: ROLES.TEACHER,
      section: 'Faculty',
      isActive: true,
    });

    res.status(201).json({
      success: true,
      message: 'Teacher created successfully.',
      data: { ...teacher.toObject(), offerings: [] },
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/admin/teachers/:id
const updateAdminTeacher = async (req, res, next) => {
  try {
    const teacher = await User.findOne({ _id: req.params.id, role: ROLES.TEACHER });
    if (!teacher) {
      return res.status(404).json({ success: false, message: 'Teacher not found.' });
    }

    const { name, email, facultyId, department, password, isActive } = req.body;

    if (name !== undefined && name.trim()) teacher.name = name.trim();
    if (email !== undefined && email.trim()) teacher.email = email.trim().toLowerCase();
    if (facultyId !== undefined && facultyId.trim()) {
      teacher.facultyId = facultyId.trim().toUpperCase();
    }
    if (department !== undefined) teacher.department = department.trim();
    if (typeof isActive === 'boolean') teacher.isActive = isActive;
    if (password && password.trim()) teacher.password = password.trim();

    await teacher.save();

    res.status(200).json({
      success: true,
      message: 'Teacher updated successfully.',
      data: teacher,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/admin/teachers/:id (Soft delete + flag active CourseOfferings for reassignment)
const deleteAdminTeacher = async (req, res, next) => {
  try {
    const teacher = await User.findOne({ _id: req.params.id, role: ROLES.TEACHER });
    if (!teacher) {
      return res.status(404).json({ success: false, message: 'Teacher not found.' });
    }
    teacher.isActive = false;
    teacher.deletedAt = new Date();
    teacher.deletedBy = req.user._id;
    await teacher.save();

    const flagResult = await CourseOffering.updateMany(
      { teacher: teacher._id, isActive: { $ne: false } },
      { $set: { reassignmentRequired: true } }
    );

    res.status(200).json({
      success: true,
      message: `Teacher archived. ${flagResult.modifiedCount} active course offering(s) flagged for reassignment.`,
      flaggedOfferingsCount: flagResult.modifiedCount,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/admin/users/:id/restore
const restoreAdminUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user || user.role === ROLES.ADMIN) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    user.isActive = true;
    user.deletedAt = null;
    user.deletedBy = null;
    await user.save();

    if (user.role === ROLES.TEACHER) {
      await CourseOffering.updateMany(
        { teacher: user._id, reassignmentRequired: true },
        { $set: { reassignmentRequired: false } }
      );
    }

    res.status(200).json({ success: true, message: 'User restored.', data: user });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/marks
const getAdminMarks = async (req, res, next) => {
  try {
    const { subjectId, classGroupId, assessmentType, source, visibility, search } = req.query;
    const filter = {};

    if (subjectId) filter.subject = subjectId;
    if (classGroupId) filter.classGroup = classGroupId;
    if (assessmentType && assessmentType !== 'ALL') filter.assessmentType = assessmentType;
    if (source && source !== 'ALL') filter.source = source;
    if (visibility === 'VISIBLE') filter.isVisibleToStudent = { $ne: false };
    if (visibility === 'HIDDEN') filter.isVisibleToStudent = false;

    let marks = await Performance.find(filter)
      .populate({
        path: 'student',
        select: 'name rollNumber classGroup',
        populate: { path: 'classGroup', select: 'name' },
      })
      .populate('subject', 'name code')
      .populate('gradedBy', 'name role')
      .sort({ date: -1, createdAt: -1 });

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      marks = marks.filter(
        (m) =>
          m.assessmentTitle?.toLowerCase().includes(q) ||
          m.student?.name?.toLowerCase().includes(q) ||
          m.student?.rollNumber?.toLowerCase().includes(q) ||
          m.subject?.code?.toLowerCase().includes(q) ||
          m.subject?.name?.toLowerCase().includes(q)
      );
    }

    res.status(200).json({
      success: true,
      count: marks.length,
      data: marks,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/admin/marks
// Uploads University/Admin exam marks (source: 'ADMIN', default hidden until teacher publishes)
const upsertAdminMarks = async (req, res, next) => {
  try {
    const {
      classGroupId,
      subjectId,
      assessmentTitle,
      assessmentType = 'Midterm',
      maxMarks,
      date,
      isVisibleToStudent = false,
      entries,
    } = req.body;

    if (!classGroupId || !subjectId || !assessmentTitle?.trim() || !maxMarks || !Array.isArray(entries)) {
      return res.status(400).json({
        success: false,
        message: 'Class, subject, exam title, max marks, and student entries are required.',
      });
    }

    const numericMax = Number(maxMarks);
    if (!Number.isFinite(numericMax) || numericMax <= 0) {
      return res.status(400).json({ success: false, message: 'Max marks must be greater than 0.' });
    }

    const cleanTitle = assessmentTitle.trim();
    const examDate = date ? new Date(date) : new Date();
    const visibleFlag = Boolean(isVisibleToStudent);
    const saved = [];

    for (const entry of entries) {
      if (entry.marksObtained === '' || entry.marksObtained === null || entry.marksObtained === undefined) {
        continue;
      }
      const obtained = Number(entry.marksObtained);
      if (!Number.isFinite(obtained) || obtained < 0 || obtained > numericMax) {
        return res.status(400).json({
          success: false,
          message: `Marks obtained must be between 0 and ${numericMax}.`,
        });
      }

      const record = await Performance.findOneAndUpdate(
        {
          student: entry.studentId,
          subject: subjectId,
          assessmentTitle: cleanTitle,
        },
        {
          $set: {
            student: entry.studentId,
            subject: subjectId,
            classGroup: classGroupId,
            assessmentTitle: cleanTitle,
            assessmentType: assessmentType.trim() || 'Midterm',
            marksObtained: obtained,
            maxMarks: numericMax,
            date: examDate,
            feedback: (entry.feedback || '').trim(),
            gradedBy: req.user._id,
            isVisibleToStudent: visibleFlag,
            source: 'ADMIN',
          },
        },
        { upsert: true, new: true, runValidators: true }
      );
      saved.push(record);
    }

    if (saved.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please enter marks for at least one student.',
      });
    }

    res.status(201).json({
      success: true,
      message: `Uploaded ${saved.length} university exam mark(s).`,
      count: saved.length,
      data: saved,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/admin/marks/:id
const updateAdminMark = async (req, res, next) => {
  try {
    const mark = await Performance.findById(req.params.id);
    if (!mark) {
      return res.status(404).json({ success: false, message: 'Mark record not found.' });
    }

    const { marksObtained, maxMarks, feedback, isVisibleToStudent } = req.body;
    const nextMax = maxMarks !== undefined ? Number(maxMarks) : mark.maxMarks;
    const nextObtained = marksObtained !== undefined ? Number(marksObtained) : mark.marksObtained;

    if (!Number.isFinite(nextMax) || nextMax <= 0) {
      return res.status(400).json({ success: false, message: 'Max marks must be greater than 0.' });
    }
    if (!Number.isFinite(nextObtained) || nextObtained < 0 || nextObtained > nextMax) {
      return res.status(400).json({
        success: false,
        message: `Marks obtained must be between 0 and ${nextMax}.`,
      });
    }

    if (marksObtained !== undefined) mark.marksObtained = nextObtained;
    if (maxMarks !== undefined) mark.maxMarks = nextMax;
    if (feedback !== undefined) mark.feedback = String(feedback).trim();
    if (typeof isVisibleToStudent === 'boolean') mark.isVisibleToStudent = isVisibleToStudent;

    await mark.save();
    res.status(200).json({ success: true, message: 'Mark updated.', data: mark });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/admin/marks/:id
const deleteAdminMark = async (req, res, next) => {
  try {
    const mark = await Performance.findById(req.params.id);
    if (!mark) {
      return res.status(404).json({ success: false, message: 'Mark record not found.' });
    }
    await mark.deleteOne();
    res.status(200).json({ success: true, message: 'Mark record deleted.' });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/announcements
const getAdminAnnouncements = async (req, res, next) => {
  try {
    const announcements = await Announcement.find()
      .populate('author', 'name role')
      .sort({ isPinned: -1, publishedAt: -1 });

    res.status(200).json({
      success: true,
      count: announcements.length,
      data: announcements,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/admin/announcements
const createAdminAnnouncement = async (req, res, next) => {
  try {
    const {
      title,
      description,
      priority = 'Normal',
      targetAudience = 'ALL',
      isPinned = false,
    } = req.body;

    if (!title?.trim() || !description?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Title and description are required.',
      });
    }

    const announcement = await Announcement.create({
      title: title.trim(),
      description: description.trim(),
      author: req.user._id,
      priority,
      targetAudience,
      isPinned: Boolean(isPinned),
      publishedAt: new Date(),
    });

    // Notify target audience users
    const rolesToNotify =
      targetAudience === 'ALL' ? [ROLES.STUDENT, ROLES.TEACHER] : [targetAudience];
    const recipients = await User.find({
      role: { $in: rolesToNotify },
      isActive: true,
    }).select('_id role');

    if (recipients.length > 0) {
      await Notification.insertMany(
        recipients.map((u) => ({
          user: u._id,
          title: `Announcement: ${announcement.title}`,
          message: announcement.description.slice(0, 140),
          type: 'announcement',
          link: u.role === ROLES.TEACHER ? '/teacher/announcements' : '/announcements',
        }))
      );
    }

    const populated = await Announcement.findById(announcement._id).populate('author', 'name role');

    res.status(201).json({
      success: true,
      message: 'Announcement published.',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/admin/announcements/:id
const updateAdminAnnouncement = async (req, res, next) => {
  try {
    const announcement = await Announcement.findById(req.params.id);
    if (!announcement) {
      return res.status(404).json({ success: false, message: 'Announcement not found.' });
    }

    const { title, description, priority, targetAudience, isPinned } = req.body;
    if (title !== undefined && title.trim()) announcement.title = title.trim();
    if (description !== undefined && description.trim()) {
      announcement.description = description.trim();
    }
    if (priority !== undefined) announcement.priority = priority;
    if (targetAudience !== undefined) announcement.targetAudience = targetAudience;
    if (typeof isPinned === 'boolean') announcement.isPinned = isPinned;

    await announcement.save();
    const populated = await Announcement.findById(announcement._id).populate('author', 'name role');

    res.status(200).json({
      success: true,
      message: 'Announcement updated.',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/admin/announcements/:id
const deleteAdminAnnouncement = async (req, res, next) => {
  try {
    const announcement = await Announcement.findById(req.params.id);
    if (!announcement) {
      return res.status(404).json({ success: false, message: 'Announcement not found.' });
    }
    await announcement.deleteOne();
    res.status(200).json({ success: true, message: 'Announcement deleted.' });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/complaints
const getAdminComplaints = async (req, res, next) => {
  try {
    const { status, category } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (category) filter.category = category;

    const complaints = await Complaint.find(filter)
      .populate('student', 'name rollNumber email classGroup')
      .populate('resolvedBy', 'name role')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: complaints.length, data: complaints });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/admin/complaints/:id
const updateAdminComplaintStatus = async (req, res, next) => {
  try {
    const { status, adminResponse, note } = req.body;
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    const ALLOWED_TRANSITIONS = {
      Pending: ['In Progress', 'Resolved'],
      'In Progress': ['Resolved'],
      Resolved: [],
    };

    if (status && status !== complaint.status) {
      const allowed = ALLOWED_TRANSITIONS[complaint.status] || [];
      if (!allowed.includes(status)) {
        return res.status(400).json({
          success: false,
          message: `Invalid status transition from "${complaint.status}" to "${status}".`,
        });
      }
      complaint.status = status;
      complaint.statusHistory.push({
        status,
        note: (typeof note === 'string' && note.trim()) || `Status updated to ${status} by Admin.`,
        updatedAt: new Date(),
      });
      if (status === 'Resolved') {
        complaint.resolvedBy = req.user._id;
        complaint.resolvedAt = new Date();
      }
    }

    if (typeof adminResponse === 'string') {
      complaint.adminResponse = adminResponse.trim();
    }

    await complaint.save();

    await Notification.create({
      user: complaint.student,
      title: `Complaint Update: ${complaint.status}`,
      message: `"${complaint.title}" — ${complaint.adminResponse || 'Status updated by Administration.'}`.slice(0, 140),
      type: 'complaint',
      link: '/complaints',
    });

    res.status(200).json({ success: true, message: 'Complaint updated.', data: complaint });
  } catch (error) {
    next(error);
  }
};

// === Academic Structure Management (Specializations, ClassGroups, Subjects, CourseOfferings) ===

// POST /api/admin/specializations
const createSpecialization = async (req, res, next) => {
  try {
    const { code, name, description = '' } = req.body;
    if (!code?.trim() || !name?.trim()) {
      return res.status(400).json({ success: false, message: 'Code and name are required.' });
    }
    const spec = await Specialization.create({
      code: code.trim().toUpperCase(),
      name: name.trim(),
      description: String(description).trim(),
      isActive: true,
    });
    res.status(201).json({ success: true, message: 'Specialization created.', data: spec });
  } catch (error) {
    next(error);
  }
};

// PUT /api/admin/specializations/:id
const updateSpecialization = async (req, res, next) => {
  try {
    const spec = await Specialization.findById(req.params.id);
    if (!spec) return res.status(404).json({ success: false, message: 'Specialization not found.' });
    const { code, name, description, isActive } = req.body;
    if (code?.trim()) spec.code = code.trim().toUpperCase();
    if (name?.trim()) spec.name = name.trim();
    if (description !== undefined) spec.description = String(description).trim();
    if (typeof isActive === 'boolean') spec.isActive = isActive;
    await spec.save();
    res.status(200).json({ success: true, message: 'Specialization updated.', data: spec });
  } catch (error) {
    next(error);
  }
};

// POST /api/admin/class-groups
const createClassGroup = async (req, res, next) => {
  try {
    const { name, semester, specialization, academicYear } = req.body;
    if (!name?.trim() || !semester || !specialization || !academicYear?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Name, semester, specialization, and academicYear are required.',
      });
    }
    const cg = await ClassGroup.create({
      name: name.trim().toUpperCase(),
      semester: Number(semester),
      specialization,
      academicYear: academicYear.trim(),
      isActive: true,
    });
    const populated = await ClassGroup.findById(cg._id).populate('specialization', 'code name');
    res.status(201).json({ success: true, message: 'Class group created.', data: populated });
  } catch (error) {
    next(error);
  }
};

// PUT /api/admin/class-groups/:id
const updateClassGroup = async (req, res, next) => {
  try {
    const cg = await ClassGroup.findById(req.params.id);
    if (!cg) return res.status(404).json({ success: false, message: 'Class group not found.' });
    const { name, semester, specialization, academicYear, isActive } = req.body;
    if (name?.trim()) cg.name = name.trim().toUpperCase();
    if (semester !== undefined && semester !== '') cg.semester = Number(semester);
    if (specialization) cg.specialization = specialization;
    if (academicYear?.trim()) cg.academicYear = academicYear.trim();
    if (typeof isActive === 'boolean') cg.isActive = isActive;
    await cg.save();
    const populated = await ClassGroup.findById(cg._id).populate('specialization', 'code name');
    res.status(200).json({ success: true, message: 'Class group updated.', data: populated });
  } catch (error) {
    next(error);
  }
};

// POST /api/admin/subjects
const createSubject = async (req, res, next) => {
  try {
    const { name, code, credits, semester, specialization, accentColor } = req.body;
    if (!name?.trim() || !code?.trim() || !credits || !semester || !specialization) {
      return res.status(400).json({
        success: false,
        message: 'Name, code, credits, semester, and specialization are required.',
      });
    }
    const sub = await Subject.create({
      name: name.trim(),
      code: code.trim(),
      credits: Number(credits),
      semester: Number(semester),
      specialization,
      accentColor: accentColor || '#4f46e5',
      isActive: true,
    });
    const populated = await Subject.findById(sub._id).populate('specialization', 'code name');
    res.status(201).json({ success: true, message: 'Subject created.', data: populated });
  } catch (error) {
    next(error);
  }
};

// PUT /api/admin/subjects/:id
const updateSubject = async (req, res, next) => {
  try {
    const sub = await Subject.findById(req.params.id);
    if (!sub) return res.status(404).json({ success: false, message: 'Subject not found.' });
    const { name, code, credits, semester, specialization, accentColor, isActive } = req.body;
    if (name?.trim()) sub.name = name.trim();
    if (code?.trim()) sub.code = code.trim();
    if (credits !== undefined && credits !== '') sub.credits = Number(credits);
    if (semester !== undefined && semester !== '') sub.semester = Number(semester);
    if (specialization) sub.specialization = specialization;
    if (accentColor) sub.accentColor = accentColor;
    if (typeof isActive === 'boolean') sub.isActive = isActive;
    await sub.save();
    const populated = await Subject.findById(sub._id).populate('specialization', 'code name');
    res.status(200).json({ success: true, message: 'Subject updated.', data: populated });
  } catch (error) {
    next(error);
  }
};

// POST /api/admin/offerings
const createCourseOffering = async (req, res, next) => {
  try {
    const { classGroup, subject, teacher, academicYear } = req.body;
    if (!classGroup || !subject || !teacher || !academicYear?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'ClassGroup, subject, teacher, and academicYear are required.',
      });
    }
    const teacherDoc = await User.findOne({ _id: teacher, role: ROLES.TEACHER, isActive: true });
    if (!teacherDoc) {
      return res.status(400).json({ success: false, message: 'Selected teacher is invalid or inactive.' });
    }
    const offering = await CourseOffering.create({
      classGroup,
      subject,
      teacher,
      academicYear: academicYear.trim(),
      isActive: true,
      reassignmentRequired: false,
    });
    const populated = await CourseOffering.findById(offering._id)
      .populate('subject', 'code name credits semester')
      .populate('classGroup', 'name semester academicYear')
      .populate('teacher', 'name facultyId isActive');
    res.status(201).json({ success: true, message: 'Teacher assigned to class & subject.', data: populated });
  } catch (error) {
    next(error);
  }
};

// PUT /api/admin/offerings/:id
const updateCourseOffering = async (req, res, next) => {
  try {
    const offering = await CourseOffering.findById(req.params.id);
    if (!offering) return res.status(404).json({ success: false, message: 'Course offering not found.' });
    const { teacher, academicYear, isActive } = req.body;
    if (teacher) {
      const teacherDoc = await User.findOne({ _id: teacher, role: ROLES.TEACHER, isActive: true });
      if (!teacherDoc) {
        return res.status(400).json({ success: false, message: 'Selected teacher is invalid or inactive.' });
      }
      offering.teacher = teacher;
      offering.reassignmentRequired = false;
    }
    if (academicYear?.trim()) offering.academicYear = academicYear.trim();
    if (typeof isActive === 'boolean') offering.isActive = isActive;
    await offering.save();
    const populated = await CourseOffering.findById(offering._id)
      .populate('subject', 'code name credits semester')
      .populate('classGroup', 'name semester academicYear')
      .populate('teacher', 'name facultyId isActive');
    res.status(200).json({ success: true, message: 'Course offering updated.', data: populated });
  } catch (error) {
    next(error);
  }
};

module.exports = {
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
};
