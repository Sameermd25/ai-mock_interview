import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { ErrorNote, Spinner } from '../components/ui';

const ROLES = ['MERN Stack Developer', 'Frontend Developer', 'Backend Developer', 'Data Analyst', 'Product Manager'];

const Choice = ({ legend, options, value, onChange, format = (o) => o }) => (
  <fieldset>
    <legend className="label">{legend}</legend>
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button type="button" key={o} onClick={() => onChange(o)} aria-pressed={value === o}
          className={`rounded-full border px-4 py-2 text-sm font-semibold ${value === o ? 'border-brand bg-brand text-on-brand' : 'border-line hover:border-brand'}`}>
          {format(o)}
        </button>
      ))}
    </div>
  </fieldset>
);

export default function NewInterview() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ role: '', level: 'Fresher', type: 'Technical', count: 5, jobDescription: '', resume: '', secondsPerQuestion: 0 });
  const [reading, setReading] = useState(false);
  const [resumeError, setResumeError] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  const upload = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setResumeError('');
    if (file.size > 2 * 1024 * 1024) return setResumeError('Choose a PDF smaller than 2 MB.');
    setReading(true);
    try {
      const { text } = await api('/interviews/resume-text', { method: 'POST', file });
      set('resume')(text);
    } catch (err) {
      setResumeError(err.message);
    } finally {
      setReading(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const { interview } = await api('/interviews', { method: 'POST', body: form });
      navigate(`/interview/${interview._id}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-6 text-3xl font-bold">Set up your interview</h1>
      <form onSubmit={submit} className="card space-y-6">
        <div>
          <label className="label" htmlFor="role">Job role</label>
          <input id="role" className="field" list="roles" value={form.role} onChange={(e) => set('role')(e.target.value)}
            placeholder="For example, MERN Stack Developer" required minLength={2} maxLength={80} />
          <datalist id="roles">{ROLES.map((r) => <option key={r} value={r} />)}</datalist>
        </div>
        <Choice legend="Experience level" options={['Fresher', 'Junior', 'Mid-level', 'Senior']} value={form.level} onChange={set('level')} />
        <Choice legend="Interview type" options={['Technical', 'Behavioral', 'HR', 'Mixed']} value={form.type} onChange={set('type')} />
        <Choice legend="Number of questions" options={[3, 5, 8, 10]} value={form.count} onChange={set('count')} />
        <Choice legend="Time per question" options={[0, 60, 120, 180]} value={form.secondsPerQuestion} onChange={set('secondsPerQuestion')}
          format={(s) => (s ? `${s / 60} min` : 'No limit')} />
        <div className="rounded-2xl border border-dashed border-brand p-4">
          <label className="label" htmlFor="resume-file">Resume-based questions (optional)</label>
          <input id="resume-file" type="file" accept="application/pdf" onChange={upload} disabled={reading || busy}
            className="block w-full text-sm file:mr-3 file:rounded-full file:border-0 file:bg-brand file:px-4 file:py-2 file:font-semibold file:text-on-brand" />
          <p className="my-2 text-sm text-muted">
            Upload a PDF (up to 2 MB) or paste the text. This text is sent to the AI provider, so remove your address and
            anything private. Emails and phone numbers are masked automatically.
          </p>
          {reading && <Spinner label="Reading your resume" />}
          <textarea className="field min-h-28" maxLength={8000} value={form.resume} aria-label="Resume text"
            onChange={(e) => set('resume')(e.target.value)} placeholder="Your resume text appears here" />
          <ErrorNote>{resumeError}</ErrorNote>
        </div>
        <label className="block">
          <span className="label">Job description (optional)</span>
          <textarea className="field min-h-28" maxLength={4000} value={form.jobDescription}
            onChange={(e) => set('jobDescription')(e.target.value)}
            placeholder="Paste it here to get questions about the skills it asks for" />
        </label>
        <ErrorNote>{error}</ErrorNote>
        {busy ? <Spinner label="Writing your questions" /> : <button className="btn-primary w-full" disabled={reading}>Start interview</button>}
      </form>
    </div>
  );
}
