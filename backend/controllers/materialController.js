const StudyMaterial = require('../models/StudyMaterial');
const { getStudentCurriculum } = require('../services/academicService');
const { idStr, canStudentAccessMaterial } = require('../utils/accessControl');

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// GET /api/materials
const getMaterials = async (req, res, next) => {
  try {
    const { subject, type, search } = req.query;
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

    if (typeof type === 'string' && type.trim()) filter.type = type.trim().toUpperCase();
    if (typeof search === 'string' && search.trim()) {
      const q = escapeRegex(search.trim());
      filter.$and.push({
        $or: [
          { title: { $regex: q, $options: 'i' } },
          { description: { $regex: q, $options: 'i' } },
        ],
      });
    }

    const materials = await StudyMaterial.find(filter)
      .populate('subject', 'name code accentColor')
      .populate('uploadedBy', 'name')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: materials.length,
      data: materials,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/materials/:id
const getMaterialById = async (req, res, next) => {
  try {
    const material = await StudyMaterial.findById(req.params.id)
      .populate('subject', 'name code accentColor')
      .populate('uploadedBy', 'name');

    if (!material || material.deletedAt) {
      return res.status(404).json({
        success: false,
        message: 'Study material not found.',
      });
    }

    const { subjectIds } = await getStudentCurriculum(req.user);
    if (!canStudentAccessMaterial(material, req.user, subjectIds)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. This study material does not belong to your class.',
      });
    }

    res.status(200).json({
      success: true,
      data: material,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getMaterials, getMaterialById };
