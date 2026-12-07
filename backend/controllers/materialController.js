const StudyMaterial = require('../models/StudyMaterial');
const { getStudentCurriculum } = require('../services/academicService');

// GET /api/materials
const getMaterials = async (req, res, next) => {
  try {
    const { subject, type, search } = req.query;
    const { subjectIds } = await getStudentCurriculum(req.user);
    const filter = {
      subject: subject ? subject : { $in: subjectIds },
      $and: [
        {
          $or: [
            { classGroup: req.user.classGroup || null },
            { classGroup: null },
          ],
        },
      ],
    };

    if (type) filter.type = type.toUpperCase();
    if (search) {
      filter.$and.push({
        $or: [
          { title: { $regex: search.trim(), $options: 'i' } },
          { description: { $regex: search.trim(), $options: 'i' } },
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

    if (!material) {
      return res.status(404).json({
        success: false,
        message: 'Study material not found.',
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
