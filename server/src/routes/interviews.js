import { Router } from 'express';
import mongoose from 'mongoose';
import rateLimit from 'express-rate-limit';
import Interview from '../models/Interview.js';
import { requireAuth } from '../middleware/auth.js';
import { env } from '../config/env.js';
import { evaluateAnswer, generateQuestions, writeReport } from '../services/interviewer.js';
import { HttpError } from '../utils/httpError.js';

const router = Router();
router.use(requireAuth);

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  keyGenerator: (req) => req.userId,
  message: { message: 'You are going too fast. Wait a minute and try again.' },
});

const LEVELS = ['Fresher', 'Junior', 'Mid-level', 'Senior'];
const TYPES = ['Technical', 'Behavioral', 'HR', 'Mixed'];
const str = (v) => (typeof v === 'string' ? v.trim() : '');

// Every lookup is scoped to the signed-in user.
async function findOwn(req) {
  const { id } = req.params;
  const doc = mongoose.isValidObjectId(id) ? await Interview.findOne({ _id: id, user: req.userId }) : null;
  if (!doc) throw new HttpError(404, 'Interview not found.');
  return doc;
}

router.get('/', async (req, res) => {
  const interviews = await Interview.find({ user: req.userId }).sort({ createdAt: -1 }).limit(100).lean();
  res.json({
    interviews: interviews.map((i) => ({
      _id: i._id,
      role: i.role,
      level: i.level,
      type: i.type,
      status: i.status,
      createdAt: i.createdAt,
      score: i.report?.score ?? null,
      total: i.questions.length,
      answered: i.questions.filter((q) => q.feedback).length,
    })),
  });
});

router.post('/', aiLimiter, async (req, res) => {
  const role = str(req.body?.role);
  const level = str(req.body?.level);
  const type = str(req.body?.type);
  const jobDescription = str(req.body?.jobDescription);
  const count = Number(req.body?.count);

  if (role.length < 2 || role.length > 80) throw new HttpError(400, 'Enter a job role (2 to 80 characters).');
  if (!LEVELS.includes(level)) throw new HttpError(400, 'Choose an experience level.');
  if (!TYPES.includes(type)) throw new HttpError(400, 'Choose an interview type.');
  if (!Number.isInteger(count) || count < 3 || count > 10) throw new HttpError(400, 'Choose 3 to 10 questions.');
  if (jobDescription.length > 4000) throw new HttpError(400, 'Keep the job description under 4000 characters.');

  const questions = await generateQuestions({ role, level, type, count, jobDescription });
  const interview = await Interview.create({
    user: req.userId, role, level, type, jobDescription, questions, demo: env.llm.demo,
  });
  res.status(201).json({ interview });
});

router.get('/:id', async (req, res) => {
  res.json({ interview: await findOwn(req) });
});

router.post('/:id/questions/:questionId/answer', aiLimiter, async (req, res) => {
  const interview = await findOwn(req);
  if (interview.status === 'completed') throw new HttpError(409, 'This interview is already finished.');
  const question = interview.questions.id(req.params.questionId);
  if (!question) throw new HttpError(404, 'Question not found.');
  if (question.feedback) throw new HttpError(409, 'You already answered this question.');

  const answer = str(req.body?.answer);
  if (!answer) throw new HttpError(400, 'Write an answer first.');
  if (answer.length > 5000) throw new HttpError(400, 'Keep your answer under 5000 characters.');

  question.feedback = await evaluateAnswer({
    role: interview.role, level: interview.level, question: question.text, answer,
  });
  question.answer = answer;
  await interview.save();
  res.json({ interview });
});

router.post('/:id/finish', aiLimiter, async (req, res) => {
  const interview = await findOwn(req);
  if (interview.status !== 'completed') {
    if (!interview.questions.some((q) => q.feedback)) {
      throw new HttpError(400, 'Answer at least one question before finishing.');
    }
    interview.report = await writeReport(interview);
    interview.status = 'completed';
    await interview.save();
  }
  res.json({ interview });
});

router.delete('/:id', async (req, res) => {
  const interview = await findOwn(req);
  await interview.deleteOne();
  res.status(204).end();
});

export default router;
