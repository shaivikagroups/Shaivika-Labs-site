import Link from 'next/link';
import { safeGet } from '../lib/api';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Showcase — SHAIVIKA LABS' };

export default async function ShowcasePage() {
  const data = await safeGet('/public/showcase');
  const showcases = data?.showcases || [];

  return (
    <>
      <section className="page-head">
        <div className="container">
          <span className="eyebrow">Showcase & feedback · {showcases.length} published</span>
          <h1 className="mt-3">Results from the labs</h1>
          <p>
            A showcase is published by the idea author after a pilot. It stays open for comments
            and votes from the community.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container grid-2">
          {showcases.map((item) => (
            <article className="card" key={item.id}>
              <div className="row-between">
                <span className="badge badge-green">{item.domain}</span>
                <span className="tiny muted">by {item.author_name || 'a member'}</span>
              </div>
              <h3 className="mt-3">{item.title}</h3>
              <p>{item.description}</p>
              <div className="row mt-4">
                {item.demo_url && (
                  <a href={item.demo_url} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
                    Open demo ↗
                  </a>
                )}
                <Link href={`/innovation/${item.idea_id}`} className="btn btn-ghost btn-sm">
                  View idea
                </Link>
              </div>
            </article>
          ))}
          {!showcases.length && (
            <div className="card">
              <h3>No showcases yet</h3>
              <p>Publish a showcase from an idea page. It appears here and on the home page.</p>
            </div>
          )}
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="cta-band">
            <div>
              <h2>Publish your result</h2>
              <p>Sign in, open your idea and add a showcase link. The team reviews it once.</p>
            </div>
            <Link href="/innovation" className="btn">
              Go to the innovation board
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
