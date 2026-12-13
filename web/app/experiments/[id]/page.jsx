import Link from 'next/link';
import { notFound } from 'next/navigation';
import { safeGet } from '../../lib/api';
import { Badge, Empty, Progress, label, plural } from '../../components/ui';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { id } = await params;
  const data = await safeGet(`/public/experiments/${id}`);
  return { title: `${data?.project?.title || 'Experiment'} — SHAIVIKA LABS` };
}

export default async function ExperimentDetailPage({ params }) {
  const { id } = await params;
  const data = await safeGet(`/public/experiments/${id}`);
  if (!data?.project) notFound();

  const { project, updates = [] } = data;

  return (
    <>
      <section className="page-head">
        <div className="container">
          <Link href="/experiments" className="tiny muted">
            ← All experiments
          </Link>
          <div className="row mt-3">
            <Badge value={project.stage} />
            <Badge value={project.status} tone={project.status === 'ACTIVE' ? 'green' : 'amber'} />
            <span className="tiny muted">{project.domain}</span>
          </div>
          <h1 className="mt-3">{project.title}</h1>
          <p style={{ maxWidth: 800 }}>{project.summary || 'No summary yet.'}</p>
          <div className="row mt-3 tiny muted">
            {project.lab_id ? (
              <Link href={`/labs/${project.lab_id}`}>{project.lab_name}</Link>
            ) : (
              <span>Independent project</span>
            )}
            <span>·</span>
            <span>Lead: {project.owner_name || '—'}</span>
            <span>·</span>
            <span>{plural(project.member_count, 'member')}</span>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 28 }}>
        <div className="container split">
          <div className="stack">
            <div className="panel">
              <div className="panel-head">
                <h2>Progress</h2>
                <span className="badge badge-blue">{project.progress}%</span>
              </div>
              <div className="panel-body">
                <Progress value={project.progress} tone={project.progress > 70 ? 'green' : ''} />
                <div className="row mt-3 small muted">
                  <span>
                    {project.done_count}/{project.task_count} tasks done
                  </span>
                  {project.start_date && <span>· Started {project.start_date}</span>}
                  {project.due_date && <span>· Due {project.due_date}</span>}
                </div>
              </div>
            </div>

            <div className="panel">
              <div className="panel-head">
                <h2>Recent updates</h2>
              </div>
              <div className="panel-body">
                {updates.map((update, index) => (
                  <div className="comment" key={`${update.created_at}-${index}`}>
                    <div style={{ flex: 1 }}>
                      <div className="row-between">
                        <strong style={{ fontSize: 13.5 }}>{update.user_name || 'Member'}</strong>
                        <span className="tiny muted">
                          {new Date(update.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="small mt-2" style={{ color: '#2c3a55' }}>{update.summary}</p>
                      <Badge value={`${update.progress}%`} tone="blue" />
                    </div>
                  </div>
                ))}
                {!updates.length && <Empty>No public updates yet.</Empty>}
              </div>
            </div>
          </div>

          <div className="stack">
            <div className="panel">
              <div className="panel-head">
                <h2>Details</h2>
              </div>
              <div className="panel-body stack small">
                <div className="row-between">
                  <span className="muted">Stage</span>
                  <span>{label(project.stage)}</span>
                </div>
                <div className="row-between">
                  <span className="muted">Domain</span>
                  <span>{project.domain}</span>
                </div>
                <div className="row-between">
                  <span className="muted">Lab</span>
                  <span>{project.lab_name || 'Independent'}</span>
                </div>
                <div className="row-between">
                  <span className="muted">Team size</span>
                  <span>{project.member_count}</span>
                </div>
                <div className="row-between">
                  <span className="muted">Last change</span>
                  <span>{new Date(project.updated_at).toLocaleDateString()}</span>
                </div>
              </div>
            </div>

            <div className="panel">
              <div className="panel-body">
                <h3 style={{ fontSize: 16 }}>Join this work</h3>
                <p className="small muted mt-2">
                  Tasks, files and resource bookings live in the secure workspace. Sign in and ask
                  the lab manager for access.
                </p>
                <div className="row mt-3">
                  <Link href="/login" className="btn btn-primary btn-sm">
                    Sign in
                  </Link>
                  <Link href="/register" className="btn btn-ghost btn-sm">
                    Create account
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
