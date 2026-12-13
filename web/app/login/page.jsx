'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useAuth } from '../components/AuthProvider';

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(email, password);
      router.push('/workspace');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-wrap">
      <aside className="auth-side">
        <div>
          <span className="eyebrow" style={{ background: 'rgba(255,255,255,.14)', color: '#fff' }}>
            Secure lab workspace
          </span>
          <h2 className="mt-4">
            Sign in to plan work, book resources and track progress.
          </h2>
          <p className="mt-3">
            Access is by role. Admins manage labs, researchers lead projects, students and
            community members contribute.
          </p>
        </div>
      </aside>

      <div className="auth-form-wrap">
        <form className="auth-form" onSubmit={submit}>
          <h1>Welcome back</h1>
          <p className="muted small mt-2">Enter your email and password to continue.</p>

          {error && <div className="form-error mt-4">{error}</div>}

          <div className="field mt-4">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </div>

          <button className="btn btn-primary btn-block mt-3" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </button>

          <p className="small muted mt-4" style={{ textAlign: 'center' }}>
            New here? <Link href="/register" style={{ color: 'var(--blue)', fontWeight: 600 }}>Create an account</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
