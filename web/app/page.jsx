import Link from 'next/link';
import { safeGet } from './lib/api';
import { plural } from './components/ui';
import { LivePipeline, LiveStats } from './components/LiveCounts';
import { OrbitMotion } from './components/Motion';
import {
  IconArrowRight,
  IconBulb,
  IconChart,
  IconCloud,
  IconDatabase,
  IconGrid,
  IconLink as IconApi,
  IconLock,
  IconSparkle,
} from './components/icons';

export const dynamic = 'force-dynamic';

const MODULES = [
  {
    tone: 'blue',
    Icon: IconGrid,
    tag: 'Module 1',
    title: 'Public website',
    subtitle: 'Explore & discover',
    href: '/about',
    cta: 'Visit the website',
    features: [
      'About the lab',
      'Explore domains',
      'Experiments & initiatives',
      'How we work',
      'Community',
      'Contact',
    ],
    steps: ['Visit website', 'Explore content', 'Join community', 'Get in touch'],
  },
  {
    tone: 'green',
    Icon: IconLock,
    tag: 'Module 2',
    title: 'Secure lab workspace',
    subtitle: 'Collaborate & work',
    href: '/workspace',
    cta: 'Open the workspace',
    features: [
      'Lab manager dashboard',
      'Collaboration tools',
      'Project management',
      'Resource allocation',
      'Progress tracking',
      'Security & access control',
    ],
    steps: ['Sign in', 'Create / join lab', 'Collaborate & work', 'Track progress'],
  },
  {
    tone: 'purple',
    Icon: IconBulb,
    tag: 'Module 3',
    title: 'Innovation workspace',
    subtitle: 'Build & showcase',
    href: '/innovation',
    cta: 'Submit an idea',
    features: [
      'Innovation projects',
      'Idea submission',
      'Prototype development',
      'MVP & pilot',
      'Showcase & feedback',
      'Analytics & reports',
    ],
    steps: ['Submit idea', 'Develop prototype', 'Run pilot / test', 'Showcase results'],
  },
];

export default async function HomePage() {
  const [stats, domains, ideas] = await Promise.all([
    safeGet('/public/stats'),
    safeGet('/public/domains'),
    safeGet('/ideas'),
  ]);

  const pipeline = ideas?.pipeline || {};
  const domainList = (domains?.domains || []).slice(0, 4);

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <span className="eyebrow">SHAIVIKA LABS · Build → Collaborate → Innovate</span>
            <h1>
              A smarter platform for <span>learning, research</span> and innovation.
            </h1>
            <p className="lead">
              Explore the lab, work with your team in a secure workspace and take ideas all the
              way to a pilot and a public showcase. One platform for students, researchers,
              mentors and the community.
            </p>
            <div className="hero-actions">
              <Link href="/innovation" className="btn btn-primary btn-lg">
                <IconSparkle size={17} />
                Submit an idea
              </Link>
              <Link href="/workspace" className="btn btn-ghost btn-lg">
                Open lab workspace
                <IconArrowRight size={16} />
              </Link>
            </div>
          </div>

          <div className="hero-panel">
            <OrbitMotion className="hpanel-orbit" />
            <div className="hero-panel-head">
              <span>Innovation pipeline</span>
              <span className="badge badge-green">Live</span>
            </div>
            <LivePipeline initial={pipeline} />
            <div className="mt-4 stack">
              {!ideas?.ideas?.length && <p className="tiny muted">No ideas yet.</p>}
              {(ideas?.ideas || []).slice(0, 3).map((idea) => (
                <Link
                  key={idea.id}
                  href={`/innovation/${idea.id}`}
                  className="row-between"
                  style={{ padding: '10px 0', borderTop: '1px solid var(--line)' }}
                >
                  <div>
                    <strong style={{ fontSize: 14 }}>{idea.title}</strong>
                    <div className="tiny muted">
                      {idea.domain} · by {idea.author_name || 'a member'}
                    </div>
                  </div>
                  <span className="badge badge-blue">
                    {plural(idea.votes, 'vote')}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <LiveStats initial={stats || {}} />
        </div>
      </section>

      <section className="section" style={{ paddingTop: 8 }}>
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">Three modules, one platform</span>
            <h2 className="mt-3">From a first visit to a finished showcase.</h2>
            <p>
              Each module has its own job. They share one database, one login and one set of
              analytics, so nothing is copied by hand.
            </p>
          </div>

          <div className="grid-3">
            {MODULES.map((module) => (
              <article key={module.title} className={`card accent-top ${module.tone === 'blue' ? '' : module.tone}`}>
                <div className={`icon-badge ${module.tone === 'blue' ? '' : module.tone}`}>
                  <module.Icon size={20} />
                </div>
                <span className="tiny muted" style={{ letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                  {module.tag}
                </span>
                <h3 className="mt-2">{module.title}</h3>
                <p>{module.subtitle}</p>
                <ul className={`feature-list ${module.tone === 'blue' ? '' : module.tone}`}>
                  {module.features.map((feature) => (
                    <li key={feature}>{feature}</li>
                  ))}
                </ul>
                <div className="steps">
                  {module.steps.map((step, index) => (
                    <div className="step" key={step}>
                      <b>{index + 1}. {step}</b>
                    </div>
                  ))}
                </div>
                <Link href={module.href} className="btn btn-ghost btn-sm mt-4">
                  {module.cta}
                  <IconArrowRight size={15} />
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="services-strip">
            {[
              [IconDatabase, 'Database', 'Users, projects, data'],
              [IconCloud, 'Media storage', 'Images and files'],
              [IconApi, 'APIs & integrations', 'External services'],
              [IconLock, 'Authentication', 'Secure access'],
              [IconChart, 'Analytics & monitoring', 'Usage and performance'],
            ].map(([Icon, title, text]) => (
              <div key={title}>
                <div className="icon-badge">
                  <Icon size={17} />
                </div>
                <h4>{title}</h4>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="section-head">
            <h2>Active domains</h2>
            <p>Every lab and project belongs to a domain, so the site always shows current work.</p>
          </div>
          <div className="grid-4">
            {domainList.length === 0 ? (
              <div className="card">
                <h3>No domain is active</h3>
                <p>Domain data appears here as soon as a lab starts work.</p>
              </div>
            ) : (
              domainList.map((domain) => (
                <Link href="/domains" className="card" key={domain.domain}>
                  <span className="badge badge-blue">{plural(domain.projects, 'project')}</span>
                  <h3 className="mt-3">{domain.domain}</h3>
                  <p>
                    {plural(domain.labs, 'lab')} ·{' '}
                    {(domain.lab_names || []).join(', ')}
                  </p>
                </Link>
              ))
            )}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="cta-band">
            <div>
              <h2>Have an idea that needs a lab?</h2>
              <p>
                Submit it in two minutes. The team reviews it, adds feedback and moves the best
                ideas to a prototype and a pilot.
              </p>
            </div>
            <div className="row">
              <Link href="/innovation" className="btn">
                Submit an idea
              </Link>
              <Link href="/how-we-work" className="btn btn-ghost">
                How we work
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
