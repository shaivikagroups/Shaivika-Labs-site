import Link from 'next/link';
import { notFound } from 'next/navigation';
import { safeGet } from '../../lib/api';
import { Avatar, Badge, Empty, Progress, label, plural } from '../../components/ui';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { id } = await params;
  const data = await safeGet(`/public/labs/${id}`);
  return { title: `${data?.lab?.name || 'Lab'} — SHAIVIKA LABS` };
}

export default async function PublicLabPage({ params }) {
  const { id } = await params;
  const data = await safeGet(`/public/labs/${id}`);
  if (!data?.lab) notFound();

  const { lab, members = [], projects = [] } = data;

  return (
    <>
      <section className="page-head">
        <div className="container">
          <Link href="/about" className="tiny muted">
            ← All labs
          </Link>
          <div className="row mt-3">
            <span className="badge badge-blue">{lab.domain}</span>
            <Badge value={lab.status} tone="green" />
          </div>
          <h1 className="mt-3">{lab.name}</h1>
          <p style={{ maxWidth: 800 }}>{lab.description || 'No description yet.'}</p>
          {lab.mission && (
            <p className="small mt-2" style={{ maxWidth: 800, color: '#2c3a55' }}>
              <strong>Mission:</strong> {lab.mission}
            </p>
          )}
          <div className="row mt-3">
            <span className="badge">{plural(projects.length, 'project')}</span>
            <span className="badge">{plural(members.length, 'member')}</span>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 28 }}>
        <div className="container split">
          <div className="panel">
            <div className="panel-head">
              <h2>Projects</h2>
            </div>
            <div className="panel-body stack">
              {projects.map((project) => (
                <Link
                  href={`/experiments/${project.id}`}
                  key={project.id}
                  className="row-between"
                  style={{ padding: '12px 0', borderBottom: '1px solid var(--line)' }}
                >
                  <div style={{ maxWidth: 420 }}>
                    <strong style={{ fontSize: 14 }}>{project.title}</strong>
                    <div className="tiny muted">{project.summary}</div>
                  </div>
                  <div className="row">
                    <Badge value={project.stage} />
                    <span className="tiny muted">{project.progress}%</span>
                  </div>
                </Link>
              ))}
              {!projects.length && <Empty>No public projects in this lab yet.</Empty>}
            </div>
          </div>

          <div className="panel">
            <div className="panel-head">
              <h2>Team</h2>
            </div>
            <div className="panel-body stack">
              {members.map((member) => (
                <div className="row-between" key={member.id}>
                  <div className="row">
                    <Avatar name={member.name} />
                    <div>
                      <strong style={{ fontSize: 13.5 }}>{member.name}</strong>
                      <div className="tiny muted">{member.headline || 'Lab member'}</div>
                    </div>
                  </div>
                  <Badge value={member.lab_role} tone="blue" />
                </div>
              ))}
              {!members.length && <Empty>No members listed.</Empty>}
              <p className="tiny muted mt-3">
                Full profiles, tasks and resource bookings are inside the secure workspace.
              </p>
              <Link href="/login" className="btn btn-ghost btn-sm">
                Sign in to the workspace
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
