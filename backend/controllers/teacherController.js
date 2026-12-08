const fs = require('fs');
const CourseOffering = require('../models/CourseOffering');
const Attendance = require('../models/Attendance');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const StudyMaterial = require('../models/StudyMaterial');
const Performance = require('../models/Performance');
const Announcement = require('../models/Announcement');
const Notification = require('../models/Notification');
const User = require('../models/User');
const { ROLES } = User;
const { toAcademicDateKey, toUtcMidnightDate } = require('../utils/dateUtils');

function cleanupUploadedFile(file) {
  if (file?.path && fs.existsSync(file.path)) {
    fs.unlink(file.path, () => {});
  }
}

// GET /api/teacher/overview
const getTeacherOverview = async (req, res, next) => {
  try {
    const teacherId = req.user._id;
    const now = new Date();

    // 1. Classes this teacher teaches (from CourseOffering)
    const offerings = await CourseOffering.find({ teacher: teacherId })
      .populate({
        path: 'classGroup',
        select: 'name semester academicYear specialization',
        populate: { path: 'specialization', select: 'code name' },
      })
      .populate('subject', 'name code credits accentColor');

    // 2. Teacher's assignments (all & active)
    const teacherAssignments = await Assignment.find({ teacher: teacherId })
      .populate('subject', 'name code')
      .sort({ deadline: 1 });

    const activeAssignments = teacherAssignments.filter(
      (a) => new Date(a.deadline) >= now
    );
    const assignmentIds = teacherAssignments.map((a) => a._id);

    // 3. Submissions for this teacher's assignments
    const allSubmissions = await Submission.find({
      assignment: { $in: assignmentIds },
    })
      .populate('student', 'name rollNumber email')
      .populate('assignment', 'title maxMarks deadline')
      .sort({ submittedAt: -1 });

    const submissionsToReview = allSubmissions.filter(
      (s) => s.marks === null || s.marks === undefined
    );

    // 4. Announcements visible to teachers
    const announcements = await Announcement.find({
      targetAudience: { $in: ['ALL', 'TEACHER'] },
    })
      .populate('author', 'name role')
      .sort({ isPinned: -1, publishedAt: -1 })
      .limit(4);

    res.status(200).json({
      success: true,
      data: {
        stats: {
          totalClasses: offerings.length,
          submissionsToReview: submissionsToReview.length,
          activeAssignments: activeAssignments.length,
        },
        classes: offerings,
        recentSubmissions: allSubmissions.slice(0, 5),
        upcomingDeadlines: activeAssignments.slice(0, 4),
        announcements,
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/teacher/classes
const getTeacherClasses = async (req, res, next) => {
  try {
    const [offerings, studentCounts] = await Promise.all([
      CourseOffering.find({ teacher: req.user._id, isActive: { $ne: false } })
        .populate({
          path: 'classGroup',
          select: 'name semester academicYear specialization',
          populate: { path: 'specialization', select: 'code name' },
        })
        .populate('subject', 'name code credits'),
      User.aggregate([
        { $match: { role: ROLES.STUDENT, isActive: true, classGroup: { $ne: null } } },
        { $group: { _id: '$classGroup', count: { $sum: 1 } } },
      ]),
    ]);

    const countMap = new Map(studentCounts.map((c) => [c._id.toString(), c.count]));
    const enriched = offerings.map((o) => ({
      ...o.toObject(),
      studentCount: o.classGroup ? countMap.get(o.classGroup._id.toString()) || 0 : 0,
    }));

    res.status(200).json({
      success: true,
      data: enriched,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/teacher/classes/:offeringId/students?sortBy=rollNumber&order=asc
const getClassStudents = async (req, res, next) => {
  try {
    const offering = await CourseOffering.findOne({
      _id: req.params.offeringId,
      teacher: req.user._id,
    })
      .populate({
        path: 'classGroup',
        select: 'name semester academicYear specialization',
        populate: { path: 'specialization', select: 'code name' },
      })
      .populate('subject', 'name code credits');

    if (!offering) {
      return res.status(404).json({
        success: false,
        message: 'Class not found or you are not assigned to it.',
      });
    }

    const allowedSortFields = ['name', 'rollNumber', 'cgpa'];
    const sortBy = allowedSortFields.includes(req.query.sortBy)
      ? req.query.sortBy
      : 'rollNumber';
    const sortOrder = req.query.order === 'desc' ? -1 : 1;

    const [students, allSubjectAttendance] = await Promise.all([
      User.find({
        role: ROLES.STUDENT,
        classGroup: offering.classGroup._id,
      })
        .select('name rollNumber email cgpa')
        .sort({ [sortBy]: sortOrder, rollNumber: 1 }),
      Attendance.find({ subject: offering.subject._id }),
    ]);

    const statsByStudent = new Map();
    for (const rec of allSubjectAttendance) {
      const sid = rec.student.toString();
      if (!statsByStudent.has(sid)) {
        statsByStudent.set(sid, { attended: 0, conducted: 0 });
      }
      const st = statsByStudent.get(sid);
      st.conducted += 1;
      if (rec.status === 'Present') st.attended += 1;
    }

    const enrichedStudents = students.map((s) => {
      const st = statsByStudent.get(s._id.toString()) || { attended: 0, conducted: 0 };
      const subjectAttendancePct =
        st.conducted > 0 ? parseFloat(((st.attended / st.conducted) * 100).toFixed(1)) : 0;
      return {
        ...s.toObject(),
        attendedClasses: st.attended,
        conductedClasses: st.conducted,
        subjectAttendancePct,
      };
    });

    res.status(200).json({
      success: true,
      data: {
        offering,
        students: enrichedStudents,
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/teacher/attendance?offeringId=...&date=YYYY-MM-DD
const getClassAttendanceForDate = async (req, res, next) => {
  try {
    const { offeringId, date } = req.query;

    if (!offeringId || !date) {
      return res.status(400).json({
        success: false,
        message: 'Please select a class and date.',
      });
    }

    const offering = await CourseOffering.findOne({
      _id: offeringId,
      teacher: req.user._id,
    })
      .populate('classGroup', 'name semester')
      .populate('subject', 'name code');

    if (!offering) {
      return res.status(404).json({
        success: false,
        message: 'Class not found or not assigned to you.',
      });
    }

    const academicDateKey = toAcademicDateKey(date);
    const targetDate = toUtcMidnightDate(academicDateKey);
    if (!academicDateKey || !targetDate) {
      return res.status(400).json({ success: false, message: 'Invalid date format.' });
    }
    const nextDay = new Date(targetDate.getTime() + 24 * 60 * 60 * 1000);

    const [students, allSubjectRecords] = await Promise.all([
      User.find({
        role: ROLES.STUDENT,
        classGroup: offering.classGroup._id,
        isActive: true,
      })
        .select('name rollNumber')
        .sort({ rollNumber: 1 }),
      Attendance.find({ subject: offering.subject._id }),
    ]);

    const dateStatusMap = new Map();
    const baseStatsMap = new Map();

    for (const rec of allSubjectRecords) {
      const sid = rec.student.toString();
      const recKey = rec.academicDateKey || toAcademicDateKey(rec.date);
      const isTargetDate = recKey === academicDateKey;

      if (isTargetDate) {
        dateStatusMap.set(sid, rec.status);
      } else {
        if (!baseStatsMap.has(sid)) baseStatsMap.set(sid, { attended: 0, conducted: 0 });
        const st = baseStatsMap.get(sid);
        st.conducted += 1;
        if (rec.status === 'Present') st.attended += 1;
      }
    }

    const roster = students.map((s) => {
      const sid = s._id.toString();
      const base = baseStatsMap.get(sid) || { attended: 0, conducted: 0 };
      return {
        _id: s._id,
        name: s.name,
        rollNumber: s.rollNumber,
        status: dateStatusMap.get(sid) || 'Present',
        baseAttended: base.attended,
        baseConducted: base.conducted,
      };
    });

    res.status(200).json({
      success: true,
      data: {
        offering,
        date,
        roster,
      },
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/teacher/attendance
const markClassAttendance = async (req, res, next) => {
  try {
    const {
      offeringId,
      date,
      sessionLabel = 'Lecture 1',
      overwriteExisting = true,
      records,
    } = req.body;

    if (!offeringId || !date || !Array.isArray(records) || records.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Class, date, and student attendance records are required.',
      });
    }

    const offering = await CourseOffering.findOne({
      _id: offeringId,
      teacher: req.user._id,
    });

    if (!offering) {
      return res.status(404).json({
        success: false,
        message: 'Class not found or not assigned to you.',
      });
    }

    const academicDateKey = toAcademicDateKey(date);
    const targetDate = toUtcMidnightDate(academicDateKey);
    if (!academicDateKey || !targetDate) {
      return res.status(400).json({ success: false, message: 'Invalid date format.' });
    }
    const nextDay = new Date(targetDate.getTime() + 24 * 60 * 60 * 1000);

    const enrolledStudents = await User.find({
      role: ROLES.STUDENT,
      classGroup: offering.classGroup,
      isActive: true,
    }).select('_id');
    const enrolledSet = new Set(enrolledStudents.map((s) => s._id.toString()));

    const summary = { inserted: 0, updated: 0, skipped: 0, failed: 0 };
    const results = [];

    for (const rec of records) {
      const sid = rec?.studentId ? String(rec.studentId) : '';
      if (!enrolledSet.has(sid)) {
        summary.failed += 1;
        results.push({ studentId: sid, status: 'failed', reason: 'Student not enrolled in this class.' });
        continue;
      }

      const status = rec.status === 'Absent' ? 'Absent' : 'Present';
      const existing = await Attendance.findOne({
        student: sid,
        $or: [
          { courseOffering: offering._id, academicDateKey, sessionLabel },
          { subject: offering.subject, date: { $gte: targetDate, $lt: nextDay }, sessionLabel },
        ],
      });

      if (existing) {
        if (!overwriteExisting) {
          summary.skipped += 1;
          results.push({ studentId: sid, status: 'skipped', reason: 'Attendance already exists for this session.' });
          continue;
        }
        existing.status = status;
        existing.courseOffering = offering._id;
        existing.classGroup = offering.classGroup;
        existing.academicDateKey = academicDateKey;
        existing.date = targetDate;
        existing.markedBy = req.user._id;
        await existing.save();
        summary.updated += 1;
        results.push({ studentId: sid, status: 'updated' });
      } else {
        await Attendance.create({
          student: sid,
          subject: offering.subject,
          courseOffering: offering._id,
          classGroup: offering.classGroup,
          date: targetDate,
          academicDateKey,
          sessionLabel,
          status,
          markedBy: req.user._id,
        });
        summary.inserted += 1;
        results.push({ studentId: sid, status: 'inserted' });
      }
    }

    res.status(200).json({
      success: true,
      message: `Attendance saved for ${summary.inserted + summary.updated} students on ${academicDateKey}.`,
      summary,
      results,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/teacher/assignments
const getTeacherAssignments = async (req, res, next) => {
  try {
    const assignments = await Assignment.find({ teacher: req.user._id })
      .populate('subject', 'name code')
      .sort({ deadline: -1 });

    const assignmentIds = assignments.map((a) => a._id);
    const submissions = await Submission.find({ assignment: { $in: assignmentIds } });

    const now = new Date();
    const enriched = assignments.map((a) => {
      const subs = submissions.filter(
        (s) => s.assignment.toString() === a._id.toString()
      );
      const pendingReviewCount = subs.filter(
        (s) => s.marks === null || s.marks === undefined
      ).length;
      return {
        ...a.toObject(),
        isActive: new Date(a.deadline) >= now,
        submissionCount: subs.length,
        pendingReviewCount,
      };
    });

    res.status(200).json({
      success: true,
      data: enriched,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/teacher/assignments
const createTeacherAssignment = async (req, res, next) => {
  try {
    const { offeringId, title, description, deadline, maxMarks } = req.body;

    if (!offeringId || !title || !description || !deadline) {
      return res.status(400).json({
        success: false,
        message: 'Class, title, description, and deadline are required.',
      });
    }

    const offering = await CourseOffering.findOne({
      _id: offeringId,
      teacher: req.user._id,
    }).populate('subject', 'name code');

    if (!offering) {
      return res.status(404).json({
        success: false,
        message: 'Class not found or not assigned to you.',
      });
    }

    const payload = {
      title: title.trim(),
      description: description.trim(),
      subject: offering.subject._id,
      courseOffering: offering._id,
      classGroup: offering.classGroup,
      visibilityScope: 'CLASS_ONLY',
      teacher: req.user._id,
      deadline: new Date(deadline),
      maxMarks: Number(maxMarks) || 20,
    };

    if (req.file) {
      payload.attachmentUrl = `/uploads/resources/${req.file.filename}`;
      payload.attachmentName = req.file.originalname;
    }

    const assignment = await Assignment.create(payload);

    // Notify enrolled students in that classGroup
    const students = await User.find({
      role: ROLES.STUDENT,
      classGroup: offering.classGroup,
    }).select('_id');

    if (students.length > 0) {
      await Notification.insertMany(
        students.map((s) => ({
          user: s._id,
          title: `New Assignment: ${offering.subject.code}`,
          message: `${assignment.title} — Due ${new Date(assignment.deadline).toLocaleDateString()}`,
          type: 'assignment',
          link: `/assignments/${assignment._id}`,
        }))
      );
    }

    res.status(201).json({
      success: true,
      message: 'Assignment created successfully.',
      data: assignment,
    });
  } catch (error) {
    cleanupUploadedFile(req.file);
    next(error);
  }
};

// PUT /api/teacher/assignments/:id
const updateTeacherAssignment = async (req, res, next) => {
  try {
    const assignment = await Assignment.findOne({
      _id: req.params.id,
      teacher: req.user._id,
    });

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: 'Assignment not found or not authorized.',
      });
    }

    const { title, description, deadline, maxMarks } = req.body;
    if (title) assignment.title = title.trim();
    if (description) assignment.description = description.trim();
    if (deadline) assignment.deadline = new Date(deadline);
    if (maxMarks) assignment.maxMarks = Number(maxMarks);
    if (req.file) {
      assignment.attachmentUrl = `/uploads/resources/${req.file.filename}`;
      assignment.attachmentName = req.file.originalname;
    }

    await assignment.save();

    res.status(200).json({
      success: true,
      message: 'Assignment updated successfully.',
      data: assignment,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/teacher/assignments/:id
const deleteTeacherAssignment = async (req, res, next) => {
  try {
    const assignment = await Assignment.findOneAndDelete({
      _id: req.params.id,
      teacher: req.user._id,
    });

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: 'Assignment not found or not authorized.',
      });
    }

    await Submission.deleteMany({ assignment: assignment._id });

    res.status(200).json({
      success: true,
      message: 'Assignment deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/teacher/assignments/:id/submissions
// Returns ALL students in the class showing who submitted, who hasn't, and allows grading
const getAssignmentSubmissions = async (req, res, next) => {
  try {
    const assignment = await Assignment.findOne({
      _id: req.params.id,
      teacher: req.user._id,
    }).populate('subject', 'code name');

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: 'Assignment not found or not authorized.',
      });
    }

    let classGroupIds = assignment.classGroup ? [assignment.classGroup] : [];
    if (classGroupIds.length === 0) {
      const offerings = await CourseOffering.find({
        teacher: req.user._id,
        subject: assignment.subject._id,
      });
      classGroupIds = offerings.map((o) => o.classGroup);
    }

    const [students, submissions] = await Promise.all([
      User.find({
        role: ROLES.STUDENT,
        classGroup: { $in: classGroupIds },
        isActive: true,
      })
        .select('name rollNumber email')
        .sort({ rollNumber: 1 }),
      Submission.find({ assignment: assignment._id }),
    ]);

    const subByStudent = new Map(
      submissions.map((s) => [s.student.toString(), s])
    );

    const roster = students.map((stu) => {
      const sub = subByStudent.get(stu._id.toString()) || null;
      return {
        student: stu,
        submitted: Boolean(sub),
        status: sub ? sub.status : 'Not Submitted',
        submission: sub,
      };
    });

    res.status(200).json({
      success: true,
      data: {
        assignment,
        roster,
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/teacher/submissions?assignmentId=...&status=...
const getTeacherSubmissions = async (req, res, next) => {
  try {
    const { assignmentId, status } = req.query;

    const teacherAssignments = await Assignment.find({ teacher: req.user._id })
      .select('_id title maxMarks subject')
      .populate('subject', 'code name');

    const assignmentIds = teacherAssignments.map((a) => a._id);
    const filter = { assignment: assignmentId ? assignmentId : { $in: assignmentIds } };

    // Ensure requested assignmentId belongs to this teacher
    if (
      assignmentId &&
      !assignmentIds.some((id) => id.toString() === assignmentId.toString())
    ) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to view submissions for this assignment.',
      });
    }

    let submissions = await Submission.find(filter)
      .populate('student', 'name rollNumber email')
      .populate({
        path: 'assignment',
        select: 'title maxMarks deadline subject',
        populate: { path: 'subject', select: 'code name' },
      })
      .sort({ submittedAt: -1 });

    if (status === 'PENDING_REVIEW') {
      submissions = submissions.filter(
        (s) => s.marks === null || s.marks === undefined
      );
    } else if (status && status !== 'ALL') {
      submissions = submissions.filter((s) => s.status === status);
    }

    res.status(200).json({
      success: true,
      data: {
        assignments: teacherAssignments,
        submissions,
      },
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/teacher/submissions/:id/grade
const gradeSubmission = async (req, res, next) => {
  try {
    const { marks, feedback } = req.body;

    const submission = await Submission.findById(req.params.id).populate({
      path: 'assignment',
      select: 'title maxMarks teacher subject',
      populate: { path: 'subject', select: 'code name' },
    });

    if (!submission || !submission.assignment) {
      return res.status(404).json({
        success: false,
        message: 'Submission not found.',
      });
    }

    if (submission.assignment.teacher.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to grade this submission.',
      });
    }

    const numericMarks = Number(marks);
    const maxMarks = submission.assignment.maxMarks || 100;

    if (marks === undefined || marks === null || Number.isNaN(numericMarks) || numericMarks < 0 || numericMarks > maxMarks) {
      return res.status(400).json({
        success: false,
        message: `Marks must be a number between 0 and ${maxMarks}.`,
      });
    }

    submission.marks = numericMarks;
    submission.feedback = (feedback || '').trim();
    submission.status = 'Reviewed';
    submission.gradedBy = req.user._id;
    submission.gradedAt = new Date();
    await submission.save();

    await Notification.create({
      user: submission.student,
      title: `${submission.assignment.subject?.code || ''} Assignment Graded (${numericMarks}/${maxMarks})`,
      message: `${req.user.name} reviewed your submission for "${submission.assignment.title}".`,
      type: 'assignment',
      link: `/assignments/${submission.assignment._id}`,
    });

    res.status(200).json({
      success: true,
      message: 'Submission graded successfully.',
      data: submission,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/teacher/materials
const getTeacherMaterials = async (req, res, next) => {
  try {
    const materials = await StudyMaterial.find({ uploadedBy: req.user._id })
      .populate('subject', 'code name')
      .populate('classGroup', 'name semester')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: materials,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/teacher/materials
const createTeacherMaterial = async (req, res, next) => {
  try {
    const { offeringId, title, description, type, externalUrl } = req.body;
    const upperType = (type || '').toUpperCase();

    if (!offeringId || !title || !['PDF', 'PPT', 'LINK'].includes(upperType)) {
      return res.status(400).json({
        success: false,
        message: 'Class, title, and material type (PDF, PPT, or LINK) are required.',
      });
    }

    const offering = await CourseOffering.findOne({
      _id: offeringId,
      teacher: req.user._id,
    }).populate('subject', 'code name');

    if (!offering) {
      return res.status(404).json({
        success: false,
        message: 'Class not found or not assigned to you.',
      });
    }

    const payload = {
      title: title.trim(),
      description: (description || '').trim(),
      subject: offering.subject._id,
      courseOffering: offering._id,
      classGroup: offering.classGroup,
      visibilityScope: 'CLASS_ONLY',
      uploadedBy: req.user._id,
      type: upperType,
    };

    if (upperType === 'LINK') {
      if (!externalUrl || !externalUrl.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Please provide a valid reference URL.',
        });
      }
      payload.externalUrl = externalUrl.trim();
    } else {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'Please attach a PDF or PPT file.',
        });
      }
      payload.fileUrl = `/uploads/resources/${req.file.filename}`;
      payload.fileName = req.file.originalname;
      const kb = req.file.size / 1024;
      payload.fileSizeLabel =
        kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${Math.round(kb)} KB`;
    }

    const material = await StudyMaterial.create(payload);

    // Notify students in that classGroup
    const students = await User.find({
      role: ROLES.STUDENT,
      classGroup: offering.classGroup,
    }).select('_id');

    if (students.length > 0) {
      await Notification.insertMany(
        students.map((s) => ({
          user: s._id,
          title: `New Study Material: ${offering.subject.code}`,
          message: `${material.title} (${upperType}) uploaded by ${req.user.name}.`,
          type: 'announcement',
          link: '/materials',
        }))
      );
    }

    res.status(201).json({
      success: true,
      message: 'Study material uploaded successfully.',
      data: material,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/teacher/materials/:id
const deleteTeacherMaterial = async (req, res, next) => {
  try {
    const material = await StudyMaterial.findOneAndDelete({
      _id: req.params.id,
      uploadedBy: req.user._id,
    });

    if (!material) {
      return res.status(404).json({
        success: false,
        message: 'Study material not found or not authorized.',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Study material deleted.',
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/teacher/marks
const getTeacherMarks = async (req, res, next) => {
  try {
    const teacherId = req.user._id;
    const { offeringId, assessmentType, visibility, search } = req.query;

    const offerings = await CourseOffering.find({ teacher: teacherId })
      .populate('subject', 'name code accentColor')
      .populate('classGroup', 'name semester');

    const offeringMap = new Map(offerings.map((o) => [o._id.toString(), o]));
    let subjectIds = offerings.map((o) => o.subject?._id).filter(Boolean);
    let classGroupIds = offerings.map((o) => o.classGroup?._id).filter(Boolean);

    if (offeringId) {
      const selected = offeringMap.get(offeringId);
      if (!selected) {
        return res.status(404).json({ success: false, message: 'Class offering not found.' });
      }
      subjectIds = [selected.subject._id];
      classGroupIds = [selected.classGroup._id];
    }

    const filter = {
      subject: { $in: subjectIds },
      $or: [{ classGroup: { $in: classGroupIds } }, { classGroup: null }],
    };

    if (assessmentType && assessmentType !== 'ALL') {
      filter.assessmentType = assessmentType;
    }
    if (visibility === 'VISIBLE') {
      filter.isVisibleToStudent = { $ne: false };
    } else if (visibility === 'HIDDEN') {
      filter.isVisibleToStudent = false;
    }

    let marks = await Performance.find(filter)
      .populate({
        path: 'student',
        select: 'name rollNumber classGroup',
        populate: { path: 'classGroup', select: 'name' },
      })
      .populate('subject', 'name code accentColor')
      .populate('gradedBy', 'name role')
      .sort({ date: -1, createdAt: -1 });

    // Filter out marks for students not in this teacher's classGroups when classGroup was null on legacy records
    const allowedCgSet = new Set(classGroupIds.map((id) => id.toString()));
    marks = marks.filter((m) => {
      const studentCg = m.student?.classGroup?._id?.toString() || m.student?.classGroup?.toString();
      return !studentCg || allowedCgSet.has(studentCg);
    });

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

// POST /api/teacher/marks
const upsertTeacherMarks = async (req, res, next) => {
  try {
    const teacherId = req.user._id;
    const {
      offeringId,
      assessmentTitle,
      assessmentType = 'Quiz',
      maxMarks,
      date,
      isVisibleToStudent = true,
      entries,
    } = req.body;

    if (!offeringId || !assessmentTitle?.trim() || !maxMarks || !Array.isArray(entries) || entries.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Class, assessment title, max marks, and at least one student mark entry are required.',
      });
    }

    const numericMax = Number(maxMarks);
    if (!Number.isFinite(numericMax) || numericMax <= 0) {
      return res.status(400).json({ success: false, message: 'Max marks must be greater than 0.' });
    }

    const offering = await CourseOffering.findOne({ _id: offeringId, teacher: teacherId })
      .populate('subject', 'name code')
      .populate('classGroup', 'name');

    if (!offering) {
      return res.status(404).json({ success: false, message: 'Class offering not found.' });
    }

    const cleanTitle = assessmentTitle.trim();
    const assessmentDate = date ? new Date(date) : new Date();
    const visibleFlag = Boolean(isVisibleToStudent);
    const savedRecords = [];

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

      const existing = await Performance.findOne({
        student: entry.studentId,
        subject: offering.subject._id,
        assessmentTitle: cleanTitle,
      });
      if (existing && existing.source === 'ADMIN') {
        return res.status(403).json({
          success: false,
          message: `Cannot overwrite "${cleanTitle}" because those marks were sent by the University/Admin.`,
        });
      }

      const record = await Performance.findOneAndUpdate(
        {
          student: entry.studentId,
          subject: offering.subject._id,
          assessmentTitle: cleanTitle,
        },
        {
          $set: {
            student: entry.studentId,
            subject: offering.subject._id,
            classGroup: offering.classGroup._id,
            assessmentTitle: cleanTitle,
            assessmentType,
            marksObtained: obtained,
            maxMarks: numericMax,
            date: assessmentDate,
            feedback: (entry.feedback || '').trim(),
            gradedBy: teacherId,
            isVisibleToStudent: visibleFlag,
            source: 'TEACHER',
          },
        },
        { upsert: true, new: true, runValidators: true }
      );
      savedRecords.push(record);
    }

    if (savedRecords.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please enter marks for at least one student.',
      });
    }

    res.status(201).json({
      success: true,
      message: `Saved marks for ${savedRecords.length} student(s).`,
      count: savedRecords.length,
      data: savedRecords,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/teacher/marks/visibility
const toggleAssessmentVisibility = async (req, res, next) => {
  try {
    const teacherId = req.user._id;
    const { subjectId, assessmentTitle, isVisibleToStudent } = req.body;

    if (!subjectId || !assessmentTitle || typeof isVisibleToStudent !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'subjectId, assessmentTitle, and boolean isVisibleToStudent are required.',
      });
    }

    const offerings = await CourseOffering.find({ teacher: teacherId, subject: subjectId });
    if (offerings.length === 0) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to update marks for this subject.',
      });
    }

    const classGroupIds = offerings.map((o) => o.classGroup);
    const result = await Performance.updateMany(
      {
        subject: subjectId,
        assessmentTitle,
        $or: [{ classGroup: { $in: classGroupIds } }, { classGroup: null }],
      },
      { $set: { isVisibleToStudent } }
    );

    res.status(200).json({
      success: true,
      message: isVisibleToStudent
        ? `Published "${assessmentTitle}" marks to students.`
        : `Hidden "${assessmentTitle}" marks from students.`,
      modifiedCount: result.modifiedCount,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/teacher/marks/:id
const updateTeacherMark = async (req, res, next) => {
  try {
    const teacherId = req.user._id;
    const mark = await Performance.findById(req.params.id);
    if (!mark) {
      return res.status(404).json({ success: false, message: 'Mark record not found.' });
    }

    const teachesSubject = await CourseOffering.exists({
      teacher: teacherId,
      subject: mark.subject,
    });
    if (!teachesSubject) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to edit this mark.',
      });
    }

    const { marksObtained, maxMarks, feedback, isVisibleToStudent, assessmentTitle, assessmentType } = req.body;

    if (mark.source === 'ADMIN') {
      const tryingToEditContent =
        marksObtained !== undefined ||
        maxMarks !== undefined ||
        feedback !== undefined ||
        assessmentTitle !== undefined ||
        assessmentType !== undefined;

      if (tryingToEditContent) {
        return res.status(403).json({
          success: false,
          message: 'University/Admin exam marks cannot be edited. You can only change their visibility.',
        });
      }

      if (typeof isVisibleToStudent === 'boolean') {
        mark.isVisibleToStudent = isVisibleToStudent;
        await mark.save();
      }

      return res.status(200).json({
        success: true,
        message: 'Visibility updated.',
        data: mark,
      });
    }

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
    if (assessmentTitle !== undefined && assessmentTitle.trim()) mark.assessmentTitle = assessmentTitle.trim();
    if (assessmentType !== undefined) mark.assessmentType = assessmentType;

    await mark.save();

    res.status(200).json({
      success: true,
      message: 'Mark updated.',
      data: mark,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/teacher/marks/:id
const deleteTeacherMark = async (req, res, next) => {
  try {
    const teacherId = req.user._id;
    const mark = await Performance.findById(req.params.id);
    if (!mark) {
      return res.status(404).json({ success: false, message: 'Mark record not found.' });
    }

    const teachesSubject = await CourseOffering.exists({
      teacher: teacherId,
      subject: mark.subject,
    });
    if (!teachesSubject) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to delete this mark.',
      });
    }

    if (mark.source === 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'University/Admin exam marks cannot be deleted.',
      });
    }

    await mark.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Mark record deleted.',
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/teacher/profile
const getTeacherProfile = async (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      _id: req.user._id,
      name: req.user.name,
      facultyId: req.user.facultyId,
      email: req.user.email,
      department: req.user.department,
      role: req.user.role,
      createdAt: req.user.createdAt,
    },
  });
};

// GET /api/teacher/notifications
const getTeacherNotifications = async (req, res, next) => {
  try {
    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ user: req.user._id })
        .sort({ createdAt: -1 })
        .limit(15),
      Notification.countDocuments({ user: req.user._id, isRead: false }),
    ]);

    res.status(200).json({
      success: true,
      unreadCount,
      data: notifications,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/teacher/notifications/:id/read
const markTeacherNotificationRead = async (req, res, next) => {
  try {
    const notif = await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { isRead: true },
      { new: true }
    );
    if (!notif) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }
    res.status(200).json({ success: true, data: notif });
  } catch (error) {
    next(error);
  }
};

module.exports = {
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
};
