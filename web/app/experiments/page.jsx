import Link from 'next/link';
import { safeGet } from '../lib/api';
import { Badge, Progress } from '../components/ui';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Experiments & initiatives — SHAIVIKA LABS' };

export default async function ExperimentsPage() {
  const data = await safeGet('/public/experiments?limit=50');
  const experiments = data?.experiments || [];

  return (
    <>
      <section className="page-head">
        <div className="container">
          <span className="eyebrow">Experiments & initiatives · {experiments.length} live</span>
          <h1 className="mt-3">What the labs are working on now</h1>
          <p>
            Every experiment shows its lab, its stage and its progress. These numbers come from
            the same projects the teams update in the workspace.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container grid-2">
          {experiments.map((project) => (
            <Link href={`/experiments/${project.id}`} className="card" key={project.id}>
              <div className="row-between">
                <Badge value={project.stage} />
                <span className="tiny muted">{project.domain}</span>
              </div>
              <h3 className="mt-3">{project.title}</h3>
              <p>{project.summary}</p>
              <div className="row mt-3 tiny muted">
                <span>{project.lab_name || 'Independent'}</span>
                <span>·</span>
                <span>Lead: {project.owner_name || '—'}</span>
              </div>
              <div className="mt-3">
                <div className="row-between tiny muted">
                  <span>Progress</span>
                  <span>{project.progress}%</span>
                </div>
                <div className="mt-2">
                  <Progress value={project.progress} tone={project.progress > 70 ? 'green' : ''} />
                </div>
              </div>
              <span className="tiny muted mt-3" style={{ display: 'inline-block' }}>
                Open experiment →
              </span>
            </Link>
          ))}
          {!experiments.length && (
            <div className="card">
              <h3>No experiments to show</h3>
              <p>No experiment is open right now. Check back soon.</p>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
