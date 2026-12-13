'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api';
import { useAuth } from '../components/AuthProvider';
import { Avatar, Badge, Empty, Progress, label } from '../components/ui';
import { PageLoading } from '../components/Motion';
import { IconPlus, IconRefresh } from '../components/icons';

const STAGES = ['PLANNING', 'RESEARCH', 'PROTOTYPE', 'PILOT', 'COMPLETED'];
const TASK_STATUSES = ['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE'];

function StatCard({ value, label: text, hint }) {
  return (
    <div className="stat">
      <b>{value}</b>
      <span>{text}</span>
      {hint && <div className="tiny muted mt-2">{hint}</div>}
    </div>
  );
}

export default function WorkspacePage() {
  const { user, ready } = useAuth();
  const [tab, setTab] = useState('overview');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const [dash, setDash] = useState(null);
  const [projects, setProjects] = useState([]);
  const [labs, setLabs] = useState([]);
  const [resources, setResources] = useState([]);
  const [logs, setLogs] = useState([]);
  const [messages, setMessages] = useState([]);
  const [labDetail, setLabDetail] = useState(null);
  const [selectedLab, setSelectedLab] = useState('');

  const isManager = user?.role === 'ADMIN' || user?.role === 'RESEARCHER';

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [dashData, projectData, labData, resourceData] = await Promise.all([
        api('/workspace/dashboard'),
        api('/workspace/projects'),
        api('/workspace/labs'),
        api('/workspace/resources'),
      ]);
      setDash(dashData);
      setProjects(projectData.projects || []);
      setLabs(labData.labs || []);
      setResources(resourceData.resources || []);
      if (isManager) {
        try {
          const [audit, inbox] = await Promise.all([
            api('/workspace/audit'),
            api('/workspace/messages'),
          ]);
          setLogs(audit.logs || []);
          setMessages(inbox.messages || []);
        } catch {
          setLogs([]);
          setMessages([]);
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [isManager]);

  useEffect(() => {
    if (user) load();
  }, [user, load]);

  useEffect(() => {
    if (!selectedLab) return;
    api(`/workspace/labs/${selectedLab}`)
      .then(setLabDetail)
      .catch((err) => setError(err.message));
  }, [selectedLab]);

  if (!ready) return <PageLoading text="Loading workspace…" />;

  if (!user) {
    return (
      <div className="container" style={{ padding: '90px 24px' }}>
        <div className="card" style={{ maxWidth: 560, margin: '0 auto', textAlign: 'center' }}>
          <div className="icon-badge" style={{ margin: '0 auto 14px' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <rect x="4.5" y="10.5" width="15" height="10" rx="2.2" />
              <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
            </svg>
          </div>
          <h2>Sign in to open the lab workspace</h2>
          <p className="mt-2">
            The workspace holds private projects, tasks, resources and progress. Use a demo
            account to look around.
          </p>
          <div className="row" style={{ justifyContent: 'center' }}>
            <Link href="/login" className="btn btn-primary mt-3">
              Sign in
            </Link>
            <Link href="/register" className="btn btn-ghost mt-3">
              Create an account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const stats = dash?.stats || {};

  return (
    <>
      <div className="app-head">
        <div className="container">
          <div className="row-between" style={{ paddingBottom: 20 }}>
            <div>
              <span className="eyebrow">Module 2 · Secure lab workspace</span>
              <h1 className="mt-3">Hello, {user.name.split(' ')[0]}</h1>
              <p className="muted small mt-2">
                {label(user.role)} · {labs.length} lab{labs.length === 1 ? '' : 's'} visible to you
              </p>
            </div>
            <div className="row">
              <button className="btn btn-ghost btn-sm" onClick={load} disabled={loading}>
                <IconRefresh size={15} className={loading ? 'spin' : ''} />
                Refresh
              </button>
              <Link href="/innovation" className="btn btn-primary btn-sm">
                Innovation board
              </Link>
            </div>
          </div>

          <div className="tabs">
            {[
              ['overview', 'Overview'],
              ['projects', 'Projects'],
              ['resources', 'Resources'],
              ['team', 'Labs & team'],
              ...(isManager
                ? [
                    ['messages', `Messages${stats.unread_messages ? ` (${stats.unread_messages})` : ''}`],
                    ['audit', 'Audit log'],
                  ]
                : []),
            ].map(([key, text]) => (
              <button
                key={key}
                type="button"
                className={tab === key ? 'active' : ''}
                onClick={() => setTab(key)}
              >
                {text}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="container app-body">
        {error && <div className="form-error">{error}</div>}
        {loading && !dash ? <div className="loading">Loading your workspace…</div> : null}

        {tab === 'overview' && (
          <div className="stack">
            <div className="stat-row" style={{ marginTop: 0 }}>
              <StatCard value={stats.active_projects ?? 0} label="Active projects" />
              <StatCard value={stats.open_tasks ?? 0} label="Open tasks" hint={`${stats.my_tasks ?? 0} assigned to you`} />
              <StatCard value={stats.requests ?? 0} label="Resource requests" />
              <StatCard value={stats.ideas ?? 0} label="Ideas in pipeline" />
            </div>

            <div className="split">
              <div className="panel">
                <div className="panel-head">
                  <h2>Upcoming deadlines</h2>
                  <span className="badge badge-amber">Next 14 days</span>
                </div>
                <div className="panel-body tight">
                  {(dash?.upcoming || []).length === 0 && <Empty>No deadlines in the next two weeks.</Empty>}
                  {(dash?.upcoming || []).map((task) => (
                    <div className="task-row" key={task.id}>
                      <div>
                        <strong style={{ fontSize: 14 }}>{task.title}</strong>
                        <div className="tiny muted">{task.project_title}</div>
                      </div>
                      <Badge value={task.priority} />
                      <span className="tiny muted">{task.due_date}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="panel">
                <div className="panel-head">
                  <h2>Ideas by stage</h2>
                </div>
                <div className="panel-body">
                  <div className="stack">
                    {(dash?.byStage || []).map((row) => {
                      const total = (dash?.byStage || []).reduce((sum, r) => sum + r.total, 0) || 1;
                      return (
                        <div key={row.stage}>
                          <div className="row-between tiny">
                            <span>{label(row.stage)}</span>
                            <span className="muted">{row.total}</span>
                          </div>
                          <div className="mt-2">
                            <Progress
                              value={(row.total / total) * 100}
                              tone={row.stage === 'SHOWCASE' ? 'green' : row.stage === 'PILOT' ? 'purple' : ''}
                            />
                          </div>
                        </div>
                      );
                    })}
                    {!dash?.byStage?.length && <Empty>No ideas yet.</Empty>}
                  </div>
                </div>
              </div>
            </div>

            <div className="panel">
              <div className="panel-head">
                <h2>Projects by domain</h2>
              </div>
              <div className="panel-body">
                <div className="grid-3">
                  {(dash?.byDomain || []).map((row) => (
                    <div key={row.domain} className="card" style={{ boxShadow: 'none' }}>
                      <span className="badge badge-blue">
                        {row.total} {row.total === 1 ? 'project' : 'projects'}
                      </span>
                      <h3 className="mt-2" style={{ fontSize: 15 }}>{row.domain}</h3>
                    </div>
                  ))}
                  {!dash?.byDomain?.length && <Empty>No project data.</Empty>}
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'projects' && (
          <ProjectsTab
            projects={projects}
            labs={labs}
            user={user}
            onCreated={load}
          />
        )}

        {tab === 'resources' && (
          <ResourcesTab resources={resources} projects={projects} labs={labs} user={user} onChanged={load} />
        )}

        {tab === 'team' && (
          <TeamTab
            labs={labs}
            selectedLab={selectedLab}
            setSelectedLab={setSelectedLab}
            labDetail={labDetail}
            user={user}
            onChanged={() => {
              load();
              if (selectedLab) api(`/workspace/labs/${selectedLab}`).then(setLabDetail).catch(() => {});
            }}
          />
        )}

        {tab === 'messages' && (
          <MessagesTab
            messages={messages}
            onChanged={async () => {
              const inbox = await api('/workspace/messages');
              setMessages(inbox.messages || []);
              load();
            }}
          />
        )}

        {tab === 'audit' && (
          <div className="panel">
            <div className="panel-head">
              <h2>Audit log</h2>
              <span className="small muted">Latest {logs.length} actions</span>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>User</th>
                    <th>Action</th>
                    <th>Entity</th>
                    <th>Detail</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((row) => (
                    <tr key={row.id}>
                      <td className="tiny muted">{new Date(row.created_at).toLocaleString()}</td>
                      <td>{row.user_name || 'System'}</td>
                      <td>
                        <Badge value={row.action} tone="blue" />
                      </td>
                      <td className="small">{row.entity}</td>
                      <td className="tiny muted">{JSON.stringify(row.meta)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!logs.length && <Empty>No audit entries for your role.</Empty>}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

/* ------------------------------- messages -------------------------------- */

function MessagesTab({ messages, onChanged }) {
  const [error, setError] = useState('');

  async function toggle(message) {
    setError('');
    try {
      await api(`/workspace/messages/${message.id}`, {
        method: 'PATCH',
        body: { handled: !message.handled },
      });
      onChanged();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="panel">
      <div className="panel-head">
        <h2>Contact messages</h2>
        <span className="small muted">{messages.filter((m) => !m.handled).length} unread</span>
      </div>
      <div className="panel-body">
        {error && <div className="form-error">{error}</div>}
        <div className="stack">
          {messages.map((message) => (
            <div
              key={message.id}
              className="card"
              style={{ boxShadow: 'none', opacity: message.handled ? 0.65 : 1 }}
            >
              <div className="row-between">
                <div>
                  <strong style={{ fontSize: 14 }}>{message.subject || 'No subject'}</strong>
                  <div className="tiny muted">
                    {message.name} · <a href={`mailto:${message.email}`}>{message.email}</a> ·{' '}
                    {new Date(message.created_at).toLocaleString()}
                  </div>
                </div>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => toggle(message)}>
                  {message.handled ? 'Mark unread' : 'Mark handled'}
                </button>
              </div>
              <p className="small mt-2" style={{ color: '#2c3a55', whiteSpace: 'pre-wrap' }}>
                {message.message}
              </p>
            </div>
          ))}
        </div>
        {!messages.length && <Empty>No messages yet. The contact form writes here.</Empty>}
      </div>
    </div>
  );
}

/* ------------------------------- projects -------------------------------- */

function ProjectsTab({ projects, labs, user, onCreated }) {
  const [query, setQuery] = useState('');
  const [stage, setStage] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    summary: '',
    lab_id: labs[0]?.id || '',
    domain: '',
    stage: 'PLANNING',
    due_date: '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const filtered = useMemo(
    () =>
      projects.filter(
        (p) =>
          (!stage || p.stage === stage) &&
          (!query ||
            p.title.toLowerCase().includes(query.toLowerCase()) ||
            (p.summary || '').toLowerCase().includes(query.toLowerCase())),
      ),
    [projects, query, stage],
  );

  const canCreate = user.role === 'ADMIN' || user.role === 'RESEARCHER';

  async function create(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api('/workspace/projects', { method: 'POST', body: form });
      setForm({ ...form, title: '', summary: '', due_date: '' });
      setOpen(false);
      onCreated();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack">
      <div className="row-between">
        <div className="filters">
          <input
            placeholder="Search projects…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select value={stage} onChange={(e) => setStage(e.target.value)}>
            <option value="">All stages</option>
            {STAGES.map((s) => (
              <option key={s} value={s}>
                {label(s)}
              </option>
            ))}
          </select>
          <span className="badge">{filtered.length} shown</span>
        </div>
        {canCreate && (
          <button className="btn btn-primary btn-sm" onClick={() => setOpen(!open)}>
            {open ? 'Close' : (<><IconPlus size={15} /> New project</>)}
          </button>
        )}
      </div>

      {open && (
        <form className="panel" onSubmit={create}>
          <div className="panel-head">
            <h2>Create a project</h2>
          </div>
          <div className="panel-body">
            {error && <div className="form-error">{error}</div>}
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
                <label>Lab</label>
                <select
                  value={form.lab_id}
                  onChange={(e) => setForm({ ...form, lab_id: e.target.value })}
                >
                  <option value="">Independent</option>
                  {labs.map((lab) => (
                    <option key={lab.id} value={lab.id}>
                      {lab.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Domain</label>
                <input
                  value={form.domain}
                  onChange={(e) => setForm({ ...form, domain: e.target.value })}
                  placeholder="Climate"
                />
              </div>
              <div className="field">
                <label>Stage</label>
                <select
                  value={form.stage}
                  onChange={(e) => setForm({ ...form, stage: e.target.value })}
                >
                  {STAGES.map((s) => (
                    <option key={s} value={s}>
                      {label(s)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Due date</label>
                <input
                  type="date"
                  value={form.due_date}
                  onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                />
              </div>
            </div>
            <div className="field">
              <label>Summary</label>
              <textarea
                value={form.summary}
                onChange={(e) => setForm({ ...form, summary: e.target.value })}
                rows={3}
              />
            </div>
            <button className="btn btn-primary" disabled={busy}>
              {busy ? 'Creating…' : 'Create project'}
            </button>
          </div>
        </form>
      )}

      <div className="grid-2">
        {filtered.map((project) => (
          <Link href={`/workspace/projects/${project.id}`} className="card" key={project.id}>
            <div className="row-between">
              <Badge value={project.stage} />
              <span className="tiny muted">{project.due_date ? `Due ${project.due_date}` : 'No due date'}</span>
            </div>
            <h3 className="mt-3">{project.title}</h3>
            <p>{project.summary}</p>
            <div className="row mt-3 tiny muted">
              <span>{project.lab_name || 'Independent'}</span>
              <span>·</span>
              <span>{project.owner_name || '—'}</span>
              <span>·</span>
              <span>
                {project.done_count}/{project.task_count} tasks
              </span>
            </div>
            <div className="mt-3">
              <div className="row-between tiny muted">
                <span>{project.domain}</span>
                <span>{project.progress}%</span>
              </div>
              <div className="mt-2">
                <Progress value={project.progress} tone={project.progress > 70 ? 'green' : ''} />
              </div>
            </div>
          </Link>
        ))}
        {!filtered.length && (
          <div className="card">
            <Empty>No projects match this filter.</Empty>
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------- resources -------------------------------- */

function ResourcesTab({ resources, projects, labs, user, onChanged }) {
  const [form, setForm] = useState({
    resource_id: resources[0]?.id || '',
    project_id: projects[0]?.id || '',
    quantity: 1,
    note: '',
  });
  const [newRes, setNewRes] = useState({
    name: '',
    lab_id: labs[0]?.id || '',
    type: 'EQUIPMENT',
    quantity: 1,
    unit: 'unit',
    location: '',
  });
  const [showNew, setShowNew] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!form.resource_id && resources.length) setForm((f) => ({ ...f, resource_id: resources[0].id }));
    if (!form.project_id && projects.length) setForm((f) => ({ ...f, project_id: projects[0].id }));
  }, [resources, projects, form.resource_id, form.project_id]);

  async function request(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    try {
      await api('/workspace/allocations', { method: 'POST', body: form });
      setMessage('Request sent. A lab manager will review it.');
      onChanged();
    } catch (err) {
      setError(err.message);
    }
  }

  async function addResource(event) {
    event.preventDefault();
    setError('');
    try {
      await api('/workspace/resources', { method: 'POST', body: newRes });
      setShowNew(false);
      setMessage('Resource added.');
      onChanged();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="stack">
      {error && <div className="form-error">{error}</div>}
      {message && <div className="form-ok">{message}</div>}

      <div className="panel">
        <div className="panel-head">
          <h2>Resource inventory</h2>
          {(user.role === 'ADMIN' || user.role === 'RESEARCHER') && (
            <button className="btn btn-ghost btn-sm" onClick={() => setShowNew(!showNew)}>
              {showNew ? 'Close' : (<><IconPlus size={15} /> Add resource</>)}
            </button>
          )}
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="table">
            <thead>
              <tr>
                <th>Resource</th>
                <th>Type</th>
                <th>Lab</th>
                <th>Location</th>
                <th className="num">Total</th>
                <th className="num">Allocated</th>
                <th className="num">Free</th>
              </tr>
            </thead>
            <tbody>
              {resources.map((resource) => (
                <tr key={resource.id}>
                  <td>
                    <strong>{resource.name}</strong>
                    <div className="tiny muted">{resource.notes}</div>
                  </td>
                  <td>
                    <Badge value={resource.type} />
                  </td>
                  <td className="small">{resource.lab_name || '—'}</td>
                  <td className="small">{resource.location || '—'}</td>
                  <td className="num">
                    {resource.quantity} {resource.unit}
                  </td>
                  <td className="num">{resource.allocated}</td>
                  <td className="num">
                    <strong>{Math.max(0, resource.quantity - resource.allocated)}</strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!resources.length && <Empty>No resources yet.</Empty>}
        </div>
      </div>

      {showNew && (
        <form className="panel" onSubmit={addResource}>
          <div className="panel-head">
            <h2>Add a resource</h2>
          </div>
          <div className="panel-body">
            <div className="form-grid">
              <div className="field">
                <label>Name</label>
                <input
                  value={newRes.name}
                  onChange={(e) => setNewRes({ ...newRes, name: e.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label>Lab</label>
                <select
                  value={newRes.lab_id}
                  onChange={(e) => setNewRes({ ...newRes, lab_id: e.target.value })}
                >
                  <option value="">Shared</option>
                  {labs.map((lab) => (
                    <option key={lab.id} value={lab.id}>
                      {lab.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Type</label>
                <select
                  value={newRes.type}
                  onChange={(e) => setNewRes({ ...newRes, type: e.target.value })}
                >
                  {['EQUIPMENT', 'SOFTWARE', 'BUDGET', 'SPACE', 'SERVICE'].map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Quantity and unit</label>
                <div className="row">
                  <input
                    type="number"
                    min={1}
                    value={newRes.quantity}
                    onChange={(e) => setNewRes({ ...newRes, quantity: Number(e.target.value) })}
                  />
                  <input
                    value={newRes.unit}
                    onChange={(e) => setNewRes({ ...newRes, unit: e.target.value })}
                    style={{ maxWidth: 100 }}
                  />
                </div>
              </div>
              <div className="field">
                <label>Location</label>
                <input
                  value={newRes.location}
                  onChange={(e) => setNewRes({ ...newRes, location: e.target.value })}
                />
              </div>
            </div>
            <button className="btn btn-primary">Add resource</button>
          </div>
        </form>
      )}

      <form className="panel" onSubmit={request}>
        <div className="panel-head">
          <h2>Request an allocation</h2>
        </div>
        <div className="panel-body">
          <div className="form-grid">
            <div className="field">
              <label>Resource</label>
              <select
                value={form.resource_id}
                onChange={(e) => setForm({ ...form, resource_id: e.target.value })}
                required
              >
                <option value="">Choose a resource</option>
                {resources.map((resource) => (
                  <option key={resource.id} value={resource.id}>
                    {resource.name} ({resource.quantity - resource.allocated} free)
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Project</label>
              <select
                value={form.project_id}
                onChange={(e) => setForm({ ...form, project_id: e.target.value })}
              >
                <option value="">No project</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Quantity</label>
              <input
                type="number"
                min={1}
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
              />
            </div>
            <div className="field">
              <label>Note</label>
              <input
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
                placeholder="Why do you need it?"
              />
            </div>
          </div>
          <button className="btn btn-primary" disabled={!resources.length}>
            Send request
          </button>
        </div>
      </form>
    </div>
  );
}

/* --------------------------------- team ---------------------------------- */

function TeamTab({ labs, selectedLab, setSelectedLab, labDetail, user, onChanged }) {
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState('MEMBER');
  const [newLab, setNewLab] = useState({ name: '', domain: '', description: '', mission: '' });
  const [showLabForm, setShowLabForm] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const manage =
    user.role === 'ADMIN' ||
    (labDetail?.lab &&
      (labDetail.members || []).some(
        (m) => m.id === user.id && (m.lab_role === 'MANAGER' || m.lab_role === 'MENTOR'),
      ));

  async function addMember(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    try {
      await api(`/workspace/labs/${selectedLab}/members`, {
        method: 'POST',
        body: { email: memberEmail, role: memberRole },
      });
      setMessage(`${memberEmail} added to the lab.`);
      setMemberEmail('');
      onChanged();
    } catch (err) {
      setError(err.message);
    }
  }

  async function createLab(event) {
    event.preventDefault();
    setError('');
    try {
      const data = await api('/workspace/labs', { method: 'POST', body: newLab });
      setShowLabForm(false);
      setNewLab({ name: '', domain: '', description: '', mission: '' });
      setMessage(`Lab "${data.lab.name}" created.`);
      onChanged();
      setSelectedLab(data.lab.id);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="stack">
      {error && <div className="form-error">{error}</div>}
      {message && <div className="form-ok">{message}</div>}

      <div className="grid-2">
        <div className="panel">
          <div className="panel-head">
            <h2>Select a lab</h2>
            {user.role === 'ADMIN' && (
              <button className="btn btn-ghost btn-sm" onClick={() => setShowLabForm(!showLabForm)}>
                {showLabForm ? 'Close' : '+ New lab'}
              </button>
            )}
          </div>
          <div className="panel-body">
            <div className="field">
              <select value={selectedLab} onChange={(e) => setSelectedLab(e.target.value)}>
                <option value="">Choose a lab</option>
                {labs.map((lab) => (
                  <option key={lab.id} value={lab.id}>
                    {lab.name} ({lab.member_count} members)
                  </option>
                ))}
              </select>
            </div>

            {showLabForm && (
              <form onSubmit={createLab} className="mt-3">
                <div className="form-grid">
                  <div className="field">
                    <label>Lab name</label>
                    <input
                      value={newLab.name}
                      onChange={(e) => setNewLab({ ...newLab, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="field">
                    <label>Domain</label>
                    <input
                      value={newLab.domain}
                      onChange={(e) => setNewLab({ ...newLab, domain: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="field">
                  <label>Mission</label>
                  <input
                    value={newLab.mission}
                    onChange={(e) => setNewLab({ ...newLab, mission: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Description</label>
                  <textarea
                    rows={3}
                    value={newLab.description}
                    onChange={(e) => setNewLab({ ...newLab, description: e.target.value })}
                  />
                </div>
                <button className="btn btn-primary">Create lab</button>
              </form>
            )}

            {!selectedLab && <p className="small muted mt-3">Pick a lab to see its members and projects.</p>}
          </div>
        </div>

        <div className="panel">
          <div className="panel-head">
            <h2>Add a member</h2>
          </div>
          <div className="panel-body">
            {!selectedLab && <p className="small muted">Select a lab first.</p>}
            {selectedLab && !manage && (
              <p className="small muted">Only a lab manager or an admin can add members.</p>
            )}
            {selectedLab && manage && (
              <form onSubmit={addMember}>
                <div className="field">
                  <label>Member email</label>
                  <input
                    type="email"
                    value={memberEmail}
                    onChange={(e) => setMemberEmail(e.target.value)}
                    placeholder="sneha@shaivika.dev"
                    required
                  />
                </div>
                <div className="field">
                  <label>Role in lab</label>
                  <select value={memberRole} onChange={(e) => setMemberRole(e.target.value)}>
                    <option value="MEMBER">Member</option>
                    <option value="MENTOR">Mentor</option>
                    <option value="MANAGER">Manager</option>
                  </select>
                </div>
                <button className="btn btn-primary">Add to lab</button>
              </form>
            )}
          </div>
        </div>
      </div>

      {labDetail && (
        <div className="panel">
          <div className="panel-head">
            <h2>{labDetail.lab.name} · members</h2>
            <Badge value={labDetail.lab.status} />
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Account role</th>
                  <th>Lab role</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {labDetail.members.map((member) => (
                  <tr key={member.id}>
                    <td>
                      <div className="row">
                        <Avatar name={member.name} />
                        <div>
                          <strong style={{ fontSize: 13.5 }}>{member.name}</strong>
                          <div className="tiny muted">{member.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <Badge value={member.role} />
                    </td>
                    <td>
                      <Badge value={member.lab_role} tone="blue" />
                    </td>
                    <td className="tiny muted">{new Date(member.joined_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="panel-body">
            <h3 style={{ fontSize: 15 }} className="mb-2">Lab projects</h3>
            <div className="stack">
              {labDetail.projects.map((project) => (
                <Link
                  href={`/workspace/projects/${project.id}`}
                  key={project.id}
                  className="row-between"
                  style={{ padding: '10px 0', borderTop: '1px solid var(--line)' }}
                >
                  <span style={{ fontSize: 14 }}>{project.title}</span>
                  <span className="row">
                    <Badge value={project.stage} />
                    <span className="tiny muted">{project.progress}%</span>
                  </span>
                </Link>
              ))}
              {!labDetail.projects.length && <Empty>No projects in this lab.</Empty>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
