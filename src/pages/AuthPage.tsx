import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { BookOpen, HardDrive, Loader2 } from 'lucide-react';
import { useAuthStore } from '../store/authStore';

export const AuthPage: React.FC = () => {
  const navigate = useNavigate();
  const { isCloudMode, signInWithEmail, signUpWithEmail, signInWithGoogle, continueLocally, user } =
    useAuthStore();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState(user?.username || 'Local Creator');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);
    try {
      if (!isCloudMode) {
        continueLocally(username);
        navigate('/dashboard');
        return;
      }
      if (mode === 'signin') {
        await signInWithEmail(email, password);
        navigate('/dashboard');
      } else {
        await signUpWithEmail(email, password, username);
        setMessage('Account created! Check your email to verify if required, then sign in.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF7F2] px-4 py-12">
      <Link to="/" className="mb-8 flex items-center gap-2.5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#221F1B] text-[#FAF7F2] shadow-sm">
          <BookOpen className="h-5 w-5" />
        </div>
        <span className="font-serif text-3xl font-semibold text-[#221F1B]">Flipora</span>
      </Link>

      <div className="w-full max-w-md rounded-3xl border border-[#E6DDD0] bg-white p-7 shadow-[0_20px_50px_rgba(34,31,27,0.08)] sm:p-8">
        {!isCloudMode ? (
          <div>
            <div className="mb-4 flex items-center gap-2 rounded-2xl border border-[#7A8B76]/30 bg-[#EDF2EC] p-3 text-xs text-[#4C5C49]">
              <HardDrive className="h-4 w-4 shrink-0" />
              <span>
                <strong>No account needed!</strong> Flipora saves your books automatically and uses built-in <strong>Netlify Blobs</strong> when deployed — no Supabase or external database required.
              </span>
            </div>
            <h1 className="font-serif text-3xl font-semibold text-[#221F1B]">Your creator name</h1>
            <p className="mt-1 text-sm text-[#6C655D]">
              This name appears on your flipbook covers and reader view.
            </p>
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. Maya Patel"
                className="w-full rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-4 py-2.5 text-sm text-[#221F1B] focus:border-[#221F1B] focus:outline-none"
              />
              <button
                type="submit"
                className="w-full rounded-full bg-[#221F1B] py-2.5 text-sm font-medium text-white transition hover:bg-[#3A342E]"
              >
                Continue to Studio
              </button>
            </form>
          </div>
        ) : (
          <div>
            <h1 className="font-serif text-3xl font-semibold text-[#221F1B]">
              {mode === 'signin' ? 'Welcome back' : 'Create your account'}
            </h1>
            <p className="mt-1 text-sm text-[#6C655D]">
              Save your flipbooks to the cloud and share them across any device.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-3.5">
              {mode === 'signup' && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#6C655D]">Display Name</label>
                  <input
                    required
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-3.5 py-2.5 text-sm focus:border-[#221F1B] focus:outline-none"
                  />
                </div>
              )}
              <div>
                <label className="mb-1 block text-xs font-medium text-[#6C655D]">Email</label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-3.5 py-2.5 text-sm focus:border-[#221F1B] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#6C655D]">Password</label>
                <input
                  required
                  type="password"
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#E6DDD0] bg-[#FAF7F2] px-3.5 py-2.5 text-sm focus:border-[#221F1B] focus:outline-none"
                />
              </div>

              {error && <p className="text-xs text-red-600">{error}</p>}
              {message && <p className="text-xs text-[#4C5C49]">{message}</p>}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#221F1B] py-2.5 text-sm font-medium text-white transition hover:bg-[#3A342E] disabled:opacity-50"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {mode === 'signin' ? 'Sign In' : 'Sign Up'}
              </button>
            </form>

            <div className="my-5 flex items-center gap-3 text-[11px] text-[#968E84]">
              <div className="h-[1px] flex-1 bg-[#E6DDD0]" />
              <span>or</span>
              <div className="h-[1px] flex-1 bg-[#E6DDD0]" />
            </div>

            <button
              type="button"
              onClick={() => signInWithGoogle().catch((e) => setError(e.message))}
              className="w-full rounded-full border border-[#E6DDD0] bg-white py-2.5 text-xs font-medium text-[#221F1B] transition hover:bg-[#FAF7F2]"
            >
              Continue with Google
            </button>

            <p className="mt-5 text-center text-xs text-[#6C655D]">
              {mode === 'signin' ? 'New to Flipora?' : 'Already have an account?'}{' '}
              <button
                type="button"
                onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')}
                className="font-medium text-[#221F1B] underline underline-offset-2"
              >
                {mode === 'signin' ? 'Create an account' : 'Sign in'}
              </button>
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
