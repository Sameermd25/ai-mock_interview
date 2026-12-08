import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ErrorNote } from '../components/ui';

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { user, authenticate } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;
  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await authenticate(mode, form);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-8">
      <h1 className="mb-6 text-3xl font-bold">{isRegister ? 'Create your account' : 'Welcome back'}</h1>
      <form onSubmit={submit} className="card space-y-4">
        {isRegister && (
          <label className="block">
            <span className="label">Name</span>
            <input className="field" name="name" value={form.name} onChange={change} required maxLength={60} autoComplete="name" />
          </label>
        )}
        <label className="block">
          <span className="label">Email</span>
          <input className="field" type="email" name="email" value={form.email} onChange={change} required autoComplete="email" />
        </label>
        <label className="block">
          <span className="label">Password</span>
          <input className="field" type="password" name="password" value={form.password} onChange={change} required
            minLength={isRegister ? 8 : undefined} maxLength={72} autoComplete={isRegister ? 'new-password' : 'current-password'} />
        </label>
        <ErrorNote>{error}</ErrorNote>
        <button className="btn-primary w-full" disabled={busy}>
          {busy ? 'Please wait' : isRegister ? 'Create account' : 'Sign in'}
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-muted">
        {isRegister ? 'Already have an account? ' : 'New here? '}
        <Link className="font-semibold text-brand underline" to={isRegister ? '/login' : '/register'}>
          {isRegister ? 'Sign in' : 'Create an account'}
        </Link>
      </p>
    </div>
  );
}
