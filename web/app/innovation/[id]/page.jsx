'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { useAuth } from '../../components/AuthProvider';
import { Avatar, Badge, Empty, label, plural } from '../../components/ui';

const STAGES = ['IDEA', 'PROTOTYPE', 'PILOT', 'SHOWCASE'];

export default function IdeaDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();

  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [comment, setComment] = useState('');
  const [showcase, setShowcase] = useState({ title: '', description: '', demo_url: '' });
  const [showForm, setShowForm] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState({ title: '', summary: '', domain: '' });

  const load = useCallback(async () => {
    try {
      const res = await api(`/ideas/${id}`);
      setData(res);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (!data) {
    return (
      <div className="container" style={{ padding: '60px 24px' }}>
        {error ? <div className="form-error">{error}</div> : <div className="loading">Loading idea…</div>}
        <Link href="/innovation" className="btn btn-ghost mt-3">
          Back to board
        </Link>
      </div>
    );
  }

  const { idea, comments, showcase: published } = data;
  const isAuthor = user && idea.author_id === user.id;
  const canManage = user && (user.role === 'ADMIN' || isAuthor);

  async function vote() {
    if (!user) return setError('Sign in to vote.');
    try {
      const res = await api(`/ideas/${idea.id}/vote`, { method: 'POST' });
      setData({ ...data, idea: { ...idea, votes: res.votes, voted: res.voted } });
    } catch (err) {
      setError(err.message);
    }
  }

  async function addComment(event) {
    event.preventDefault();
    if (!user) return setError('Sign in to comment.');
    try {
      const res = await api(`/ideas/${idea.id}/comments`, { method: 'POST', body: { body: comment } });
      setData({ ...data, comments: [...comments, res.comment] });
      setComment('');
      setMessage('Comment added.');
    } catch (err) {
      setError(err.message);
    }
  }

  function openEdit() {
    setEditForm({ title: idea.title, summary: idea.summary || '', domain: idea.domain || '' });
    setShowEdit(true);
  }

  async function saveEdit(event) {
    event.preventDefault();
    try {
      const res = await api(`/ideas/${idea.id}`, { method: 'PATCH', body: editForm });
      setData({ ...data, idea: { ...idea, ...res.idea } });
      setShowEdit(false);
      setMessage('Idea updated.');
    } catch (err) {
      setError(err.message);
    }
  }

  async function archive() {
    if (!confirm('Archive this idea? It will leave the public board.')) return;
    try {
      await api(`/ideas/${idea.id}`, { method: 'PATCH', body: { status: 'ARCHIVED' } });
      window.location.href = '/innovation';
    } catch (err) {
      setError(err.message);
    }
  }

  async function changeStage(stage) {
    try {
      const res = await api(`/ideas/${idea.id}`, { method: 'PATCH', body: { stage } });
      setData({ ...data, idea: { ...idea, ...res.idea } });
      setMessage(`Moved to ${label(stage)}.`);
    } catch (err) {
      setError(err.message);
    }
  }

  async function publish(event) {
    event.preventDefault();
    try {
      const res = await api(`/ideas/${idea.id}/showcase`, { method: 'POST', body: showcase });
      setData({ ...data, showcase: res.showcase, idea: { ...idea, stage: 'SHOWCASE', status: 'APPROVED' } });
      setShowForm(false);
      setMessage('Showcase published.');
    } catch (err) {
      setError(err.message);
    }
  }

  const stageIndex = STAGES.indexOf(idea.stage);

  return (
    <>
      <section className="page-head">
        <div className="container">
          <Link href="/innovation" className="tiny muted">
            ← Innovation board
          </Link>
          <div className="row-between mt-3">
            <div style={{ maxWidth: 760 }}>
              <div className="row">
                <Badge value={idea.stage} />
                <Badge value={idea.status} />
                <span className="tiny muted">{idea.domain}</span>
              </div>
              <h1 className="mt-3">{idea.title}</h1>
              <p className="mt-2">{idea.summary}</p>
              <div className="row mt-3 tiny muted">
                <Avatar name={idea.author_name || 'Member'} />
                <span>by {idea.author_name || 'a member'}</span>
                <span>·</span>
                <span>{new Date(idea.created_at).toLocaleDateString()}</span>
              </div>
            </div>
            <div className="row">
              {canManage && (
                <>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={openEdit}>
                    Edit
                  </button>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={archive}>
                    Archive
                  </button>
                </>
              )}
              <button
                type="button"
                className={`vote-btn ${idea.voted ? 'voted' : ''}`}
                onClick={vote}
              >
                <span>▲</span>
                <small>{plural(idea.votes, 'vote')}</small>
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 28 }}>
        <div className="container stack">
          {error && <div className="form-error">{error}</div>}
          {message && <div className="form-ok">{message}</div>}

          {showEdit && (
            <form className="panel" onSubmit={saveEdit}>
              <div className="panel-head">
                <h2>Edit idea</h2>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowEdit(false)}>
                  Close
                </button>
              </div>
              <div className="panel-body">
                <div className="form-grid">
                  <div className="field">
                    <label>Title</label>
                    <input
                      value={editForm.title}
                      onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                      required
                    />
                  </div>
                  <div className="field">
                    <label>Domain</label>
                    <input
                      value={editForm.domain}
                      onChange={(e) => setEditForm({ ...editForm, domain: e.target.value })}
                    />
                  </div>
                </div>
                <div className="field">
                  <label>Summary</label>
                  <input
                    value={editForm.summary}
                    onChange={(e) => setEditForm({ ...editForm, summary: e.target.value })}
                  />
                </div>
                <button className="btn btn-primary btn-sm">Save idea</button>
              </div>
            </form>
          )}

          <div className="panel">
            <div className="panel-head">
              <h2>Pipeline</h2>
              {canManage && (
                <select value={idea.stage} onChange={(e) => changeStage(e.target.value)} style={{ width: 'auto' }}>
                  {STAGES.map((stage) => (
                    <option key={stage} value={stage}>
                      {label(stage)}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div className="panel-body">
              <div className="steps" style={{ gridTemplateColumns: `repeat(${STAGES.length}, 1fr)` }}>
                {STAGES.map((stage, index) => (
                  <div
                    className="step"
                    key={stage}
                    style={
                      index <= stageIndex
                        ? { background: '#e8efff', borderColor: '#bcd0ff', color: 'var(--blue)' }
                        : undefined
                    }
                  >
                    <b>{index + 1}. {label(stage)}</b>
                    {index < stageIndex ? 'Done' : index === stageIndex ? 'Current' : 'Next'}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="split">
            <div className="stack">
              <div className="panel">
                <div className="panel-head">
                  <h2>The problem</h2>
                </div>
                <div className="panel-body">
                  <p className="small" style={{ color: '#2c3a55' }}>
                    {idea.problem || 'No problem statement added.'}
                  </p>
                </div>
              </div>

              <div className="panel">
                <div className="panel-head">
                  <h2>Proposed solution</h2>
                </div>
                <div className="panel-body">
                  <p className="small" style={{ color: '#2c3a55' }}>
                    {idea.solution || 'No solution added yet.'}
                  </p>
                </div>
              </div>

              <div className="panel">
                <div className="panel-head">
                  <h2>Discussion ({comments.length})</h2>
                </div>
                <div className="panel-body">
                  {comments.map((item) => (
                    <div className="comment" key={item.id}>
                      <Avatar name={item.user_name || 'Member'} />
                      <div style={{ flex: 1 }}>
                        <div className="row-between">
                          <strong style={{ fontSize: 13.5 }}>{item.user_name || 'Member'}</strong>
                          <span className="tiny muted">
                            {new Date(item.created_at).toLocaleString()}
                          </span>
                        </div>
                        <p className="small mt-2" style={{ color: '#2c3a55' }}>{item.body}</p>
                      </div>
                    </div>
                  ))}
                  {!comments.length && <Empty>No comments yet. Start the discussion.</Empty>}

                  <form onSubmit={addComment} className="mt-3">
                    <div className="field">
                      <label>Add a comment</label>
                      <textarea
                        rows={3}
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder={user ? 'Ask a question or share feedback…' : 'Sign in to comment'}
                        required
                      />
                    </div>
                    <button className="btn btn-primary btn-sm" disabled={!user}>
                      Post comment
                    </button>
                    {!user && (
                      <Link href="/login" className="btn btn-ghost btn-sm" style={{ marginLeft: 8 }}>
                        Sign in
                      </Link>
                    )}
                  </form>
                </div>
              </div>
            </div>

            <div className="stack">
              <div className="panel">
                <div className="panel-head">
                  <h2>Showcase</h2>
                  {canManage && !published && (
                    <button className="btn btn-ghost btn-sm" onClick={() => setShowForm(!showForm)}>
                      {showForm ? 'Close' : 'Publish'}
                    </button>
                  )}
                </div>
                <div className="panel-body">
                  {published ? (
                    <>
                      <Badge value={published.status} tone="green" />
                      <h3 className="mt-2" style={{ fontSize: 16 }}>{published.title}</h3>
                      <p className="small mt-2">{published.description}</p>
                      {published.demo_url && (
                        <a
                          href={published.demo_url}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-ghost btn-sm mt-3"
                        >
                          Open demo ↗
                        </a>
                      )}
                    </>
                  ) : showForm ? (
                    <form onSubmit={publish}>
                      <div className="field">
                        <label>Showcase title</label>
                        <input
                          value={showcase.title}
                          onChange={(e) => setShowcase({ ...showcase, title: e.target.value })}
                          placeholder={idea.title}
                        />
                      </div>
                      <div className="field">
                        <label>Result</label>
                        <textarea
                          rows={4}
                          value={showcase.description}
                          onChange={(e) => setShowcase({ ...showcase, description: e.target.value })}
                          placeholder="Pilot result, numbers, what changed."
                        />
                      </div>
                      <div className="field">
                        <label>Demo link</label>
                        <input
                          value={showcase.demo_url}
                          onChange={(e) => setShowcase({ ...showcase, demo_url: e.target.value })}
                          placeholder="https://…"
                        />
                      </div>
                      <button className="btn btn-primary">Publish showcase</button>
                    </form>
                  ) : (
                    <p className="small muted">
                      {canManage
                        ? 'Add a showcase after a pilot. It appears on the public showcase page.'
                        : 'The author has not published a showcase yet.'}
                    </p>
                  )}
                </div>
              </div>

              <div className="panel">
                <div className="panel-head">
                  <h2>How to move forward</h2>
                </div>
                <div className="panel-body">
                  <ul className="feature-list">
                    <li>Get feedback in the discussion</li>
                    <li>Build a small prototype</li>
                    <li>Test with real users</li>
                    <li>Publish the result as a showcase</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
