require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const { toAcademicDateKey } = require('./dateUtils');

const User = require('../models/User');
const { ROLES } = User;
const ClassGroup = require('../models/ClassGroup');
const Subject = require('../models/Subject');
const CourseOffering = require('../models/CourseOffering');
const Assignment = require('../models/Assignment');
const Attendance = require('../models/Attendance');
const StudyMaterial = require('../models/StudyMaterial');
const Performance = require('../models/Performance');
const GradeCard = require('../models/GradeCard');
const Submission = require('../models/Submission');
const Complaint = require('../models/Complaint');
const Announcement = require('../models/Announcement');
const Notification = require('../models/Notification');

async function runMigration() {
  await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI);
  const db = mongoose.connection.db;

  const ts = new Date().toISOString().replace(/[:.]/g, '-');
  const reportDir = path.join(__dirname, '..', 'backups');
  fs.mkdirSync(reportDir, { recursive: true });

  const [offerings, classGroups, subjects, students] = await Promise.all([
    CourseOffering.find().lean(),
    ClassGroup.find().lean(),
    Subject.find().lean(),
    User.find({ role: ROLES.STUDENT }).lean(),
  ]);

  const cgMap = new Map(classGroups.map((c) => [c._id.toString(), c]));
  const subByCode = new Map(subjects.map((s) => [s.code, s]));
  const studentMap = new Map(students.map((s) => [s._id.toString(), s]));

  // Phase A: Pre-migration ambiguity check (read-only)
  const ambiguity = { assignments: [], attendances: [], materials: [], performances: [] };

  const assignments = await Assignment.find().lean();
  const assignmentBackfills = [];
  for (const a of assignments) {
    if (a.courseOffering && a.classGroup) continue;
    const matches = offerings.filter(
      (o) =>
        o.subject.toString() === a.subject.toString() &&
        o.teacher.toString() === a.teacher.toString()
    );
    if (matches.length !== 1) {
      ambiguity.assignments.push({ _id: a._id.toString(), title: a.title, matchCount: matches.length });
    } else {
      assignmentBackfills.push({ a, offering: matches[0] });
    }
  }

  const attendances = await Attendance.find().lean();
  const attendanceBackfills = [];
  for (const r of attendances) {
    const stu = studentMap.get(r.student.toString());
    const cgId = r.classGroup?.toString() || stu?.classGroup?.toString();
    if (!r.courseOffering || !r.classGroup) {
      const matches = offerings.filter(
        (o) => o.subject.toString() === r.subject.toString() && o.classGroup.toString() === cgId
      );
      if (matches.length !== 1) {
        ambiguity.attendances.push({ _id: r._id.toString(), matchCount: matches.length });
      } else {
        attendanceBackfills.push({ r, offering: matches[0] });
      }
    } else if (!r.academicDateKey) {
      attendanceBackfills.push({ r, offering: null });
    }
  }

  const materials = await StudyMaterial.find().lean();
  const materialBackfills = [];
  for (const m of materials) {
    if (m.courseOffering && m.classGroup) continue;
    const matches = offerings.filter(
      (o) =>
        o.subject.toString() === m.subject.toString() &&
        o.teacher.toString() === m.uploadedBy.toString()
    );
    if (matches.length !== 1) {
      ambiguity.materials.push({ _id: m._id.toString(), title: m.title, matchCount: matches.length });
    } else {
      materialBackfills.push({ m, offering: matches[0] });
    }
  }

  const performances = await Performance.find().lean();
  const performanceBackfills = [];
  for (const p of performances) {
    const stu = studentMap.get(p.student.toString());
    const cgId = p.classGroup?.toString() || stu?.classGroup?.toString();
    const matches = offerings.filter(
      (o) => o.subject.toString() === p.subject.toString() && o.classGroup.toString() === cgId
    );
    if ((!p.courseOffering || !p.classGroup) && matches.length !== 1) {
      ambiguity.performances.push({ _id: p._id.toString(), title: p.assessmentTitle, matchCount: matches.length });
    } else {
      performanceBackfills.push({ p, offering: matches[0] || null, cgId });
    }
  }

  const totalAmbiguous =
    ambiguity.assignments.length +
    ambiguity.attendances.length +
    ambiguity.materials.length +
    ambiguity.performances.length;

  if (totalAmbiguous > 0) {
    const errReportPath = path.join(reportDir, `migration_ambiguity_ABORT_${ts}.json`);
    fs.writeFileSync(errReportPath, JSON.stringify(ambiguity, null, 2), 'utf8');
    throw new Error(`Migration aborted due to ${totalAmbiguous} ambiguous/missing matches. See ${errReportPath}`);
  }

  // Phase B: Idempotent Backfill (never overwrites existing valid refs)
  const auditEntries = [];
  const report = {
    executedAt: new Date().toISOString(),
    studentsEnrollmentSeeded: 0,
    assignmentsMapped: 0,
    attendancesMapped: 0,
    materialsMapped: 0,
    performancesMapped: 0,
    performancesFlaggedHiddenForReview: [],
    gradeCardSubjectsLinked: 0,
    indexesCreated: [],
  };

  // 1. Seed enrollmentHistory for students without history
  for (const stu of students) {
    if ((!stu.enrollmentHistory || stu.enrollmentHistory.length === 0) && stu.classGroup) {
      const cg = cgMap.get(stu.classGroup.toString());
      await User.updateOne(
        { _id: stu._id, $or: [{ enrollmentHistory: { $exists: false } }, { enrollmentHistory: { $size: 0 } }] },
        {
          $set: {
            enrollmentHistory: [
              {
                classGroup: stu.classGroup,
                semester: stu.semester || cg?.semester || 5,
                academicYear: cg?.academicYear || '',
                specialization: stu.specialization || cg?.specialization || null,
                status: 'ACTIVE',
                startedAt: stu.createdAt || new Date(),
                endedAt: null,
                changedBy: null,
                reason: 'Initial Phase 1 enrollment backfill',
              },
            ],
          },
        }
      );
      auditEntries.push({ collection: 'users', _id: stu._id.toString(), addedFields: ['enrollmentHistory'] });
      report.studentsEnrollmentSeeded += 1;
    }
  }

  // 2. Backfill Assignments
  for (const { a, offering } of assignmentBackfills) {
    const setObj = {};
    const addedFields = [];
    if (!a.courseOffering) { setObj.courseOffering = offering._id; addedFields.push('courseOffering'); }
    if (!a.classGroup) { setObj.classGroup = offering.classGroup; addedFields.push('classGroup'); }
    if (!a.visibilityScope) { setObj.visibilityScope = 'CLASS_ONLY'; addedFields.push('visibilityScope'); }
    if (addedFields.length > 0) {
      await Assignment.updateOne({ _id: a._id }, { $set: setObj });
      auditEntries.push({ collection: 'assignments', _id: a._id.toString(), addedFields });
      report.assignmentsMapped += 1;
    }
  }

  // 3. Backfill Attendances
  for (const { r, offering } of attendanceBackfills) {
    const setObj = {};
    const addedFields = [];
    if (!r.courseOffering && offering) { setObj.courseOffering = offering._id; addedFields.push('courseOffering'); }
    if (!r.classGroup && offering) { setObj.classGroup = offering.classGroup; addedFields.push('classGroup'); }
    if (!r.academicDateKey) {
      setObj.academicDateKey = toAcademicDateKey(r.date);
      addedFields.push('academicDateKey');
    }
    if (addedFields.length > 0) {
      await Attendance.updateOne({ _id: r._id }, { $set: setObj });
      auditEntries.push({ collection: 'attendances', _id: r._id.toString(), addedFields });
      report.attendancesMapped += 1;
    }
  }

  // 4. Backfill StudyMaterials
  for (const { m, offering } of materialBackfills) {
    const setObj = {};
    const addedFields = [];
    if (!m.courseOffering) { setObj.courseOffering = offering._id; addedFields.push('courseOffering'); }
    if (!m.classGroup) { setObj.classGroup = offering.classGroup; addedFields.push('classGroup'); }
    if (!m.visibilityScope) { setObj.visibilityScope = 'CLASS_ONLY'; addedFields.push('visibilityScope'); }
    if (addedFields.length > 0) {
      await StudyMaterial.updateOne({ _id: m._id }, { $set: setObj });
      auditEntries.push({ collection: 'studymaterials', _id: m._id.toString(), addedFields });
      report.materialsMapped += 1;
    }
  }

  // 5. Backfill Performances (FAIL-CLOSED on missing isVisibleToStudent)
  for (const { p, offering, cgId } of performanceBackfills) {
    const setObj = {};
    const addedFields = [];
    if (!p.courseOffering && offering) { setObj.courseOffering = offering._id; addedFields.push('courseOffering'); }
    if (!p.classGroup && cgId) { setObj.classGroup = new mongoose.Types.ObjectId(cgId); addedFields.push('classGroup'); }
    if (p.isVisibleToStudent === undefined || p.isVisibleToStudent === null) {
      setObj.isVisibleToStudent = false;
      setObj.visibilityNeedsReview = true;
      addedFields.push('isVisibleToStudent', 'visibilityNeedsReview');
      report.performancesFlaggedHiddenForReview.push({
        _id: p._id.toString(),
        assessmentTitle: p.assessmentTitle,
        marks: `${p.marksObtained}/${p.maxMarks}`,
      });
    }
    if (addedFields.length > 0) {
      await Performance.updateOne({ _id: p._id }, { $set: setObj });
      auditEntries.push({ collection: 'performances', _id: p._id.toString(), addedFields });
      report.performancesMapped += 1;
    }
  }

  // 6. Backfill GradeCard.subjects[].subject (preserving snapshot strings)
  const gradeCards = await GradeCard.find().lean();
  for (const gc of gradeCards) {
    let changed = false;
    const nextSubjects = (gc.subjects || []).map((row) => {
      if (row.subject) return row;
      const sub = subByCode.get(row.subjectCode);
      if (sub) {
        changed = true;
        report.gradeCardSubjectsLinked += 1;
        return { ...row, subject: sub._id };
      }
      return row;
    });
    if (changed) {
      await GradeCard.updateOne({ _id: gc._id }, { $set: { subjects: nextSubjects } });
      auditEntries.push({ collection: 'gradecards', _id: gc._id.toString(), addedFields: ['subjects.subject'] });
    }
  }

  // Phase C: Create new indexes cleanly (without dropping existing indexes)
  const models = [
    User, CourseOffering, Assignment, Submission, Attendance,
    StudyMaterial, Performance, GradeCard, Complaint, Announcement, Notification,
  ];
  for (const M of models) {
    await M.createIndexes();
    report.indexesCreated.push(M.modelName);
  }

  const auditPath = path.join(reportDir, `migration_audit_${ts}.json`);
  const reportPath = path.join(reportDir, `migration_report_${ts}.json`);
  fs.writeFileSync(auditPath, JSON.stringify(auditEntries, null, 2), 'utf8');
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), 'utf8');

  console.log('Migration complete. Report:', reportPath);
  console.log(JSON.stringify(report, null, 2));

  await mongoose.disconnect();
}

if (require.main === module) {
  runMigration().catch((err) => {
    console.error('Migration failed:', err);
    process.exit(1);
  });
}

module.exports = { runMigration };
