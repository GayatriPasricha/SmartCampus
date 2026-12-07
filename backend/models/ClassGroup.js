const mongoose = require('mongoose');

const classGroupSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    semester: {
      type: Number,
      required: true,
      min: 1,
      max: 8,
    },
    specialization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Specialization',
      required: true,
    },
    academicYear: {
      type: String,
      required: true,
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

classGroupSchema.index(
  { name: 1, semester: 1, specialization: 1, academicYear: 1 },
  { unique: true }
);

module.exports = mongoose.model('ClassGroup', classGroupSchema);
