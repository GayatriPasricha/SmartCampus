const Complaint = require('../models/Complaint');

const VALID_CATEGORIES = ['Academic', 'Infrastructure', 'Technical', 'Classroom', 'Other'];

// GET /api/complaints/my
const getMyComplaints = async (req, res, next) => {
  try {
    const filter = { student: req.user._id };
    if (req.query.status) filter.status = req.query.status;
    if (req.query.category) filter.category = req.query.category;

    const complaints = await Complaint.find(filter).sort({ createdAt: -1 });

    const summary = {
      total: complaints.length,
      pending: complaints.filter((c) => c.status === 'Pending').length,
      inProgress: complaints.filter((c) => c.status === 'In Progress').length,
      resolved: complaints.filter((c) => c.status === 'Resolved').length,
    };

    res.status(200).json({
      success: true,
      summary,
      data: complaints,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/complaints
const createComplaint = async (req, res, next) => {
  try {
    const { title, category, description } = req.body;

    if (!title || !category || !description) {
      return res.status(400).json({
        success: false,
        message: 'Title, category, and description are required.',
      });
    }

    if (!VALID_CATEGORIES.includes(category)) {
      return res.status(400).json({
        success: false,
        message: `Invalid category. Choose one of: ${VALID_CATEGORIES.join(', ')}`,
      });
    }

    const complaint = await Complaint.create({
      title: title.trim(),
      category,
      description: description.trim(),
      student: req.user._id,
      status: 'Pending',
      statusHistory: [
        {
          status: 'Pending',
          note: 'Complaint submitted by student.',
          updatedAt: new Date(),
        },
      ],
    });

    res.status(201).json({
      success: true,
      message: 'Complaint submitted successfully.',
      data: complaint,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/complaints/:id
const getComplaintById = async (req, res, next) => {
  try {
    const complaint = await Complaint.findById(req.params.id);

    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found.',
      });
    }

    // Enforce strict ownership
    if (complaint.student.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to view this complaint.',
      });
    }

    res.status(200).json({
      success: true,
      data: complaint,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getMyComplaints, createComplaint, getComplaintById };
