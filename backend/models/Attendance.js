const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema(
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
      index: true,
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
    date: {
      type: Date,
      required: true,
      index: true,
    },
    academicDateKey: {
      type: String,
      default: null,
      trim: true,
    },
    sessionLabel: {
      type: String,
      default: 'Lecture 1',
      trim: true,
    },
    status: {
      type: String,
      enum: ['Present', 'Absent'],
      required: true,
    },
    markedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

attendanceSchema.index({ student: 1, subject: 1, date: 1, sessionLabel: 1 }, { unique: true });
attendanceSchema.index({ courseOffering: 1, academicDateKey: 1, sessionLabel: 1 });
attendanceSchema.index({ academicDateKey: 1, status: 1 });
attendanceSchema.index(
  { courseOffering: 1, student: 1, academicDateKey: 1, sessionLabel: 1 },
  {
    unique: true,
    partialFilterExpression: {
      courseOffering: { $type: 'objectId' },
      academicDateKey: { $type: 'string' },
    },
  }
);

module.exports = mongoose.model('Attendance', attendanceSchema);
