const mongoose = require('mongoose');

const performanceSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: true,
    },
    assessmentTitle: {
      type: String,
      required: true,
      trim: true,
    },
    assessmentType: {
      type: String,
      trim: true,
      default: 'Quiz',
    },
    marksObtained: {
      type: Number,
      required: true,
      min: 0,
    },
    maxMarks: {
      type: Number,
      required: true,
      min: 1,
    },
    date: {
      type: Date,
      default: Date.now,
    },
    feedback: {
      type: String,
      default: '',
    },
    gradedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    classGroup: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ClassGroup',
      default: null,
    },
    isVisibleToStudent: {
      type: Boolean,
      default: true,
    },
    source: {
      type: String,
      enum: ['TEACHER', 'ADMIN'],
      default: 'TEACHER',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Performance', performanceSchema);
