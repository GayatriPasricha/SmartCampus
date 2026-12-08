const mongoose = require('mongoose');

const subjectGradeSchema = new mongoose.Schema(
  {
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      default: null,
    },
    subjectCode: { type: String, required: true, trim: true },
    subjectName: { type: String, required: true, trim: true },
    credits: { type: Number, required: true, min: 1 },
    grade: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const gradeCardSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    semester: {
      type: Number,
      required: true,
      min: 1,
      max: 8,
    },
    academicYear: {
      type: String,
      default: '',
    },
    sgpa: {
      type: Number,
      required: true,
      min: 0,
      max: 10,
    },
    cgpa: {
      type: Number,
      required: true,
      min: 0,
      max: 10,
    },
    subjects: {
      type: [subjectGradeSchema],
      default: [],
    },
  },
  { timestamps: true }
);

gradeCardSchema.index({ student: 1, semester: 1 }, { unique: true });

module.exports = mongoose.model('GradeCard', gradeCardSchema);
