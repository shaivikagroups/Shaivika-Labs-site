import Link from 'next/link';
import { safeGet } from '../lib/api';
import { plural } from '../components/ui';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Domains — SHAIVIKA LABS' };

export default async function DomainsPage() {
  const [domains, experiments] = await Promise.all([
    safeGet('/public/domains'),
    safeGet('/public/experiments?limit=50'),
  ]);

  const projects = experiments?.experiments || [];

  return (
    <>
      <section className="page-head">
        <div className="container">
          <span className="eyebrow">Explore domains · {domains?.domains?.length ?? 0} live</span>
          <h1 className="mt-3">Where the lab works</h1>
          <p>
            Domains are not a marketing list. They are built from the labs in the database, so
            they change when the real work changes.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container grid-3">
          {(domains?.domains || []).map((domain) => (
            <article className="card" key={domain.domain}>
              <span className="badge badge-purple">{plural(domain.labs, 'lab')}</span>
              <h3 className="mt-3">{domain.domain}</h3>
              <p className="small muted mt-2">
                {(domain.lab_names || []).join(' · ') || 'No lab name'}
              </p>
              <div className="row mt-3">
                <span className="badge badge-blue">{plural(domain.projects, 'project')}</span>
              </div>
              <ul className="feature-list mt-3">
                {projects
                  .filter((p) => p.domain === domain.domain)
                  .slice(0, 3)
                  .map((p) => (
                    <li key={p.id}>
                      <Link href={`/experiments/${p.id}`}>{p.title}</Link>
                    </li>
                  ))}
              </ul>
            </article>
          ))}
          {!domains?.domains?.length && (
            <div className="card">
              <h3>No domains yet</h3>
              <p>No domain is active right now. Check back soon.</p>
            </div>
          )}
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="panel">
            <div className="panel-head">
              <h2>Projects across all domains</h2>
              <Link href="/experiments" className="btn btn-ghost btn-sm">
                All experiments
              </Link>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Project</th>
                    <th>Domain</th>
                    <th>Lab</th>
                    <th>Stage</th>
                    <th>Progress</th>
                  </tr>
                </thead>
                <tbody>
                  {projects.slice(0, 12).map((p) => (
                    <tr key={p.id}>
                      <td>
                        <Link href={`/experiments/${p.id}`}>
                          <strong>{p.title}</strong>
                        </Link>
                        <div className="tiny muted">{p.summary}</div>
                      </td>
                      <td>{p.domain}</td>
                      <td>{p.lab_name || '—'}</td>
                      <td>
                        <span className="badge badge-blue">{p.stage}</span>
                      </td>
                      <td style={{ minWidth: 120 }}>
                        <div className="progress">
                          <i style={{ width: `${p.progress}%` }} />
                        </div>
                        <div className="tiny muted mt-2">{p.progress}%</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!projects.length && <div className="empty">No public projects yet.</div>}
          </div>
        </div>
      </section>
    </>
  );
}
