const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const { getStudentCurriculum } = require('../services/academicService');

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
    const filter = {
      subject: subject ? subject : { $in: subjectIds },
    };

    if (search) {
      filter.$or = [
        { title: { $regex: search.trim(), $options: 'i' } },
        { description: { $regex: search.trim(), $options: 'i' } },
      ];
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

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: 'Assignment not found.',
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
    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: 'Assignment not found.',
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please attach a file to submit.',
      });
    }

    const existing = await Submission.findOne({
      assignment: assignment._id,
      student: req.user._id,
    });

    if (existing) {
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
      notes: req.body.notes || '',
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
