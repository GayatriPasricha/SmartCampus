/**
 * Shared student authorization predicates for Assignments and StudyMaterials.
 * Enforced identically across listing, detail view, attachment download, and submission.
 * Rule: null NEVER grants cross-class access.
 */

function idStr(val) {
  if (!val) return null;
  return val._id ? val._id.toString() : val.toString();
}

function canStudentAccessAssignment(assignment, student, curriculumSubjectIds = []) {
  if (!assignment || assignment.deletedAt) return false;
  const studentClassId = idStr(student?.classGroup);
  if (!studentClassId) return false;

  const subjectId = idStr(assignment.subject);
  const inCurriculum = curriculumSubjectIds.some((sid) => idStr(sid) === subjectId);
  if (!inCurriculum) return false;

  const scope = assignment.visibilityScope || 'CLASS_ONLY';
  if (scope === 'SUBJECT_SHARED') {
    const eligible = Array.isArray(assignment.eligibleClassGroups)
      ? assignment.eligibleClassGroups.map(idStr)
      : [];
    return eligible.includes(studentClassId);
  }

  return idStr(assignment.classGroup) === studentClassId;
}

function canStudentAccessMaterial(material, student, curriculumSubjectIds = []) {
  if (!material || material.deletedAt) return false;
  const studentClassId = idStr(student?.classGroup);
  if (!studentClassId) return false;

  const subjectId = idStr(material.subject);
  const inCurriculum = curriculumSubjectIds.some((sid) => idStr(sid) === subjectId);
  if (!inCurriculum) return false;

  const scope = material.visibilityScope || 'CLASS_ONLY';
  if (scope === 'SUBJECT_SHARED') {
    const eligible = Array.isArray(material.eligibleClassGroups)
      ? material.eligibleClassGroups.map(idStr)
      : [];
    return eligible.includes(studentClassId);
  }

  return idStr(material.classGroup) === studentClassId;
}

module.exports = {
  idStr,
  canStudentAccessAssignment,
  canStudentAccessMaterial,
};
