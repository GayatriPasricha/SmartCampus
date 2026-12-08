const fs = require('fs');
const path = require('path');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const { getStudentCurriculum } = require('../services/academicService');
const { idStr, canStudentAccessAssignment } = require('../utils/accessControl');

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function cleanupUploadedFile(file) {
  if (file?.path && fs.existsSync(file.path)) {
    fs.unlink(file.path, () => {});
  }
}

function computeAssignmentStatus(assignment, submission) {
  if (submission) {
    if (submission.marks !== null && submission.marks !== undefined) {
      return 'Reviewed';
    }
    return submission.status; // 'Submitted' or 'Late'
  }
  if (new Date() > new Date(assignment.deadline)) {
    return 'Late';
  }
  return 'Pending';
}

// GET /api/assignments
const getAssignments = async (req, res, next) => {
  try {
    const { subject, search, status } = req.query;
    const { subjectIds } = await getStudentCurriculum(req.user);

    let subjectFilter = { $in: subjectIds };
    if (subject) {
      const allowed = subjectIds.some((sid) => idStr(sid) === String(subject));
      if (!allowed) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. Subject is not part of your curriculum.',
        });
      }
      subjectFilter = subject;
    }

    const studentClassId = req.user.classGroup;
    if (!studentClassId) {
      return res.status(200).json({ success: true, count: 0, data: [] });
    }

    const filter = {
      deletedAt: null,
      subject: subjectFilter,
      $and: [
        {
          $or: [
            { classGroup: studentClassId, visibilityScope: { $ne: 'SUBJECT_SHARED' } },
            { visibilityScope: 'SUBJECT_SHARED', eligibleClassGroups: studentClassId },
          ],
        },
      ],
    };

    if (typeof search === 'string' && search.trim()) {
      const q = escapeRegex(search.trim());
      filter.$and.push({
        $or: [
          { title: { $regex: q, $options: 'i' } },
          { description: { $regex: q, $options: 'i' } },
        ],
      });
    }

    const assignments = await Assignment.find(filter)
      .populate('subject', 'name code accentColor')
      .populate('teacher', 'name email')
      .sort({ deadline: 1 });

    const submissions = await Submission.find({ student: req.user._id });
    const subMap = new Map(submissions.map((s) => [s.assignment.toString(), s]));

    let enriched = assignments.map((a) => {
      const sub = subMap.get(a._id.toString()) || null;
      const computedStatus = computeAssignmentStatus(a, sub);
      return {
        ...a.toObject(),
        computedStatus,
        submission: sub,
      };
    });

    if (status) {
      enriched = enriched.filter((a) => a.computedStatus === status);
    }

    res.status(200).json({
      success: true,
      count: enriched.length,
      data: enriched,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/assignments/:id
const getAssignmentById = async (req, res, next) => {
  try {
    const assignment = await Assignment.findById(req.params.id)
      .populate('subject', 'name code accentColor')
      .populate('teacher', 'name email');

    if (!assignment || assignment.deletedAt) {
      return res.status(404).json({
        success: false,
        message: 'Assignment not found.',
      });
    }

    const { subjectIds } = await getStudentCurriculum(req.user);
    if (!canStudentAccessAssignment(assignment, req.user, subjectIds)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. This assignment does not belong to your class.',
      });
    }

    const submission = await Submission.findOne({
      assignment: assignment._id,
      student: req.user._id,
    });

    const computedStatus = computeAssignmentStatus(assignment, submission);

    res.status(200).json({
      success: true,
      data: {
        ...assignment.toObject(),
        computedStatus,
        submission,
      },
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/assignments/:id/submit
const submitAssignment = async (req, res, next) => {
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment || assignment.deletedAt) {
      cleanupUploadedFile(req.file);
      return res.status(404).json({
        success: false,
        message: 'Assignment not found.',
      });
    }

    const { subjectIds } = await getStudentCurriculum(req.user);
    if (!canStudentAccessAssignment(assignment, req.user, subjectIds)) {
      cleanupUploadedFile(req.file);
      return res.status(403).json({
        success: false,
        message: 'Access denied. You cannot submit to an assignment outside your class.',
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please attach a file to submit.',
      });
    }

    // Enforce per-assignment file type & size rules
    const ext = path.extname(req.file.originalname).replace('.', '').toLowerCase();
    if (
      Array.isArray(assignment.allowedFileTypes) &&
      assignment.allowedFileTypes.length > 0 &&
      !assignment.allowedFileTypes.map((t) => t.toLowerCase()).includes(ext)
    ) {
      cleanupUploadedFile(req.file);
      return res.status(400).json({
        success: false,
        message: `File type ".${ext}" is not allowed for this assignment. Allowed: ${assignment.allowedFileTypes.join(', ')}`,
      });
    }

    const maxBytes = (assignment.maxFileSizeMb || 5) * 1024 * 1024;
    if (req.file.size > maxBytes) {
      cleanupUploadedFile(req.file);
      return res.status(400).json({
        success: false,
        message: `File exceeds this assignment's maximum size of ${assignment.maxFileSizeMb || 5} MB.`,
      });
    }

    const existing = await Submission.findOne({
      assignment: assignment._id,
      student: req.user._id,
    });

    if (existing) {
      cleanupUploadedFile(req.file);
      return res.status(409).json({
        success: false,
        message: 'You have already submitted this assignment.',
      });
    }

    const now = new Date();
    const isLate = now > new Date(assignment.deadline);

    const submission = await Submission.create({
      assignment: assignment._id,
      student: req.user._id,
      fileUrl: `/uploads/submissions/${req.file.filename}`,
      fileName: req.file.originalname,
      fileSize: req.file.size,
      notes: typeof req.body.notes === 'string' ? req.body.notes : '',
      submittedAt: now,
      status: isLate ? 'Late' : 'Submitted',
    });

    res.status(201).json({
      success: true,
      message: isLate
        ? 'Assignment submitted after deadline (marked as Late).'
        : 'Assignment submitted successfully.',
      data: submission,
    });
  } catch (error) {
    cleanupUploadedFile(req.file);
    next(error);
  }
};

// GET /api/submissions/my
const getMySubmissions = async (req, res, next) => {
  try {
    const submissions = await Submission.find({ student: req.user._id })
      .populate({
        path: 'assignment',
        select: 'title deadline maxMarks subject',
        populate: { path: 'subject', select: 'name code' },
      })
      .sort({ submittedAt: -1 });

    res.status(200).json({
      success: true,
      count: submissions.length,
      data: submissions,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAssignments,
  getAssignmentById,
  submitAssignment,
  getMySubmissions,
};
