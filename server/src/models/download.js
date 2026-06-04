import mongoose from 'mongoose';

const downloadSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    url: {
      type: String,
      required: true,
      trim: true,
    },
    filename: {
      type: String,
      required: true,
      trim: true,
    },
    internalFilename: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['waiting', 'pending', 'downloading', 'paused', 'completed', 'failed', 'cancelled'],
      default: 'waiting',
    },
    speed: {
      type: Number,
      default: 0,
    },
    timeRemaining: {
      type: Number,
      default: 0,
    },
    startedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    progress: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    resumable: {
      type: Boolean,
      default: true,
    },
    downloadedSize: {
      type: Number,
      default: 0,
    },
    fileSize: {
      type: Number,
      default: 0, // Stored in bytes
    },
    hiddenFromHistory: {
      type: Boolean,
      default: false,
    },
    quality: {
      type: String,
      default: 'best',
    },
    duration: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// Add compound indexes for faster sorting and filtering
downloadSchema.index({ userId: 1, createdAt: -1 });
downloadSchema.index({ userId: 1, status: 1 });
downloadSchema.index({ status: 1 });

const Download = mongoose.model('Download', downloadSchema);

export default Download;
