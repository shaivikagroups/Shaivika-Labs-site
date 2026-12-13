'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { api } from '../../../lib/api';
import { useAuth } from '../../../components/AuthProvider';
import { Avatar, Badge, Empty, Progress, label } from '../../../components/ui';
import { PageLoading } from '../../../components/Motion';
import { IconCheck, IconPlus, IconTrash, IconUpload, IconX } from '../../../components/icons';

const STAGES = ['PLANNING', 'RESEARCH', 'PROTOTYPE', 'PILOT', 'COMPLETED'];
const TASK_STATUSES = ['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE'];

export default function ProjectDetailPage() {
  const { id } = useParams();
  const { user, ready } = useAuth();

  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  const [taskForm, setTaskForm] = useState({ title: '', priority: 'MEDIUM', assignee_email: '', due_date: '' });
  const [updateForm, setUpdateForm] = useState({ summary: '', progress: 0 });
  const [memberEmail, setMemberEmail] = useState('');
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [editForm, setEditForm] = useState({ title: '', summary: '' });
  const [showEdit, setShowEdit] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api(`/workspace/projects/${id}`);
      setData(res);
      setUpdateForm((f) => ({ ...f, progress: res.project.progress }));
      setEditForm({ title: res.project.title, summary: res.project.summary || '' });
      setError('');
      const fileData = await api(`/uploads?project_id=${id}`).catch(() => ({ files: [] }));
      setFiles(fileData.files || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (user) load();
  }, [user, load]);

  if (!ready || loading) return <PageLoading text="Loading project…" />;

  if (!user) {
    return (
      <div className="container" style={{ padding: '90px 24px' }}>
        <div className="card" style={{ maxWidth: 520, margin: '0 auto', textAlign: 'center' }}>
          <h2>Sign in to open this project</h2>
          <Link href="/login" className="btn btn-primary mt-3">
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="container" style={{ padding: '60px 24px' }}>
        <div className="form-error">{error}</div>
        <Link href="/workspace" className="btn btn-ghost mt-3">
          Back to workspace
        </Link>
      </div>
    );
  }

  if (!data) return null;

  const { project, tasks, members, updates, allocations } = data;
  const canEdit = user.role === 'ADMIN' || project.owner_id === user.id;

  async function changeStage(stage) {
    try {
      const res = await api(`/workspace/projects/${project.id}`, { method: 'PATCH', body: { stage } });
      setData({ ...data, project: { ...project, ...res.project } });
      setMessage('Stage updated.');
    } catch (err) {
      setError(err.message);
    }
  }

  async function addTask(event) {
    event.preventDefault();
    setError('');
    try {
      await api(`/workspace/projects/${project.id}/tasks`, { method: 'POST', body: taskForm });
      setTaskForm({ title: '', priority: 'MEDIUM', assignee_email: '', due_date: '' });
      setMessage('Task added.');
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function changeTaskStatus(task, status) {
    try {
      await api(`/workspace/tasks/${task.id}`, { method: 'PATCH', body: { status } });
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function addUpdate(event) {
    event.preventDefault();
    setError('');
    try {
      await api(`/workspace/projects/${project.id}/updates`, {
        method: 'POST',
        body: { summary: updateForm.summary, progress: Number(updateForm.progress) },
      });
      setUpdateForm({ summary: '', progress: updateForm.progress });
      setMessage('Progress posted.');
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function addMember(event) {
    event.preventDefault();
    setError('');
    try {
      await api(`/workspace/projects/${project.id}/members`, {
        method: 'POST',
        body: { email: memberEmail },
      });
      setMemberEmail('');
      setMessage('Member added.');
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteTask(task) {
    if (!confirm(`Delete the task "${task.title}"?`)) return;
    try {
      await api(`/workspace/tasks/${task.id}`, { method: 'DELETE' });
      setMessage('Task deleted.');
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function removeMember(member) {
    if (!confirm(`Remove ${member.name} from this project?`)) return;
    try {
      await api(`/workspace/projects/${project.id}/members/${member.id}`, { method: 'DELETE' });
      setMessage('Member removed.');
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function saveEdit(event) {
    event.preventDefault();
    try {
      const res = await api(`/workspace/projects/${project.id}`, { method: 'PATCH', body: editForm });
      setData({ ...data, project: { ...project, ...res.project } });
      setShowEdit(false);
      setMessage('Project saved.');
    } catch (err) {
      setError(err.message);
    }
  }

  async function uploadFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('project_id', project.id);
      await api('/uploads', { method: 'POST', form });
      setMessage(`${file.name} uploaded.`);
      const fileData = await api(`/uploads?project_id=${project.id}`);
      setFiles(fileData.files || []);
    } catch (err) {
      setError(err.message);
    } finally {
      event.target.value = '';
      setUploading(false);
    }
  }

  async function deleteFile(file) {
    if (!confirm(`Delete ${file.filename}?`)) return;
    try {
      await api(`/uploads/${file.id}`, { method: 'DELETE' });
      setFiles((list) => list.filter((f) => f.id !== file.id));
      setMessage('File deleted.');
    } catch (err) {
      setError(err.message);
    }
  }

  async function decideAllocation(allocation, status) {
    try {
      await api(`/workspace/allocations/${allocation.id}`, { method: 'PATCH', body: { status } });
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="app-head">
        <div className="container">
          <Link href="/workspace" className="tiny muted">
            ← Back to workspace
          </Link>
          <div className="row-between" style={{ padding: '14px 0 20px' }}>
            <div>
              <div className="row">
                <Badge value={project.stage} />
                <Badge value={project.status} tone={project.status === 'ACTIVE' ? 'green' : 'amber'} />
                <span className="tiny muted">{project.domain}</span>
              </div>
              <h1 className="mt-3" style={{ fontSize: 30 }}>{project.title}</h1>
              <p className="muted mt-2" style={{ maxWidth: 720 }}>{project.summary}</p>
            </div>
            <div style={{ minWidth: 220 }}>
              <div className="row-between tiny muted">
                <span>Progress</span>
                <span>{project.progress}%</span>
              </div>
              <div className="mt-2">
                <Progress value={project.progress} tone={project.progress > 70 ? 'green' : ''} />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container app-body">
        {error && <div className="form-error">{error}</div>}
        {message && <div className="form-ok">{message}</div>}

        <div className="split">
          <div className="stack">
            <div className="panel">
              <div className="panel-head">
                <h2>Tasks</h2>
                <span className="small muted">
                  {tasks.filter((t) => t.status === 'DONE').length}/{tasks.length} done
                </span>
              </div>
              <div className="panel-body tight">
                {tasks.map((task) => (
                  <div className="task-row" key={task.id}>
                    <div>
                      <strong style={{ fontSize: 14 }}>{task.title}</strong>
                      <div className="tiny muted">
                        {task.assignee_name || 'Unassigned'}
                        {task.due_date ? ` · due ${task.due_date}` : ''}
                      </div>
                    </div>
                    <Badge value={task.priority} />
                    <select
                      value={task.status}
                      onChange={(e) => changeTaskStatus(task, e.target.value)}
                    >
                      {TASK_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {label(status)}
                        </option>
                      ))}
                    </select>
                    {(canEdit || task.assignee_id === user.id) && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        title="Delete task"
                        onClick={() => deleteTask(task)}
                      >
                        <IconX size={14} />
                      </button>
                    )}
                  </div>
                ))}
                {!tasks.length && <Empty>No tasks yet.</Empty>}
              </div>
            </div>

            <form className="panel" onSubmit={addTask}>
              <div className="panel-head">
                <h2>Add a task</h2>
              </div>
              <div className="panel-body">
                <div className="form-grid">
                  <div className="field">
                    <label>Title</label>
                    <input
                      value={taskForm.title}
                      onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                      required
                    />
                  </div>
                  <div className="field">
                    <label>Assignee email</label>
                    <input
                      type="email"
                      value={taskForm.assignee_email}
                      onChange={(e) => setTaskForm({ ...taskForm, assignee_email: e.target.value })}
                      placeholder="sneha@shaivika.dev"
                    />
                  </div>
                  <div className="field">
                    <label>Priority</label>
                    <select
                      value={taskForm.priority}
                      onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}
                    >
                      {['LOW', 'MEDIUM', 'HIGH'].map((p) => (
                        <option key={p} value={p}>
                          {label(p)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label>Due date</label>
                    <input
                      type="date"
                      value={taskForm.due_date}
                      onChange={(e) => setTaskForm({ ...taskForm, due_date: e.target.value })}
                    />
                  </div>
                </div>
                <button className="btn btn-primary">
                  <IconPlus size={15} /> Add task
                </button>
              </div>
            </form>

            <form className="panel" onSubmit={addUpdate}>
              <div className="panel-head">
                <h2>Post a progress update</h2>
              </div>
              <div className="panel-body">
                <div className="field">
                  <label>What changed?</label>
                  <textarea
                    rows={3}
                    value={updateForm.summary}
                    onChange={(e) => setUpdateForm({ ...updateForm, summary: e.target.value })}
                    placeholder="Test result, blocker, next step…"
                    required
                  />
                </div>
                <div className="field">
                  <label>Progress: {updateForm.progress}%</label>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={updateForm.progress}
                    onChange={(e) => setUpdateForm({ ...updateForm, progress: e.target.value })}
                  />
                </div>
                <button className="btn btn-primary">
                  <IconCheck size={15} /> Post update
                </button>
              </div>
            </form>

            <div className="panel">
              <div className="panel-head">
                <h2>Progress history</h2>
              </div>
              <div className="panel-body">
                {updates.map((update) => (
                  <div className="comment" key={update.id}>
                    <Avatar name={update.user_name || 'Member'} />
                    <div style={{ flex: 1 }}>
                      <div className="row-between">
                        <strong style={{ fontSize: 13.5 }}>{update.user_name || 'Member'}</strong>
                        <span className="tiny muted">
                          {new Date(update.created_at).toLocaleString()}
                        </span>
                      </div>
                      <p className="small mt-2" style={{ color: '#2c3a55' }}>{update.summary}</p>
                      <div className="row mt-2">
                        <Badge value={`${update.progress}%`} tone="blue" />
                      </div>
                    </div>
                  </div>
                ))}
                {!updates.length && <Empty>No updates yet.</Empty>}
              </div>
            </div>
          </div>

          <div className="stack">
            <div className="panel">
              <div className="panel-head">
                <h2>Project details</h2>
                {canEdit && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setShowEdit(!showEdit)}
                  >
                    {showEdit ? 'Close' : 'Edit'}
                  </button>
                )}
              </div>
              <div className="panel-body">
                {showEdit && canEdit && (
                  <form onSubmit={saveEdit} className="mb-3">
                    <div className="field">
                      <label>Title</label>
                      <input
                        value={editForm.title}
                        onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                        required
                      />
                    </div>
                    <div className="field">
                      <label>Summary</label>
                      <textarea
                        rows={3}
                        value={editForm.summary}
                        onChange={(e) => setEditForm({ ...editForm, summary: e.target.value })}
                      />
                    </div>
                    <button className="btn btn-primary btn-sm">
                      <IconCheck size={15} /> Save changes
                    </button>
                  </form>
                )}
                <div className="stack small">
                  <div className="row-between">
                    <span className="muted">Lab</span>
                    <span>{project.lab_name || 'Independent'}</span>
                  </div>
                  <div className="row-between">
                    <span className="muted">Lead</span>
                    <span>{project.owner_name || '—'}</span>
                  </div>
                  <div className="row-between">
                    <span className="muted">Start</span>
                    <span>{project.start_date || '—'}</span>
                  </div>
                  <div className="row-between">
                    <span className="muted">Due</span>
                    <span>{project.due_date || '—'}</span>
                  </div>
                </div>

                <div className="field mt-4">
                  <label>Stage {canEdit ? '' : '(lead only)'}</label>
                  <select
                    value={project.stage}
                    onChange={(e) => changeStage(e.target.value)}
                    disabled={!canEdit}
                  >
                    {STAGES.map((stage) => (
                      <option key={stage} value={stage}>
                        {label(stage)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="panel">
              <div className="panel-head">
                <h2>Team</h2>
              </div>
              <div className="panel-body">
                <div className="stack">
                  {members.map((member) => (
                    <div className="row-between" key={member.id}>
                      <div className="row">
                        <Avatar name={member.name} />
                        <div>
                          <strong style={{ fontSize: 13.5 }}>{member.name}</strong>
                          <div className="tiny muted">{member.headline || label(member.account_role)}</div>
                        </div>
                      </div>
                      <div className="row">
                        <Badge value={member.project_role} tone="blue" />
                        {canEdit && project.owner_id !== member.id && (
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            title="Remove from project"
                            onClick={() => removeMember(member)}
                          >
                            <IconX size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                  {!members.length && <Empty>No members.</Empty>}
                </div>
                {canEdit && (
                  <form onSubmit={addMember} className="mt-4">
                    <div className="field">
                      <label>Add by email</label>
                      <input
                        type="email"
                        value={memberEmail}
                        onChange={(e) => setMemberEmail(e.target.value)}
                        placeholder="kiran@shaivika.dev"
                        required
                      />
                    </div>
                    <button className="btn btn-ghost btn-sm">Add member</button>
                  </form>
                )}
              </div>
            </div>

            <div className="panel">
              <div className="panel-head">
                <h2>Resources</h2>
              </div>
              <div className="panel-body">
                {allocations.map((allocation) => (
                  <div className="row-between" key={allocation.id} style={{ padding: '8px 0', borderBottom: '1px solid #eef2f9' }}>
                    <div>
                      <strong style={{ fontSize: 13.5 }}>{allocation.resource_name}</strong>
                      <div className="tiny muted">
                        {allocation.quantity} × {allocation.user_name || 'team'}
                      </div>
                    </div>
                    <div className="row">
                      <Badge value={allocation.status} />
                      {canEdit && allocation.status === 'REQUESTED' && (
                        <>
                          <button
                            className="btn btn-sm"
                            onClick={() => decideAllocation(allocation, 'APPROVED')}
                          >
                            Approve
                          </button>
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => decideAllocation(allocation, 'REJECTED')}
                          >
                            Reject
                          </button>
                        </>
                      )}
                      {canEdit && allocation.status === 'APPROVED' && (
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => decideAllocation(allocation, 'RETURNED')}
                        >
                          Mark returned
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {!allocations.length && <Empty>No resources allocated.</Empty>}
                <Link href="/workspace" className="btn btn-ghost btn-sm mt-3">
                  Request from resources tab
                </Link>
              </div>
            </div>

            <div className="panel">
              <div className="panel-head">
                <h2>Files</h2>
                <label className="btn btn-ghost btn-sm" style={{ cursor: 'pointer' }}>
                  <IconUpload size={15} /> {uploading ? 'Uploading…' : 'Upload'}
                  <input
                    type="file"
                    onChange={uploadFile}
                    disabled={uploading}
                    style={{ display: 'none' }}
                  />
                </label>
              </div>
              <div className="panel-body">
                <div className="stack">
                  {files.map((file) => (
                    <div className="row-between" key={file.id}>
                      <div style={{ maxWidth: 240 }}>
                        <a href={file.url} target="_blank" rel="noreferrer" style={{ fontSize: 13.5 }}>
                          {file.filename}
                        </a>
                        <div className="tiny muted">
                          {Math.max(1, Math.round(file.size / 1024))} KB ·{' '}
                          {new Date(file.created_at).toLocaleDateString()}
                        </div>
                      </div>
                      {(file.uploaded_by === user.id || user.role === 'ADMIN') && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          title="Delete file"
                          onClick={() => deleteFile(file)}
                        >
                          <IconTrash size={14} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                {!files.length && (
                  <Empty>No files yet. Upload a report, photo or data sheet (max 10 MB).</Empty>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
