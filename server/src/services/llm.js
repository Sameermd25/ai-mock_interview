import { env } from '../config/env.js';
import { HttpError } from '../utils/httpError.js';

/** Pull the JSON object out of a model reply, even if it is wrapped in a code fence. */
export function parseJson(text) {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end <= start) throw new Error('No JSON object in model reply');
  return JSON.parse(text.slice(start, end + 1));
}

// Used when the main model is overloaded. Override with LLM_FALLBACK_MODEL in .env.
const FALLBACKS = { gemini: 'gemini-3.5-flash-lite', groq: 'openai/gpt-oss-20b' };
const BUSY = [500, 502, 503, 504];
const TIMEOUT_MS = Number(process.env.LLM_TIMEOUT_MS) || 30_000;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function send({ baseUrl, apiKey, model }, system, user, timeout) {
  return fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
      response_format: { type: 'json_object' },
    }),
    signal: AbortSignal.timeout(timeout),
  });
}

// Models to try, in order. Setting GROQ_API_KEY adds a second provider after Gemini.
function targets() {
  const { baseUrl, apiKey, model, provider } = env.llm;
  const fallback = process.env.LLM_FALLBACK_MODEL || FALLBACKS[provider];
  const main = { baseUrl, apiKey, model };
  const list = [main, { ...main, delay: 2000 }, { ...main, model: fallback, delay: 1000 }];

  if (provider !== 'groq' && process.env.GROQ_API_KEY) {
    list.push({
      baseUrl: process.env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1',
      apiKey: process.env.GROQ_API_KEY,
      model: 'openai/gpt-oss-120b',
    });
  }
  return list;
}

async function requestCompletion(system, user) {
  const skip = new Set(); // models that timed out or hit their rate limit
  let res = null;

  for (const [index, target] of targets().entries()) {
    const { model, delay = 0 } = target;
    if (skip.has(model)) continue;
    await wait(delay);
    try {
      res = await send(target, system, user, index < 2 ? TIMEOUT_MS : 60_000);
      if (res.ok) {
        const data = await res.json();
        return data.choices?.[0]?.message?.content ?? '';
      }
    } catch (err) {
      res = null;
      if (err.name === 'TimeoutError') skip.add(model);
      console.error(`LLM request to ${model} got no reply: ${err.cause?.code || err.name}`);
      continue;
    }
    const detail = (await res.text()).slice(0, 500);
    console.error(`LLM request to ${model} failed (${res.status}): ${detail}`);
    if (res.status === 429) skip.add(model);
    // A bad key or model name on the first try is a setup mistake: report it at once.
    else if (index === 0 && !BUSY.includes(res.status)) break;
  }

  if (!res) throw new HttpError(502, 'Could not reach the AI service. Check your connection and try again.');
  if (res.status === 429) throw new HttpError(429, 'The AI rate limit was reached. Wait a minute and try again.');
  if (BUSY.includes(res.status)) throw new HttpError(503, 'The AI service is busy right now. Try again in a minute.');
  throw new HttpError(502, 'The AI service rejected the request. Check LLM_API_KEY and LLM_MODEL in server/.env.');
}

/**
 * Ask the model for JSON and check it with `validate`.
 * A badly shaped reply is retried once.
 */
export async function askJson(system, user, validate) {
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    let text;
    try {
      text = await requestCompletion(system, user);
    } catch (err) {
      if (err instanceof HttpError) throw err;
      console.error(err);
      throw new HttpError(502, 'Could not reach the AI service. Check your connection and try again.');
    }
    try {
      return validate(parseJson(text));
    } catch (err) {
      console.warn(`Unusable AI reply (attempt ${attempt}): ${err.message}`);
    }
  }
  throw new HttpError(502, 'The AI returned an unreadable reply. Try again.');
}
