import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Mic, Square, Volume2, VolumeX } from 'lucide-react';
import { api } from '../lib/api';
import { useSpeech } from '../lib/useSpeech';
import Feedback from '../components/Feedback';
import Report from '../components/Report';
import Interviewer from '../components/Interviewer';
import Timer from '../components/Timer';
import { useToast } from '../context/ToastContext';
import { ErrorNote, Skeleton } from '../components/ui';

export default function Interview() {
  const { id } = useParams();
  const [interview, setInterview] = useState(null);
  const [index, setIndex] = useState(0);
  const [drafts, setDrafts] = useState({});
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const [voiceOn, setVoiceOn] = useState(() => localStorage.getItem('voice') !== 'off');
  const [expired, setExpired] = useState({});
  const [justFinished, setJustFinished] = useState(false);
  const toast = useToast();
  const canSpeak = 'speechSynthesis' in window;

  const question = interview?.questions[index];
  const append = (text) =>
    setDrafts((d) => ({ ...d, [question._id]: `${d[question._id] || ''} ${text}`.trim().slice(0, 5000) }));
  const speech = useSpeech(append);

  useEffect(() => {
    api(`/interviews/${id}`)
      .then(({ interview: data }) => {
        setInterview(data);
        setIndex(Math.max(0, data.questions.findIndex((q) => !q.feedback)));
      })
      .catch((e) => setError(e.message));
  }, [id]);

  const hush = () => {
    window.speechSynthesis?.cancel();
    setSpeaking(false);
  };
  const say = (text) => {
    if (!canSpeak) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  // Ask each new, unanswered question out loud.
  const toAsk = interview?.status === 'in-progress' && !question.feedback ? question : null;
  useEffect(() => {
    if (toAsk && voiceOn) say(toAsk.text);
    return hush;
  }, [toAsk?._id, voiceOn]);

  if (!interview) return error ? <ErrorNote>{error}</ErrorNote> : <Skeleton />;
  if (interview.status === 'completed') return <Report interview={interview} celebrate={justFinished} />;

  const draft = drafts[question._id] || '';
  const answered = interview.questions.filter((q) => q.feedback).length;
  const timeUp = Boolean(expired[question._id]);
  const followUpAdded = interview.questions.some((q) => q.followUpOf === question._id);
  const mood = busy ? 'thinking' : speech.listening ? 'listening' : speaking ? 'speaking' : 'idle';

  const goTo = (i) => {
    speech.stop();
    hush();
    setError('');
    setIndex(i);
  };

  const send = async (path, body, label, done) => {
    speech.stop();
    hush();
    setError('');
    setBusy(label);
    try {
      const data = await api(`/interviews/${id}${path}`, { method: 'POST', body });
      setInterview(data.interview);
      done?.(data.interview);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy('');
    }
  };

  const toggleVoice = () => {
    localStorage.setItem('voice', voiceOn ? 'off' : 'on');
    if (voiceOn) hush();
    setVoiceOn(!voiceOn);
  };

  const askFollowUp = () =>
    send(`/questions/${question._id}/follow-up`, undefined, 'Adding the follow-up', () => {
      toast('Follow-up added');
      setIndex(index + 1);
    });

  const finish = () => {
    const left = interview.questions.length - answered;
    if (left && !window.confirm(`${left} unanswered question(s) will score zero. Finish anyway?`)) return;
    send('/finish', undefined, 'Writing your report', () => {
      setJustFinished(true);
      toast('Interview finished');
      window.scrollTo(0, 0);
    });
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{interview.role}</h1>
          <p className="text-sm text-muted">{interview.level}, {interview.type}. {answered} of {interview.questions.length} answered.</p>
        </div>
        <Link to="/dashboard" className="text-sm font-semibold text-brand underline">Save and exit</Link>
      </div>

      <ol className="flex gap-2">
        {interview.questions.map((q, i) => (
          <li key={q._id} className="flex-1">
            <button onClick={() => goTo(i)} disabled={Boolean(busy)} aria-current={i === index ? 'step' : undefined}
              aria-label={`Question ${i + 1}${q.feedback ? ', answered' : ''}`}
              className={`w-full rounded-lg border-2 py-1.5 text-sm font-bold ${i === index ? 'border-accent' : 'border-transparent'} ${q.feedback ? 'bg-brand text-on-brand' : 'bg-surface'}`}>
              {i + 1}
            </button>
          </li>
        ))}
      </ol>

      <div className="grid items-center gap-4 sm:grid-cols-[9rem_1fr]">
        <Interviewer mood={mood} />
        <section className="rounded-3xl rounded-bl-md bg-brand p-6 text-on-brand">
          <div className="mb-2 flex items-center justify-between gap-3 text-sm font-semibold">
            <span>{question.followUpOf ? `Follow-up on ${question.topic}` : question.topic}</span>
            {canSpeak && (
              <span className="flex gap-3">
                <button onClick={() => say(question.text)} className="underline">Read aloud</button>
                <button onClick={toggleVoice} aria-pressed={voiceOn} aria-label="Read new questions aloud automatically"
                  title={voiceOn ? 'Auto voice is on' : 'Auto voice is off'}>
                  {voiceOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
                </button>
              </span>
            )}
          </div>
          <h2 key={question._id} className="rise text-2xl font-semibold leading-snug">{question.text}</h2>
        </section>
      </div>

      {question.feedback ? (
        <section className="card space-y-5">
          <p className="whitespace-pre-wrap border-l-4 border-line pl-4 text-muted">{question.answer}</p>
          <Feedback feedback={question.feedback} />
          {!question.followUpOf && question.feedback.followUp && !followUpAdded && (
            <div className="rise rounded-2xl border-2 border-accent p-4">
              <h3 className="font-semibold">The interviewer wants to know more</h3>
              <p className="my-2">{question.feedback.followUp}</p>
              <button className="btn-primary" onClick={askFollowUp} disabled={Boolean(busy)}>Answer the follow-up</button>
              <p className="mt-2 text-sm text-muted">Optional. Once added, it counts towards your score.</p>
            </div>
          )}
        </section>
      ) : (
        <section className="card space-y-3">
          {interview.secondsPerQuestion > 0 && (
            <Timer key={question._id} id={question._id} seconds={interview.secondsPerQuestion}
              onExpire={() => {
                speech.stop();
                setExpired((e) => ({ ...e, [question._id]: true }));
              }} />
          )}
          <label className="label" htmlFor="answer">Your answer</label>
          <textarea id="answer" className="field min-h-44" maxLength={5000} value={draft} disabled={Boolean(busy)} readOnly={timeUp}
            onChange={(e) => setDrafts({ ...drafts, [question._id]: e.target.value })}
            placeholder={timeUp ? 'Time ran out before you wrote anything. Move to the next question.' : 'Answer as you would to a real interviewer'} />
          <div className="flex flex-wrap items-center justify-between gap-3">
            {speech.supported ? (
              <button type="button" className="btn-ghost" disabled={Boolean(busy) || timeUp}
                onClick={() => {
                  if (speech.listening) return speech.stop();
                  hush();
                  speech.start();
                }}>
                {speech.listening ? <><Square size={16} className="text-bad" /> Stop recording</> : <><Mic size={16} /> Answer by voice</>}
              </button>
            ) : <span className="text-sm text-muted">Voice input works in Chrome and Edge.</span>}
            <button className="btn-primary" disabled={!draft.trim() || Boolean(busy)}
              onClick={() => send(`/questions/${question._id}/answer`, { answer: draft }, 'Reviewing your answer', () => toast('Feedback ready'))}>
              Get feedback
            </button>
          </div>
          <ErrorNote>{speech.error}</ErrorNote>
        </section>
      )}

      <ErrorNote>{error}</ErrorNote>
      {busy && <p role="status" className="text-center font-semibold text-muted">{busy}</p>}

      <div className="flex flex-wrap justify-between gap-3">
        <button className="btn-ghost" onClick={() => goTo(index - 1)} disabled={index === 0 || Boolean(busy)}>Previous</button>
        <div className="flex gap-3">
          {index < interview.questions.length - 1 && (
            <button className="btn-ghost" onClick={() => goTo(index + 1)} disabled={Boolean(busy)}>Next question</button>
          )}
          <button className="btn-primary" onClick={finish} disabled={!answered || Boolean(busy)}>Finish interview</button>
        </div>
      </div>
    </div>
  );
}
