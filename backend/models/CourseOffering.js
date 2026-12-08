const mongoose = require('mongoose');

// Maps a Subject to a specific ClassGroup and its assigned Faculty member.
// Keeps faculty assignment decoupled from the Subject definition so multiple
// classes can share a curriculum while having different faculty.
const courseOfferingSchema = new mongoose.Schema(
  {
    classGroup: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ClassGroup',
      required: true,
    },
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: true,
    },
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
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
    reassignmentRequired: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

courseOfferingSchema.index({ classGroup: 1, subject: 1, academicYear: 1 }, { unique: true });
courseOfferingSchema.index({ teacher: 1, isActive: 1 });

module.exports = mongoose.model('CourseOffering', courseOfferingSchema);
