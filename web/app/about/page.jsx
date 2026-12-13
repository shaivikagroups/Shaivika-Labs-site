import Link from 'next/link';
import { safeGet } from '../lib/api';
import { IconArrowRight, IconCompass, IconSparkle } from '../components/icons';
import { plural } from '../components/ui';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'About the lab — SHAIVIKA LABS' };

export default async function AboutPage() {
  const labs = await safeGet('/public/labs');

  return (
    <>
      <section className="page-head">
        <div className="container">
          <span className="eyebrow">About the lab</span>
          <h1 className="mt-3">A lab built for people who want to build.</h1>
          <p>
            SHAIVIKA LABS is a shared research and innovation space. Students, researchers,
            mentors and the community work in the same place. We keep the work open, the access
            clear and the results visible.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container grid-2">
          <div className="card">
            <div className="icon-badge">
              <IconSparkle size={19} />
            </div>
            <h3>Our mission</h3>
            <p>
              Make research and innovation practical for everyone. A good idea should not wait
              for a big budget. It needs a clear path, a small team and honest feedback.
            </p>
          </div>
          <div className="card">
            <div className="icon-badge green">
              <IconCompass size={19} />
            </div>
            <h3>How we are different</h3>
            <p>
              The public site, the lab workspace and the innovation workspace share one database.
              A project that starts as an idea appears in the workspace and later in the
              showcase, without any copy and paste.
            </p>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="section-head">
            <h2>Our labs</h2>
            <p>Each lab has a domain, a manager, a team and a set of projects.</p>
          </div>
          <div className="grid-2">
            {(labs?.labs || []).map((lab) => (
              <Link href={`/labs/${lab.id}`} className="card" key={lab.id}>
                <div className="row-between">
                  <span className="badge badge-blue">{lab.domain}</span>
                  <span className="badge badge-green">{lab.status}</span>
                </div>
                <h3 className="mt-3">{lab.name}</h3>
                <p>{lab.description}</p>
                <p className="small mt-3" style={{ color: '#2c3a55' }}>
                  <strong>Mission:</strong> {lab.mission}
                </p>
                <div className="row mt-3">
                  <span className="badge">{plural(lab.project_count, 'project')}</span>
                  <span className="badge">{plural(lab.member_count, 'member')}</span>
                </div>
                <span className="tiny muted mt-3" style={{ display: 'inline-block' }}>
                  Open lab →
                </span>
              </Link>
            ))}
            {!labs?.labs?.length && (
              <div className="card">
                <h3>No labs yet</h3>
                <p>No lab is open right now. Check back soon.</p>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="cta-band">
            <div>
              <h2>Join the lab</h2>
              <p>Create an account as a student, researcher or community member.</p>
            </div>
            <Link href="/register" className="btn">
              Create an account
              <IconArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
