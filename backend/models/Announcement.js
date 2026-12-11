const mongoose = require('mongoose');

const announcementSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Announcement title is required'],
      trim: true,
      maxlength: [160, 'Announcement title cannot exceed 160 characters'],
    },
    message: {
      type: String,
      required: [true, 'Announcement message is required'],
      trim: true,
      maxlength: [2000, 'Announcement message cannot exceed 2000 characters'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    targetAudience: {
      type: String,
      enum: ['ALL', 'STUDENTS', 'INSTRUCTORS'],
      default: 'ALL',
    },
  },
  {
    timestamps: true,
  }
);

announcementSchema.index({ targetAudience: 1, createdAt: -1 });

module.exports = mongoose.model('Announcement', announcementSchema);
