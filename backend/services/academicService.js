const Subject = require('../models/Subject');
const ClassGroup = require('../models/ClassGroup');
const CourseOffering = require('../models/CourseOffering');

/**
 * Resolves the subjects and assigned faculty for a logged-in student
 * dynamically based on their ClassGroup, Semester, and Specialization.
 */
async function getStudentCurriculum(user) {
  let classGroup = null;

  if (user.classGroup) {
    classGroup = await ClassGroup.findById(user.classGroup).populate('specialization');
  }

  const semester = classGroup?.semester || user.semester;
  const specializationId = classGroup?.specialization?._id || user.specialization;

  if (!semester || !specializationId) {
    return { classGroup, subjects: [], subjectIds: [] };
  }

  const subjects = await Subject.find({
    semester,
    specialization: specializationId,
  }).sort({ code: 1 });

  let offeringMap = new Map();
  if (classGroup) {
    const offerings = await CourseOffering.find({
      classGroup: classGroup._id,
      academicYear: classGroup.academicYear,
    }).populate('teacher', 'name email');

    offeringMap = new Map(
      offerings.map((o) => [o.subject.toString(), o.teacher])
    );
  }

  const enrichedSubjects = subjects.map((s) => ({
    ...s.toObject(),
    teacher: offeringMap.get(s._id.toString()) || null,
  }));

  return {
    classGroup,
    subjects: enrichedSubjects,
    subjectIds: subjects.map((s) => s._id),
  };
}

module.exports = { getStudentCurriculum };
