'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api';
import { useAuth } from '../components/AuthProvider';
import { Badge, Empty, label, plural } from '../components/ui';
import { PageLoading } from '../components/Motion';
import { IconPlus, IconSparkle } from '../components/icons';

const STAGES = ['IDEA', 'PROTOTYPE', 'PILOT', 'SHOWCASE'];

export default function InnovationPage() {
  const { user } = useAuth();
  const [ideas, setIdeas] = useState([]);
  const [pipeline, setPipeline] = useState({});
  const [filters, setFilters] = useState({ q: '', stage: '', sort: 'new' });
  const [domains, setDomains] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);

  const [form, setForm] = useState({
    title: '',
    summary: '',
    problem: '',
    solution: '',
    domain: '',
  });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.q) params.set('q', filters.q);
      if (filters.stage) params.set('stage', filters.stage);
      if (filters.sort === 'votes') params.set('sort', 'votes');
      const data = await api(`/ideas?${params.toString()}`);
      setIdeas(data.ideas || []);
      setPipeline(data.pipeline || {});
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    load();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') load(true);
    }, 10000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') load(true);
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [load]);

  useEffect(() => {
    api('/public/domains', { auth: false })
      .then((data) => setDomains((data.domains || []).map((d) => d.domain)))
      .catch(() => setDomains([]));
  }, []);

  const sorted = useMemo(() => ideas, [ideas]);

  async function vote(idea) {
    if (!user) {
      setError('Sign in to vote.');
      return;
    }
    try {
      const res = await api(`/ideas/${idea.id}/vote`, { method: 'POST' });
      setIdeas((list) =>
        list.map((item) => (item.id === idea.id ? { ...item, votes: res.votes, voted: res.voted } : item)),
      );
    } catch (err) {
      setError(err.message);
    }
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api('/ideas', { method: 'POST', body: form });
      setForm({ title: '', summary: '', problem: '', solution: '', domain: '' });
      setOpen(false);
      setMessage('Idea submitted. The team will review it.');
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <section className="page-head">
        <div className="container">
          <div className="row-between">
            <div>
              <span className="eyebrow">Module 3 · Innovation workspace</span>
              <h1 className="mt-3">Idea board</h1>
              <p>
                Submit an idea, gather feedback and move it forward. The board is public;
                voting and comments need an account.
              </p>
            </div>
            <div className="row">
              <Link href="/innovation/analytics" className="btn btn-ghost">
                <IconSparkle size={15} />
                Analytics
              </Link>
              <button
                className="btn btn-primary"
                onClick={() => {
                  if (!user) {
                    setError('Sign in to submit an idea.');
                    return;
                  }
                  setOpen(!open);
                }}
              >
                {open ? 'Close form' : (<><IconPlus size={15} /> Submit idea</>)}
              </button>
            </div>
          </div>

          <div className="pipeline mt-4" style={{ paddingBottom: 24 }}>
            {STAGES.map((stage) => (
              <div className="stage-col" key={stage}>
                <h4>
                  <span>{label(stage)}</span>
                  <span>{pipeline[stage] ?? 0}</span>
                </h4>
                <p className="tiny muted">
                  {stage === 'IDEA'
                    ? 'Just submitted'
                    : stage === 'PROTOTYPE'
                      ? 'In development'
                      : stage === 'PILOT'
                        ? 'MVP in test'
                        : 'Published result'}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 28 }}>
        <div className="container stack">
          {error && <div className="form-error">{error}</div>}
          {message && <div className="form-ok">{message}</div>}

          {open && (
            <form className="panel" onSubmit={submit}>
              <div className="panel-head">
                <h2>Submit an idea</h2>
              </div>
              <div className="panel-body">
                <div className="form-grid">
                  <div className="field">
                    <label>Title</label>
                    <input
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      required
                    />
                  </div>
                  <div className="field">
                    <label>Domain</label>
                    <input
                      list="domain-options"
                      value={form.domain}
                      onChange={(e) => setForm({ ...form, domain: e.target.value })}
                      placeholder="Climate"
                    />
                    <datalist id="domain-options">
                      {domains.map((domain) => (
                        <option key={domain} value={domain} />
                      ))}
                    </datalist>
                  </div>
                </div>
                <div className="field">
                  <label>One-line summary</label>
                  <input
                    value={form.summary}
                    onChange={(e) => setForm({ ...form, summary: e.target.value })}
                    required
                  />
                </div>
                <div className="form-grid">
                  <div className="field">
                    <label>Problem</label>
                    <textarea
                      rows={3}
                      value={form.problem}
                      onChange={(e) => setForm({ ...form, problem: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label>Proposed solution</label>
                    <textarea
                      rows={3}
                      value={form.solution}
                      onChange={(e) => setForm({ ...form, solution: e.target.value })}
                    />
                  </div>
                </div>
                <button className="btn btn-primary" disabled={busy}>
                  {busy ? 'Submitting…' : 'Submit idea'}
                </button>
              </div>
            </form>
          )}

          <div className="filters">
            <input
              placeholder="Search ideas…"
              value={filters.q}
              onChange={(e) => setFilters({ ...filters, q: e.target.value })}
            />
            <select
              value={filters.stage}
              onChange={(e) => setFilters({ ...filters, stage: e.target.value })}
            >
              <option value="">All stages</option>
              {STAGES.map((stage) => (
                <option key={stage} value={stage}>
                  {label(stage)}
                </option>
              ))}
            </select>
            <select
              value={filters.sort}
              onChange={(e) => setFilters({ ...filters, sort: e.target.value })}
            >
              <option value="new">Newest first</option>
              <option value="votes">Most votes</option>
            </select>
            <span className="badge">{sorted.length} ideas</span>
          </div>

          {loading ? (
            <PageLoading text="Loading ideas…" />
          ) : (
            <div className="grid-2">
              {sorted.map((idea) => (
                <article className="card idea-card" key={idea.id}>
                  <div className="row-between">
                    <div className="row">
                      <Badge value={idea.stage} />
                      <Badge value={idea.status} />
                    </div>
                    <span className="tiny muted">{idea.domain}</span>
                  </div>
                  <Link href={`/innovation/${idea.id}`}>
                    <h3>{idea.title}</h3>
                  </Link>
                  <p>{idea.summary}</p>
                  <div className="row-between mt-2">
                    <span className="tiny muted">
                      by {idea.author_name || 'a member'} · {plural(idea.comment_count, 'comment')}
                    </span>
                    <button
                      type="button"
                      className={`vote-btn ${idea.voted ? 'voted' : ''}`}
                      onClick={() => vote(idea)}
                      title={user ? 'Toggle vote' : 'Sign in to vote'}
                    >
                      <span>▲</span>
                      <small>{plural(idea.votes, 'vote')}</small>
                    </button>
                  </div>
                </article>
              ))}
              {!sorted.length && (
                <div className="card">
                  <Empty>No ideas match this filter.</Empty>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
