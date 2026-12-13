import mongoose from 'mongoose';

const jobApplicationSchema = new mongoose.Schema(
  {
    company: { type: String, required: true, trim: true },
    position: { type: String, required: true, trim: true },
    location: { type: String },
    status: {
      type: String,
      enum: ['Applied', 'Interview', 'Selected', 'Rejected'],
      default: 'Applied',
    },
    jobType: { type: String, enum: ['Full-time', 'Internship', 'Contract'] },
    salary: {
      type: Number,
      min: [0, 'Salary must be nonnegative.'],
    },
    jobUrl: {
      type: String,
      validate: {
        validator: (value) => value === undefined || value === '' || URL.canParse(value),
        message: 'Job URL must be valid.',
      },
    },
    appliedDate: { type: Date, default: Date.now },
    notes: { type: String },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true },
);

jobApplicationSchema.index({ user: 1, appliedDate: -1 });
jobApplicationSchema.index({ user: 1, status: 1, appliedDate: -1 });

const JobApplication = mongoose.model('JobApplication', jobApplicationSchema);

export default JobApplication;
