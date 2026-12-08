// End-to-end API test. Needs MongoDB running; it uses (and then drops) its own database.
// The AI is replaced by a small local stand-in, so no API key or internet is needed.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

let api, appServer, fakeLlm, mongoose;
let reply = () => ({});

const listen = (server) => new Promise((r) => server.listen(0, () => r(server.address().port)));

before(async () => {
  fakeLlm = http.createServer((req, res) => {
    let raw = '';
    req.on('data', (c) => (raw += c));
    req.on('end', () => {
      const system = JSON.parse(raw).messages[0].content;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(reply(system)) } }] }));
    });
  });
  const llmPort = await listen(fakeLlm);

  Object.assign(process.env, {
    JWT_SECRET: 'test_secret_that_is_long_enough_123456',
    LLM_PROVIDER: 'groq',
    LLM_API_KEY: 'test-key',
    LLM_BASE_URL: `http://127.0.0.1:${llmPort}`,
  });
  const { createApp } = await import('../src/app.js');
  mongoose = (await import('mongoose')).default;
  await mongoose.connect(process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/ai_mock_interview_test');
  await mongoose.connection.dropDatabase();

  appServer = http.createServer(createApp());
  const base = `http://127.0.0.1:${await listen(appServer)}/api`;
  api = async (method, path, body, token) => {
    const res = await fetch(base + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
      body: body && JSON.stringify(body),
    });
    return { status: res.status, body: res.status === 204 ? null : await res.json() };
  };
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  appServer.close();
  fakeLlm.close();
});

const good = (system) => {
  if (system.includes('experienced interviewer'))
    return { questions: [1, 2, 3].map((n) => ({ text: `Question ${n}?`, topic: 'Node' })) };
  if (system.includes('Score the answer'))
    return { score: 8, summary: 'Good.', strengths: ['Clear'], improvements: ['Depth'], sampleAnswer: 'Sample.' };
  return { summary: 'Solid.', nextSteps: ['A', 'B', 'C'] };
};

test('register, run a full interview, and keep users apart', async () => {
  const account = { name: 'Asha', email: 'asha@example.com', password: 'password123' };
  const reg = await api('POST', '/auth/register', account);
  assert.equal(reg.status, 201);
  assert.equal(reg.body.user.passwordHash, undefined);
  assert.equal((await api('POST', '/auth/register', account)).status, 409);
  assert.equal((await api('POST', '/auth/login', { ...account, password: 'wrongpass1' })).status, 401);
  assert.equal((await api('POST', '/auth/login', { email: { $ne: null }, password: 'x' })).status, 401);
  assert.equal((await api('GET', '/interviews')).status, 401);

  const t = reg.body.token;
  reply = good;
  const setup = { role: 'MERN Developer', level: 'Fresher', type: 'Technical', count: 3 };
  assert.equal((await api('POST', '/interviews', { ...setup, count: 99 }, t)).status, 400);
  const made = await api('POST', '/interviews', setup, t);
  assert.equal(made.status, 201);
  const { _id: id, questions } = made.body.interview;
  assert.equal(questions.length, 3);

  assert.equal((await api('POST', `/interviews/${id}/finish`, undefined, t)).status, 400);
  const url = `/interviews/${id}/questions/${questions[0]._id}/answer`;
  assert.equal((await api('POST', url, { answer: '  ' }, t)).status, 400);
  const answered = await api('POST', url, { answer: 'Use an index.' }, t);
  assert.equal(answered.body.interview.questions[0].feedback.score, 8);
  assert.equal((await api('POST', url, { answer: 'Again' }, t)).status, 409);

  const other = await api('POST', '/auth/register', { ...account, email: 'ravi@example.com' });
  assert.equal((await api('GET', `/interviews/${id}`, undefined, other.body.token)).status, 404);
  assert.equal((await api('DELETE', `/interviews/${id}`, undefined, other.body.token)).status, 404);

  const done = await api('POST', `/interviews/${id}/finish`, undefined, t);
  // One 8/10 answer and two skipped questions.
  assert.equal(done.body.interview.report.score, 27);
  assert.equal(done.body.interview.status, 'completed');
  assert.equal((await api('GET', '/interviews', undefined, t)).body.interviews[0].score, 27);
  assert.equal((await api('DELETE', `/interviews/${id}`, undefined, t)).status, 204);
});

test('a badly shaped AI reply gives a clear error and saves nothing', async () => {
  const { body } = await api('POST', '/auth/register', { name: 'Neel', email: 'neel@example.com', password: 'password123' });
  reply = () => ({ nonsense: true });
  const res = await api('POST', '/interviews', { role: 'Tester', level: 'Junior', type: 'HR', count: 3 }, body.token);
  assert.equal(res.status, 502);
  assert.equal((await api('GET', '/interviews', undefined, body.token)).body.interviews.length, 0);
});
