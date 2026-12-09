import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { LogOut, MessageSquareText, Moon, Sun } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';

export default function Layout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  const [demo, setDemo] = useState(false);

  useEffect(() => {
    api('/health').then((d) => setDemo(d.demo)).catch(() => {});
  }, []);

  const toggle = () => {
    document.documentElement.classList.toggle('dark', !dark);
    localStorage.setItem('theme', dark ? 'light' : 'dark');
    setDark(!dark);
  };

  return (
    <div className="flex min-h-screen flex-col">
      {demo && (
        <p className="bg-accent px-4 py-2 text-center text-sm font-medium text-[#2b1d00]">
          Demo mode: questions and scores are placeholders. Add LLM_API_KEY in server/.env for real AI.
        </p>
      )}
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-5">
        <Link to={user ? '/dashboard' : '/'} className="flex items-center gap-2 font-display text-xl font-bold">
          <MessageSquareText className="text-brand" /> Rehearse
        </Link>
        <nav className="flex items-center gap-2">
          <button onClick={toggle} className="btn-ghost !p-2.5" aria-label={dark ? 'Use light theme' : 'Use dark theme'}>
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          {user ? (
            <button onClick={logout} className="btn-ghost !px-4 !py-2">
              <LogOut size={18} /> Sign out
            </button>
          ) : (
            <Link to="/login" className="btn-ghost !px-4 !py-2">Sign in</Link>
          )}
        </nav>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-16">
        <div key={pathname} className="page">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
