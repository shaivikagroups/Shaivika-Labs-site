import Link from 'next/link';
import { IconArrowRight, IconChart, IconLock, IconSparkle } from '../components/icons';

export const metadata = { title: 'How we work — SHAIVIKA LABS' };

const PHASES = [
  {
    step: '01',
    title: 'Explore',
    text: 'A visitor reads the domains, the experiments and the public results. No account is needed.',
  },
  {
    step: '02',
    title: 'Join',
    text: 'A student or researcher creates an account. A lab manager adds them to a lab with a clear role.',
  },
  {
    step: '03',
    title: 'Work',
    text: 'The team plans projects, splits tasks, books shared resources and posts progress updates.',
  },
  {
    step: '04',
    title: 'Innovate',
    text: 'Ideas move from idea to prototype, then to a pilot and a public showcase with feedback.',
  },
  {
    step: '05',
    title: 'Show',
    text: 'Results and analytics are open. The community can vote and comment on what to build next.',
  },
];

export default function HowWeWorkPage() {
  return (
    <>
      <section className="page-head">
        <div className="container">
          <span className="eyebrow">How we work</span>
          <h1 className="mt-3">A clear path from visit to showcase</h1>
          <p>
            Five steps and three modules. Every step has a place in the platform, so the team
            always knows where the work is.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="stack">
            {PHASES.map((phase) => (
              <article className="card" key={phase.step} style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }}>
                <div
                  className="avatar"
                  style={{ width: 52, height: 52, fontSize: 16, flex: 'none', borderRadius: 14 }}
                >
                  {phase.step}
                </div>
                <div>
                  <h3>{phase.title}</h3>
                  <p>{phase.text}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container grid-3">
          <div className="card">
            <div className="icon-badge">
              <IconLock size={19} />
            </div>
            <h3>Access is by role</h3>
            <p>
              Four roles: admin, researcher, student and community. Members see their own lab.
              Managers create projects and approve resources.
            </p>
          </div>
          <div className="card">
            <div className="icon-badge green">
              <IconChart size={19} />
            </div>
            <h3>Progress is measured</h3>
            <p>
              Finished tasks update the project percentage. Every change is written to an audit
              log, so the history stays clear.
            </p>
          </div>
          <div className="card">
            <div className="icon-badge purple">
              <IconSparkle size={19} />
            </div>
            <h3>Feedback is public</h3>
            <p>
              Anyone can vote and comment on an idea. The best ideas move up the pipeline to a
              pilot.
            </p>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="cta-band">
            <div>
              <h2>Start with the workspace</h2>
              <p>Sign in and open the lab manager dashboard.</p>
            </div>
            <Link href="/login" className="btn">
              Sign in
              <IconArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
