const Performance = require('../models/Performance');
const Submission = require('../models/Submission');
const GradeCard = require('../models/GradeCard');

// GET /api/performance/overview
const getPerformanceOverview = async (req, res, next) => {
  try {
    const studentId = req.user._id;

    const [assessments, reviewedSubmissions] = await Promise.all([
      Performance.find({ student: studentId, isVisibleToStudent: { $ne: false } })
        .populate('subject', 'name code accentColor')
        .populate('gradedBy', 'name')
        .sort({ date: -1 }),
      Submission.find({
        student: studentId,
        marks: { $ne: null },
      }).populate({
        path: 'assignment',
        select: 'title maxMarks subject',
        populate: { path: 'subject', select: 'name code accentColor' },
      }),
    ]);

    const totalObtained = assessments.reduce((sum, a) => sum + a.marksObtained, 0);
    const totalMax = assessments.reduce((sum, a) => sum + a.maxMarks, 0);
    const overallPercentage =
      totalMax > 0 ? parseFloat(((totalObtained / totalMax) * 100).toFixed(2)) : 0;

    res.status(200).json({
      success: true,
      data: {
        totalAssessments: assessments.length,
        totalMarksObtained: totalObtained,
        totalMaxMarks: totalMax,
        overallPercentage,
        assessments,
        reviewedAssignments: reviewedSubmissions,
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/performance/subjects
const getSubjectPerformance = async (req, res, next) => {
  try {
    const studentId = req.user._id;
    const assessments = await Performance.find({
      student: studentId,
      isVisibleToStudent: { $ne: false },
    })
      .populate('subject', 'name code accentColor')
      .sort({ date: 1 });

    const subjectMap = new Map();

    for (const item of assessments) {
      if (!item.subject) continue;
      const sid = item.subject._id.toString();
      if (!subjectMap.has(sid)) {
        subjectMap.set(sid, {
          subjectId: sid,
          subjectName: item.subject.name,
          subjectCode: item.subject.code,
          accentColor: item.subject.accentColor,
          obtained: 0,
          max: 0,
          assessmentsCount: 0,
          items: [],
        });
      }
      const entry = subjectMap.get(sid);
      entry.obtained += item.marksObtained;
      entry.max += item.maxMarks;
      entry.assessmentsCount += 1;
      entry.items.push(item);
    }

    const subjects = Array.from(subjectMap.values()).map((s) => ({
      ...s,
      percentage: s.max > 0 ? parseFloat(((s.obtained / s.max) * 100).toFixed(2)) : 0,
    }));

    res.status(200).json({
      success: true,
      data: subjects,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/performance/grade-cards
const getGradeCards = async (req, res, next) => {
  try {
    const cards = await GradeCard.find({ student: req.user._id }).sort({ semester: 1 });
    res.status(200).json({
      success: true,
      data: cards,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getPerformanceOverview, getSubjectPerformance, getGradeCards };
