const mongoose = require('mongoose');

const studyMaterialSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Material title is required'],
      trim: true,
    },
    description: {
      type: String,
      default: '',
    },
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: true,
    },
    classGroup: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ClassGroup',
      default: null,
    },
    courseOffering: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CourseOffering',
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
    deletedAt: {
      type: Date,
      default: null,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: ['PDF', 'PPT', 'LINK'],
      required: true,
    },
    fileUrl: {
      type: String,
      default: null,
    },
    externalUrl: {
      type: String,
      default: null,
    },
    fileName: {
      type: String,
      default: null,
    },
    fileSizeLabel: {
      type: String,
      default: null,
    },
  },
  { timestamps: true }
);

studyMaterialSchema.index({ subject: 1, classGroup: 1, createdAt: -1 });
studyMaterialSchema.index({ uploadedBy: 1, createdAt: -1 });

module.exports = mongoose.model('StudyMaterial', studyMaterialSchema);
