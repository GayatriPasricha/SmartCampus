const Attendance = require('../models/Attendance');
const Subject = require('../models/Subject');
const CourseOffering = require('../models/CourseOffering');
const { calculateBunkPlan } = require('../services/bunkPlannerService');
const { getStudentCurriculum } = require('../services/academicService');

// GET /api/attendance/overview
const getOverview = async (req, res, next) => {
  try {
    const studentId = req.user._id;

    const records = await Attendance.find({ student: studentId })
      .populate('subject', 'name code accentColor')
      .sort({ date: 1 });

    const conducted = records.length;
    const attended = records.filter((r) => r.status === 'Present').length;
    const bunkPlan = calculateBunkPlan(attended, conducted);

    // Build chronological trend data (grouped by date)
    const dateMap = new Map();
    let runningAttended = 0;
    let runningConducted = 0;

    for (const rec of records) {
      const dateKey = rec.date.toISOString().split('T')[0];
      runningConducted += 1;
      if (rec.status === 'Present') runningAttended += 1;
      const pct = parseFloat(((runningAttended / runningConducted) * 100).toFixed(1));
      dateMap.set(dateKey, {
        date: dateKey,
        label: new Date(rec.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        percentage: pct,
        attended: runningAttended,
        conducted: runningConducted,
      });
    }

    const trend = Array.from(dateMap.values()).slice(-14);
    const recentActivity = [...records].reverse().slice(0, 8);

    res.status(200).json({
      success: true,
      data: {
        ...bunkPlan,
        trend,
        recentActivity,
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/attendance/subjects
const getSubjectWiseAttendance = async (req, res, next) => {
  try {
    const studentId = req.user._id;
    const { subjects } = await getStudentCurriculum(req.user);

    const records = await Attendance.find({ student: studentId });

    const subjectStats = subjects.map((subj) => {
      const subjRecords = records.filter(
        (r) => r.subject.toString() === subj._id.toString()
      );
      const conducted = subjRecords.length;
      const attended = subjRecords.filter((r) => r.status === 'Present').length;
      const plan = calculateBunkPlan(attended, conducted);

      return {
        _id: subj._id,
        name: subj.name,
        code: subj.code,
        credits: subj.credits,
        semester: subj.semester,
        accentColor: subj.accentColor,
        teacher: subj.teacher,
        ...plan,
      };
    });

    res.status(200).json({
      success: true,
      data: subjectStats,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/attendance/calendar?month=12&year=2026
const getCalendarAttendance = async (req, res, next) => {
  try {
    const studentId = req.user._id;
    const now = new Date();
    const month = parseInt(req.query.month, 10) || now.getMonth() + 1;
    const year = parseInt(req.query.year, 10) || now.getFullYear();

    const startDate = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0));
    const endDate = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));

    const records = await Attendance.find({
      student: studentId,
      date: { $gte: startDate, $lte: endDate },
    })
      .populate('subject', 'name code accentColor')
      .sort({ date: 1, sessionLabel: 1 });

    // Group by YYYY-MM-DD
    const days = {};
    for (const rec of records) {
      const key = rec.date.toISOString().split('T')[0];
      if (!days[key]) {
        days[key] = {
          date: key,
          presentCount: 0,
          absentCount: 0,
          records: [],
        };
      }
      if (rec.status === 'Present') days[key].presentCount += 1;
      else days[key].absentCount += 1;

      days[key].records.push({
        _id: rec._id,
        subject: rec.subject,
        sessionLabel: rec.sessionLabel,
        status: rec.status,
      });
    }

    // Determine day status: present (all present), absent (all absent), mixed
    Object.values(days).forEach((day) => {
      if (day.presentCount > 0 && day.absentCount === 0) {
        day.dayStatus = 'present';
      } else if (day.absentCount > 0 && day.presentCount === 0) {
        day.dayStatus = 'absent';
      } else {
        day.dayStatus = 'mixed';
      }
    });

    res.status(200).json({
      success: true,
      data: {
        month,
        year,
        days,
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/attendance/bunk-planner/:subjectId
const getBunkPlanner = async (req, res, next) => {
  try {
    const studentId = req.user._id;
    const { subjectId } = req.params;

    if (subjectId === 'overall') {
      const records = await Attendance.find({ student: studentId });
      const conducted = records.length;
      const attended = records.filter((r) => r.status === 'Present').length;
      return res.status(200).json({
        success: true,
        data: {
          scope: 'Overall Attendance',
          ...calculateBunkPlan(attended, conducted),
        },
      });
    }

    const { subjectIds } = await getStudentCurriculum(req.user);
    if (!subjectIds.some((sid) => sid.toString() === String(subjectId))) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Subject is not part of your curriculum.',
      });
    }

    const subject = await Subject.findById(subjectId);
    if (!subject) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found.',
      });
    }

    const records = await Attendance.find({
      student: studentId,
      subject: subjectId,
    });
    const conducted = records.length;
    const attended = records.filter((r) => r.status === 'Present').length;

    res.status(200).json({
      success: true,
      data: {
        scope: `${subject.code} — ${subject.name}`,
        subject,
        ...calculateBunkPlan(attended, conducted),
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/attendance/:subjectId
const getSubjectAttendanceHistory = async (req, res, next) => {
  try {
    const studentId = req.user._id;
    const { subjectId } = req.params;

    const { subjectIds } = await getStudentCurriculum(req.user);
    if (!subjectIds.some((sid) => sid.toString() === String(subjectId))) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Subject is not part of your curriculum.',
      });
    }

    const subject = await Subject.findById(subjectId);
    if (!subject) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found.',
      });
    }

    let teacher = null;
    if (req.user.classGroup) {
      const offering = await CourseOffering.findOne({
        classGroup: req.user.classGroup,
        subject: subjectId,
      }).populate('teacher', 'name email');
      teacher = offering?.teacher || null;
    }

    const history = await Attendance.find({
      student: studentId,
      subject: subjectId,
    })
      .populate('markedBy', 'name')
      .sort({ date: -1, sessionLabel: 1 });

    const conducted = history.length;
    const attended = history.filter((r) => r.status === 'Present').length;
    const bunkPlan = calculateBunkPlan(attended, conducted);

    res.status(200).json({
      success: true,
      data: {
        subject: { ...subject.toObject(), teacher },
        ...bunkPlan,
        history,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getOverview,
  getSubjectWiseAttendance,
  getCalendarAttendance,
  getBunkPlanner,
  getSubjectAttendanceHistory,
};
