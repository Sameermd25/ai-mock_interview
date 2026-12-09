// End-to-end API test. Needs MongoDB running; it uses (and then drops) its own database.
// The AI is replaced by a small local stand-in, so no API key or internet is needed.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

let fetchRaw, api, appServer, fakeLlm, mongoose;
let reply = () => ({});
let busy = () => false;
let silent = () => false;

const listen = (server) => new Promise((r) => server.listen(0, () => r(server.address().port)));

before(async () => {
  fakeLlm = http.createServer((req, res) => {
    let raw = '';
    req.on('data', (c) => (raw += c));
    req.on('end', () => {
      const { model, messages } = JSON.parse(raw);
      const system = messages[0].content;
      if (silent(model)) return; // never answer
      if (busy(model)) {
        res.statusCode = 503;
        return res.end('{}');
      }
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(reply(system)) } }] }));
    });
  });
  const llmPort = await listen(fakeLlm);

  Object.assign(process.env, {
    JWT_SECRET: 'test_secret_that_is_long_enough_123456',
    LLM_PROVIDER: 'groq',
    LLM_TIMEOUT_MS: '500',
    LLM_API_KEY: 'test-key',
    LLM_BASE_URL: `http://127.0.0.1:${llmPort}`,
  });
  const { createApp } = await import('../src/app.js');
  mongoose = (await import('mongoose')).default;
  await mongoose.connect(process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/ai_mock_interview_test');
  await mongoose.connection.dropDatabase();

  appServer = http.createServer(createApp());
  const base = `http://127.0.0.1:${await listen(appServer)}/api`;
  fetchRaw = (path, data, token) =>
    fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/pdf', Authorization: `Bearer ${token}` }, body: data });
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
  fakeLlm.closeAllConnections();
  fakeLlm.close();
});

const good = (system) => {
  if (system.includes('experienced interviewer'))
    return { questions: [1, 2, 3].map((n) => ({ text: `Question ${n}?`, topic: 'Node' })) };
  if (system.includes('Score the answer'))
    return { score: 8, summary: 'Good.', strengths: ['Clear'], improvements: ['Depth'], sampleAnswer: 'Sample.', followUp: 'Why that index?' };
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

test('an overloaded model falls back to the backup, and a full outage says "busy"', async () => {
  const { body } = await api('POST', '/auth/register', { name: 'Isha', email: 'isha@example.com', password: 'password123' });
  const setup = { role: 'Tester', level: 'Junior', type: 'HR', count: 3 };
  reply = good;

  busy = (model) => model === 'openai/gpt-oss-120b';
  assert.equal((await api('POST', '/interviews', setup, body.token)).status, 201);

  busy = () => true;
  const down = await api('POST', '/interviews', setup, body.token);
  assert.equal(down.status, 503);
  assert.match(down.body.message, /busy/);
  busy = () => false;
});

test('a model that never replies is replaced by the backup', async () => {
  const { body } = await api('POST', '/auth/register', { name: 'Om', email: 'om@example.com', password: 'password123' });
  reply = good;
  silent = (model) => model === 'openai/gpt-oss-120b';
  const res = await api('POST', '/interviews', { role: 'Tester', level: 'Junior', type: 'HR', count: 3 }, body.token);
  assert.equal(res.status, 201);
  silent = () => false;
});

test('follow-ups, timer setting and resume upload', async () => {
  const { body } = await api('POST', '/auth/register', { name: 'Dev', email: 'dev@example.com', password: 'password123' });
  const t = body.token;
  reply = good;
  const setup = { role: 'Tester', level: 'Junior', type: 'HR', count: 3, secondsPerQuestion: 120, resume: 'Built a chat app.' };
  assert.equal((await api('POST', '/interviews', { ...setup, secondsPerQuestion: 7 }, t)).status, 400);
  const { interview } = (await api('POST', '/interviews', setup, t)).body;
  assert.equal(interview.secondsPerQuestion, 120);
  assert.equal(interview.fromResume, true);

  const base = `/interviews/${interview._id}/questions/${interview.questions[0]._id}`;
  assert.equal((await api('POST', `${base}/follow-up`, undefined, t)).status, 400);
  await api('POST', `${base}/answer`, { answer: 'An answer.' }, t);
  await api('POST', `${base}/follow-up`, undefined, t);
  const again = (await api('POST', `${base}/follow-up`, undefined, t)).body.interview;
  assert.equal(again.questions.length, 4);
  assert.equal(again.questions[1].text, 'Why that index?');
  const list = (await api('GET', '/interviews', undefined, t)).body.interviews;
  assert.equal(list[0].results[0].score, 8);

  const bad = await fetchRaw('/interviews/resume-text', Buffer.from('not a pdf'), t);
  assert.equal(bad.status, 400);
  const ok = await fetchRaw('/interviews/resume-text', pdf('Projects: chat app built with React. Contact asha@example.com or +91 98765 43210'), t);
  assert.equal(ok.status, 200);
  const { text } = await ok.json();
  assert.match(text, /chat app/);
  assert.doesNotMatch(text, /asha@|98765/);
});

// A minimal one-page PDF containing one line of text.
function pdf(line) {
  const stream = `BT /F1 10 Tf 20 100 Td (${line}) Tj ET`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 200] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let out = '%PDF-1.4\n';
  const offsets = objects.map((o, i) => {
    const at = out.length;
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
    return at;
  });
  const xref = out.length;
  out += `xref\n0 6\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
  return Buffer.from(`${out}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
}
