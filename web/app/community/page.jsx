import Link from 'next/link';
import { safeGet } from '../lib/api';
import { Avatar, Badge, plural } from '../components/ui';
import { IconArrowRight, IconUsers, IconSparkle, IconStar } from '../components/icons';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Community — SHAIVIKA LABS' };

export default async function CommunityPage() {
  const [labs, ideas] = await Promise.all([safeGet('/public/labs'), safeGet('/ideas?sort=votes')]);

  return (
    <>
      <section className="page-head">
        <div className="container">
          <span className="eyebrow">
            Community · {labs?.labs?.length ?? 0} labs · {ideas?.ideas?.length ?? 0} ideas
          </span>
          <h1 className="mt-3">The people behind the work</h1>
          <p>
            Researchers, students, mentors and community members work together. Anyone can join
            a discussion on the innovation board.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container grid-2">
          <div className="panel">
            <div className="panel-head">
              <h2>Most supported ideas</h2>
              <Link href="/innovation" className="btn btn-ghost btn-sm">
                Open board
              </Link>
            </div>
            <div className="panel-body">
              <div className="stack">
                {(ideas?.ideas || []).slice(0, 5).map((idea) => (
                  <div className="row-between" key={idea.id}>
                    <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                      <Avatar name={idea.author_name || 'Member'} />
                      <div>
                        <Link href={`/innovation/${idea.id}`}>
                          <strong style={{ fontSize: 14 }}>{idea.title}</strong>
                        </Link>
                        <div className="tiny muted">
                          {idea.author_name || 'Member'} · {idea.domain}
                        </div>
                      </div>
                    </div>
                    <div className="row">
                      <Badge value={idea.stage} />
                      <span className="badge badge-blue">{plural(idea.votes, 'vote')}</span>
                    </div>
                  </div>
                ))}
              </div>
              {!ideas?.ideas?.length && <div className="empty">The board is empty.</div>}
            </div>
          </div>

          <div className="stack">
            <div className="card">
              <div className="icon-badge">
                <IconUsers size={19} />
              </div>
              <h3>Join a lab</h3>
              <p>
                Create an account and ask a lab manager to add you. Each lab keeps its own
                members, projects and resources.
              </p>
              <Link href="/register" className="btn btn-primary btn-sm mt-3">
                Create an account
                <IconArrowRight size={15} />
              </Link>
            </div>
            <div className="card">
              <div className="icon-badge green">
                <IconStar size={19} />
              </div>
              <h3>Mentor a team</h3>
              <p>
                Researchers can take the mentor role in a lab. Mentors review progress and
                approve resource requests.
              </p>
            </div>
            <div className="card">
              <div className="icon-badge purple">
                <IconSparkle size={19} />
              </div>
              <h3>Share feedback</h3>
              <p>
                Vote and comment on ideas. Feedback is part of the record, and it helps the team
                choose the next pilot.
              </p>
              <Link href="/innovation" className="btn btn-ghost btn-sm mt-3">
                See ideas
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="panel">
            <div className="panel-head">
              <h2>Active labs and their teams</h2>
            </div>
            <div className="panel-body">
              <div className="grid-2">
                {(labs?.labs || []).map((lab) => (
                  <Link key={lab.id} href={`/labs/${lab.id}`} className="card" style={{ boxShadow: 'none' }}>
                    <div className="row-between">
                      <h3 style={{ fontSize: 16 }}>{lab.name}</h3>
                      <Badge value={lab.status} />
                    </div>
                    <p className="small mt-2">{lab.description}</p>
                    <div className="row mt-3">
                      <span className="badge">{plural(lab.member_count, 'member')}</span>
                      <span className="badge">{plural(lab.project_count, 'project')}</span>
                      <span className="badge badge-blue">{lab.domain}</span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
