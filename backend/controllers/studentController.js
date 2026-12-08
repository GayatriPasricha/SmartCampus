const Notification = require('../models/Notification');
const User = require('../models/User');
require('../models/ClassGroup');
require('../models/Specialization');

// GET /api/students/me
const getStudentProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id)
      .select('-password')
      .populate({
        path: 'classGroup',
        select: 'name semester academicYear specialization',
        populate: { path: 'specialization', select: 'code name' },
      })
      .populate('specialization', 'code name');

    res.status(200).json({
      success: true,
      data: {
        _id: user._id,
        name: user.name,
        rollNumber: user.rollNumber,
        email: user.email,
        semester: user.semester,
        classGroup: user.classGroup,
        specialization: user.specialization,
        className: user.className,
        section: user.section,
        role: user.role,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/students/notifications
const getMyNotifications = async (req, res, next) => {
  try {
    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ user: req.user._id })
        .sort({ createdAt: -1 })
        .limit(15),
      Notification.countDocuments({ user: req.user._id, isRead: false }),
    ]);

    res.status(200).json({
      success: true,
      unreadCount,
      data: notifications,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/students/notifications/:id/read
const markNotificationRead = async (req, res, next) => {
  try {
    const notif = await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { isRead: true },
      { new: true }
    );
    if (!notif) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }
    res.status(200).json({ success: true, data: notif });
  } catch (error) {
    next(error);
  }
};

module.exports = { getStudentProfile, getMyNotifications, markNotificationRead };
