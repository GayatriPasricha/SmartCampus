const mongoose = require('mongoose');

const assignmentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Assignment title is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
    },
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: true,
    },
    courseOffering: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CourseOffering',
      default: null,
    },
    classGroup: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ClassGroup',
      default: null,
    },
    visibilityScope: {
      type: String,
      enum: ['CLASS_ONLY', 'SUBJECT_SHARED'],
      default: 'CLASS_ONLY',
    },
    eligibleClassGroups: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'ClassGroup' }],
      default: [],
    },
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    deadline: {
      type: Date,
      required: [true, 'Submission deadline is required'],
    },
    maxMarks: {
      type: Number,
      default: 20,
      min: 1,
    },
    attachmentUrl: {
      type: String,
      default: null,
    },
    attachmentName: {
      type: String,
      default: null,
    },
    allowedFileTypes: {
      type: [String],
      default: ['pdf', 'doc', 'docx', 'zip', 'txt'],
    },
    maxFileSizeMb: {
      type: Number,
      default: 5,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

assignmentSchema.index({ courseOffering: 1, deadline: -1 });
assignmentSchema.index({ classGroup: 1, subject: 1, deadline: -1 });
assignmentSchema.index({ teacher: 1, deadline: -1 });

module.exports = mongoose.model('Assignment', assignmentSchema);
