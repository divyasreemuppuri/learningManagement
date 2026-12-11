const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  questionText: {
    type: String,
    required: [true, 'Question text is required'],
    trim: true,
  },
  options: {
    type: [String],
    validate: {
      validator: (arr) => Array.isArray(arr) && arr.length >= 2 && arr.length <= 6,
      message: 'Each question must have between 2 and 6 answer options',
    },
  },
  correctAnswer: {
    type: Number,
    required: [true, 'Correct answer index is required'],
    min: [0, 'Correct answer index cannot be negative'],
  },
  marks: {
    type: Number,
    default: 1,
    min: [1, 'Marks must be at least 1'],
  },
});

const quizSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: [true, 'Course reference is required'],
    },
    section: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Section',
      default: null,
    },
    title: {
      type: String,
      required: [true, 'Quiz title is required'],
      trim: true,
      maxlength: [160, 'Quiz title cannot exceed 160 characters'],
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    duration: {
      type: Number,
      default: 15,
      min: [1, 'Quiz duration must be at least 1 minute'],
    },
    passingPercentage: {
      type: Number,
      default: 60,
      min: [0, 'Passing percentage cannot be negative'],
      max: [100, 'Passing percentage cannot exceed 100'],
    },
    maxAttempts: {
      type: Number,
      default: 3,
      min: [1, 'Maximum attempts must be at least 1'],
    },
    questions: {
      type: [questionSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length >= 1,
        message: 'A quiz must contain at least one question',
      },
    },
  },
  {
    timestamps: true,
  }
);

quizSchema.index({ course: 1 });

module.exports = mongoose.model('Quiz', quizSchema);
