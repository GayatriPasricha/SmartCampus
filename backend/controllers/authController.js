const jwt = require('jsonwebtoken');
const User = require('../models/User');
require('../models/ClassGroup');
require('../models/Specialization');

const generateToken = (user) => {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || '7d' }
  );
};

// POST /api/auth/login
// Supports login via registered email OR assigned roll number
const login = async (req, res, next) => {
  try {
    const rawId = (req.body.loginId || req.body.email || '').trim();
    const { password } = req.body;

    if (!rawId || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide your email or roll number and password.',
      });
    }

    const user = await User.findOne({
      $or: [
        { email: rawId.toLowerCase() },
        { rollNumber: rawId.toUpperCase() },
        { facultyId: rawId.toUpperCase() },
      ],
    })
      .select('+password')
      .populate({
        path: 'classGroup',
        select: 'name semester academicYear specialization',
        populate: { path: 'specialization', select: 'code name' },
      })
      .populate('specialization', 'code name');

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials. Please check your login ID and password.',
      });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials. Please check your login ID and password.',
      });
    }

    const token = generateToken(user);

    res.status(200).json({
      success: true,
      message: 'Signed in successfully.',
      token,
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        rollNumber: user.rollNumber,
        facultyId: user.facultyId,
        department: user.department,
        role: user.role,
        semester: user.semester,
        classGroup: user.classGroup,
        specialization: user.specialization,
        className: user.className,
        section: user.section,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/change-password
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'All password fields are required.',
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long.',
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'New password and confirmation do not match.',
      });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        success: false,
        message: 'New password must be different from your current password.',
      });
    }

    const user = await User.findById(req.user._id).select('+password');
    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect.',
      });
    }

    user.password = newPassword;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Password updated successfully.',
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/auth/me
const getMe = async (req, res) => {
  res.status(200).json({
    success: true,
    data: req.user,
  });
};

module.exports = { login, changePassword, getMe };
