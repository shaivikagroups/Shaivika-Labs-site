'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useAuth } from '../components/AuthProvider';

export default function RegisterPage() {
  const { register } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'STUDENT',
    headline: '',
  });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const update = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const user = await register(form);
      if (!user) {
        // Supabase email confirmation is switched on.
        setNotice('Account created. Open the link in your email, then sign in.');
        return;
      }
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
            Join SHAIVIKA LABS
          </span>
          <h2 className="mt-4">A clearer path from an idea to a pilot.</h2>
          <p className="mt-3">
            Create an account to join a lab, submit ideas, vote on the board and publish a
            showcase. A lab manager adds you to a lab.
          </p>
        </div>
        <ul className="feature-list" style={{ color: '#dbeafe' }}>
          <li style={{ color: '#dbeafe' }}>Work on real projects with a team</li>
          <li style={{ color: '#dbeafe' }}>Book shared lab resources</li>
          <li style={{ color: '#dbeafe' }}>Get feedback from mentors</li>
          <li style={{ color: '#dbeafe' }}>Show your result in public</li>
        </ul>
      </aside>

      <div className="auth-form-wrap">
        <form className="auth-form" onSubmit={submit}>
          <h1>Create your account</h1>
          <p className="muted small mt-2">It takes one minute. You can change your profile later.</p>

          {error && <div className="form-error mt-4">{error}</div>}
          {notice && <div className="form-ok mt-4">{notice}</div>}

          <div className="field mt-4">
            <label htmlFor="name">Full name</label>
            <input id="name" value={form.name} onChange={update('name')} required />
          </div>
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" type="email" value={form.email} onChange={update('email')} required />
          </div>
          <div className="field">
            <label htmlFor="password">Password (8+ characters)</label>
            <input
              id="password"
              type="password"
              minLength={8}
              value={form.password}
              onChange={update('password')}
              required
            />
          </div>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="role">I am a</label>
              <select id="role" value={form.role} onChange={update('role')}>
                <option value="STUDENT">Student</option>
                <option value="RESEARCHER">Researcher</option>
                <option value="COMMUNITY">Community member</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="headline">Headline (optional)</label>
              <input
                id="headline"
                value={form.headline}
                onChange={update('headline')}
                placeholder="Robotics student"
              />
            </div>
          </div>

          <button className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'Creating…' : 'Create account'}
          </button>

          <p className="small muted mt-4" style={{ textAlign: 'center' }}>
            Already have an account?{' '}
            <Link href="/login" style={{ color: 'var(--blue)', fontWeight: 600 }}>
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
