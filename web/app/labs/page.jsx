import Link from 'next/link';
import { safeGet } from '../lib/api';
import { plural } from '../components/ui';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Labs — SHAIVIKA LABS' };

export default async function LabsPage() {
  const data = await safeGet('/public/labs');
  const labs = data?.labs || [];

  return (
    <>
      <section className="page-head">
        <div className="container">
          <span className="eyebrow">Labs · {labs.length} live</span>
          <h1 className="mt-3">Every lab in one place</h1>
          <p>Open a lab to see its mission, its team and the projects it runs.</p>
        </div>
      </section>

      <section className="section">
        <div className="container grid-2">
          {labs.map((lab) => (
            <Link href={`/labs/${lab.id}`} className="card" key={lab.id}>
              <div className="row-between">
                <span className="badge badge-blue">{lab.domain}</span>
                <span className="badge badge-green">{lab.status}</span>
              </div>
              <h3 className="mt-3">{lab.name}</h3>
              <p>{lab.description}</p>
              <div className="row mt-3">
                <span className="badge">{plural(lab.project_count, 'project')}</span>
                <span className="badge">{plural(lab.member_count, 'member')}</span>
              </div>
              <span className="tiny muted mt-3" style={{ display: 'inline-block' }}>
                Open lab →
              </span>
            </Link>
          ))}
          {!labs.length && (
            <div className="card">
              <h3>No labs yet</h3>
              <p>No lab is open right now. Check back soon.</p>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
