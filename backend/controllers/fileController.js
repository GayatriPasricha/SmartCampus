const fs = require('fs');
const path = require('path');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const StudyMaterial = require('../models/StudyMaterial');
const { ROLES } = require('../models/User');
const { getStudentCurriculum } = require('../services/academicService');
const {
  idStr,
  canStudentAccessAssignment,
  canStudentAccessMaterial,
} = require('../utils/accessControl');

const UPLOADS_ROOT = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : path.resolve(__dirname, '..', 'uploads');

function streamStoredFile(res, folderName, storedUrl, downloadName) {
  if (!storedUrl) {
    return res.status(404).json({ success: false, message: 'No file attached to this record.' });
  }
  const safeFile = path.basename(storedUrl);
  const fullPath = path.join(UPLOADS_ROOT, folderName, safeFile);
  if (!fs.existsSync(fullPath)) {
    return res.status(404).json({ success: false, message: 'Stored file not found on server.' });
  }
  return res.download(fullPath, downloadName || safeFile);
}

// GET /api/files/submissions/:submissionId
const downloadSubmissionFile = async (req, res, next) => {
  try {
    const submission = await Submission.findById(req.params.submissionId).populate(
      'assignment',
      'teacher'
    );
    if (!submission) {
      return res.status(404).json({ success: false, message: 'Submission not found.' });
    }

    const uid = idStr(req.user._id);
    const isAdmin = req.user.role === ROLES.ADMIN;
    const isOwnerStudent =
      req.user.role === ROLES.STUDENT && idStr(submission.student) === uid;
    const isAssignmentTeacher =
      req.user.role === ROLES.TEACHER && idStr(submission.assignment?.teacher) === uid;

    if (!isAdmin && !isOwnerStudent && !isAssignmentTeacher) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You are not authorized to download this submission.',
      });
    }

    return streamStoredFile(res, 'submissions', submission.fileUrl, submission.fileName);
  } catch (error) {
    next(error);
  }
};

// GET /api/files/assignments/:assignmentId
const downloadAssignmentAttachment = async (req, res, next) => {
  try {
    const assignment = await Assignment.findById(req.params.assignmentId);
    if (!assignment || assignment.deletedAt) {
      return res.status(404).json({ success: false, message: 'Assignment not found.' });
    }

    const uid = idStr(req.user._id);
    let allowed = false;
    if (req.user.role === ROLES.ADMIN) {
      allowed = true;
    } else if (req.user.role === ROLES.TEACHER) {
      allowed = idStr(assignment.teacher) === uid;
    } else if (req.user.role === ROLES.STUDENT) {
      const { subjectIds } = await getStudentCurriculum(req.user);
      allowed = canStudentAccessAssignment(assignment, req.user, subjectIds);
    }

    if (!allowed) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You are not authorized to download this attachment.',
      });
    }

    return streamStoredFile(
      res,
      'resources',
      assignment.attachmentUrl,
      assignment.attachmentName
    );
  } catch (error) {
    next(error);
  }
};

// GET /api/files/materials/:materialId
const downloadStudyMaterialFile = async (req, res, next) => {
  try {
    const material = await StudyMaterial.findById(req.params.materialId);
    if (!material || material.deletedAt) {
      return res.status(404).json({ success: false, message: 'Study material not found.' });
    }

    const uid = idStr(req.user._id);
    let allowed = false;
    if (req.user.role === ROLES.ADMIN) {
      allowed = true;
    } else if (req.user.role === ROLES.TEACHER) {
      allowed = idStr(material.uploadedBy) === uid;
    } else if (req.user.role === ROLES.STUDENT) {
      const { subjectIds } = await getStudentCurriculum(req.user);
      allowed = canStudentAccessMaterial(material, req.user, subjectIds);
    }

    if (!allowed) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You are not authorized to download this material.',
      });
    }

    return streamStoredFile(res, 'resources', material.fileUrl, material.fileName);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  downloadSubmissionFile,
  downloadAssignmentAttachment,
  downloadStudyMaterialFile,
};
