const mongoose = require('mongoose');

const lessonSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: [true, 'Course reference is required'],
    },
    section: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Section',
      required: [true, 'Section reference is required'],
    },
    title: {
      type: String,
      required: [true, 'Lesson title is required'],
      trim: true,
      maxlength: [160, 'Lesson title cannot exceed 160 characters'],
    },
    content: {
      type: String,
      default: '',
    },
    videoUrl: {
      type: String,
      default: '',
      trim: true,
    },
    resourceUrl: {
      type: String,
      default: '',
      trim: true,
    },
    duration: {
      type: Number,
      default: 0,
      min: [0, 'Lesson duration cannot be negative'],
    },
    order: {
      type: Number,
      required: true,
      min: [1, 'Lesson order must be at least 1'],
    },
  },
  {
    timestamps: true,
  }
);

lessonSchema.index({ section: 1, order: 1 });
lessonSchema.index({ course: 1 });

module.exports = mongoose.model('Lesson', lessonSchema);
