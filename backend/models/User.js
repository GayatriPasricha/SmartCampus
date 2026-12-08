const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const ROLES = {
  STUDENT: 'STUDENT',
  TEACHER: 'TEACHER',
  ADMIN: 'ADMIN',
};

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    rollNumber: {
      type: String,
      unique: true,
      sparse: true,
      uppercase: true,
      trim: true,
    },
    facultyId: {
      type: String,
      unique: true,
      sparse: true,
      uppercase: true,
      trim: true,
    },
    department: {
      type: String,
      trim: true,
      default: 'Department of Computer Science',
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      select: false,
    },
    role: {
      type: String,
      enum: Object.values(ROLES),
      default: ROLES.STUDENT,
      immutable: true,
    },
    classGroup: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ClassGroup',
      default: null,
    },
    specialization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Specialization',
      default: null,
    },
    semester: {
      type: Number,
      default: null,
    },
    cgpa: {
      type: Number,
      min: 0,
      max: 10,
      default: null,
    },
    className: {
      type: String,
      trim: true,
      default: '',
    },
    section: {
      type: String,
      trim: true,
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    enrollmentHistory: {
      type: [
        new mongoose.Schema(
          {
            classGroup: {
              type: mongoose.Schema.Types.ObjectId,
              ref: 'ClassGroup',
              required: true,
            },
            semester: { type: Number, required: true, min: 1, max: 8 },
            academicYear: { type: String, default: '' },
            specialization: {
              type: mongoose.Schema.Types.ObjectId,
              ref: 'Specialization',
              default: null,
            },
            status: {
              type: String,
              enum: ['ACTIVE', 'TRANSFERRED', 'COMPLETED'],
              default: 'ACTIVE',
            },
            startedAt: { type: Date, default: Date.now },
            endedAt: { type: Date, default: null },
            changedBy: {
              type: mongoose.Schema.Types.ObjectId,
              ref: 'User',
              default: null,
            },
            reason: { type: String, default: '' },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

userSchema.index({ role: 1, classGroup: 1, isActive: 1 });

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
module.exports.ROLES = ROLES;
