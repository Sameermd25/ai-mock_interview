import mongoose from 'mongoose';

const feedbackSchema = new mongoose.Schema(
  { score: Number, summary: String, strengths: [String], improvements: [String], sampleAnswer: String, followUp: String },
  { _id: false },
);

const questionSchema = new mongoose.Schema({
  text: { type: String, required: true },
  topic: String,
  answer: String,
  answeredAt: Date,
  // Set on follow-up questions: the id of the question they dig into.
  followUpOf: mongoose.Schema.Types.ObjectId,
  feedback: feedbackSchema,
});

const interviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    role: { type: String, required: true },
    level: { type: String, required: true },
    type: { type: String, required: true },
    jobDescription: String,
    fromResume: { type: Boolean, default: false },
    secondsPerQuestion: { type: Number, default: 0 },
    questions: [questionSchema],
    status: { type: String, enum: ['in-progress', 'completed'], default: 'in-progress' },
    report: { score: Number, verdict: String, summary: String, nextSteps: [String] },
    demo: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export default mongoose.model('Interview', interviewSchema);
