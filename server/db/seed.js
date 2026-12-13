// Demo data for SHAIVIKA LABS. Run: npm run db:init && npm run db:seed
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { newId as id, pool } from '../src/db.js';

// Demo password comes from the environment. There is no default.
const PASSWORD = process.env.SEED_PASSWORD || '';

// The seed deletes every row in every table, so it must never touch a live database.
if (process.env.NODE_ENV === 'production') {
  console.error('[seed] refused: NODE_ENV is production. This script deletes all data.');
  process.exit(1);
}
if (PASSWORD.length < 8) {
  console.error('[seed] refused: set SEED_PASSWORD with at least 8 characters.');
  console.error('[seed] example: SEED_PASSWORD="demo-pass-123" npm run db:seed');
  process.exit(1);
}
const hash = await bcrypt.hash(PASSWORD, 10);
const now = new Date();
const days = (n) => new Date(now.getTime() + n * 86400000).toISOString();

/*
 * Accounts
 * --------
 * Local mode: the seed creates password logins in the users table.
 * Supabase mode: the seed creates real Supabase Auth users with the demo
 * password, then keeps a profile row with the same id.
 */
const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const useSupabaseAuth = Boolean(SUPABASE_URL && SERVICE_KEY);

const DEMO_USERS = [
  ['Aarav Mehta', 'admin@shaivika.dev', 'ADMIN', 'Lab Manager, SHAIVIKA LABS'],
  ['Priya Nair', 'priya@shaivika.dev', 'RESEARCHER', 'AI systems researcher'],
  ['Rohan Verma', 'rohan@shaivika.dev', 'RESEARCHER', 'Climate data scientist'],
  ['Sneha Rao', 'sneha@shaivika.dev', 'STUDENT', 'Robotics student, NIT'],
  ['Kiran Shah', 'kiran@shaivika.dev', 'STUDENT', 'Embedded systems student'],
  ['Meera Iyer', 'meera@shaivika.dev', 'COMMUNITY', 'Community builder'],
  ['Vikram Desai', 'vikram@shaivika.dev', 'RESEARCHER', 'Mentor, bio-systems'],
  ['Ananya Gupta', 'ananya@shaivika.dev', 'STUDENT', 'Design and prototyping'],
];

async function supabaseAdmin(path, options = {}) {
  const res = await fetch(`${SUPABASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      ...(options.headers || {}),
    },
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : {};
  if (!res.ok) {
    throw new Error(data.msg || data.message || data.error_description || `Supabase ${res.status}`);
  }
  return data;
}

async function resolveUsers() {
  let existing = [];
  if (useSupabaseAuth) {
    const listed = await supabaseAdmin('/auth/v1/admin/users?per_page=200');
    existing = listed.users || [];
  }

  const resolved = [];
  for (const [name, email, role, headline] of DEMO_USERS) {
    const metadata = { name, role, headline };
    let userId;

    if (useSupabaseAuth) {
      const found = existing.find((u) => (u.email || '').toLowerCase() === email);
      if (found) {
        await supabaseAdmin(`/auth/v1/admin/users/${found.id}`, {
          method: 'PUT',
          body: JSON.stringify({ password: PASSWORD, email_confirm: true, user_metadata: metadata }),
        });
        userId = found.id;
      } else {
        const created = await supabaseAdmin('/auth/v1/admin/users', {
          method: 'POST',
          body: JSON.stringify({
            email,
            password: PASSWORD,
            email_confirm: true,
            user_metadata: metadata,
          }),
        });
        userId = created.id;
      }
    } else {
      userId = id();
    }

    resolved.push({ id: userId, name, email, role, headline, password_hash: hash });
  }
  return resolved;
}

const users = await resolveUsers();
const [aarav, priya, rohan, sneha, kiran, meera, vikram, ananya] = users;

const lab = (name, slug, domain, description, mission) => ({
  id: id(),
  name,
  slug,
  domain,
  description,
  mission,
  created_by: aarav.id,
});

const aiLab = lab(
  'AI & Robotics Lab',
  'ai-robotics',
  'Artificial Intelligence',
  'Machine learning, computer vision and autonomous systems for public good.',
  'Make safe, useful robots that anyone can build on.',
);
const climateLab = lab(
  'Climate & Sustainability Lab',
  'climate-sustainability',
  'Climate',
  'Soil, water and air sensing with low-cost open hardware.',
  'Turn field data into local climate action.',
);
const bioLab = lab(
  'Bio-Systems Lab',
  'bio-systems',
  'Bio-Systems',
  'Low-cost diagnostics and lab-on-chip research for clinics.',
  'Affordable diagnostics for every primary health centre.',
);
const quantumLab = lab(
  'Quantum & Materials Lab',
  'quantum-materials',
  'Quantum & Materials',
  'Simulation and characterisation of next-generation materials.',
  'Find materials that need less energy to work.',
);
const labs = [aiLab, climateLab, bioLab, quantumLab];

const project = (o) => ({
  id: id(),
  status: 'ACTIVE',
  progress: 0,
  start_date: days(-40).slice(0, 10),
  due_date: days(45).slice(0, 10),
  ...o,
});

const p1 = project({
  lab_id: aiLab.id,
  title: 'Vision Guide for Low-Vision Users',
  summary: 'A pocket device that describes the scene in front of the user in clear speech.',
  domain: 'Artificial Intelligence',
  stage: 'PROTOTYPE',
  owner_id: priya.id,
  progress: 55,
});
const p2 = project({
  lab_id: aiLab.id,
  title: 'Autonomous Campus Rover',
  summary: 'A small rover that maps indoor routes and delivers samples between labs.',
  domain: 'Robotics',
  stage: 'RESEARCH',
  owner_id: aarav.id,
  progress: 25,
  due_date: days(60).slice(0, 10),
});
const p3 = project({
  lab_id: climateLab.id,
  title: 'Soil Moisture Sensor Network',
  summary: 'Twenty solar sensors that send soil moisture readings to a village dashboard.',
  domain: 'Climate',
  stage: 'PILOT',
  owner_id: rohan.id,
  progress: 80,
  due_date: days(20).slice(0, 10),
});
const p4 = project({
  lab_id: climateLab.id,
  title: 'Air Quality Mesh',
  summary: 'Low-cost PM2.5 nodes around schools, with a public heat map.',
  domain: 'Climate',
  stage: 'PLANNING',
  owner_id: meera.id,
  progress: 10,
});
const p5 = project({
  lab_id: bioLab.id,
  title: 'Paper-Based Water Test',
  summary: 'A strip test for nitrate levels that gives a result in eight minutes.',
  domain: 'Bio-Systems',
  stage: 'PROTOTYPE',
  owner_id: vikram.id,
  progress: 60,
});
const p6 = project({
  lab_id: quantumLab.id,
  title: 'Battery Cathode Simulator',
  summary: 'Open simulation of cathode candidates for sodium-ion cells.',
  domain: 'Quantum & Materials',
  stage: 'RESEARCH',
  owner_id: priya.id,
  progress: 35,
});
const projects = [p1, p2, p3, p4, p5, p6];

const task = (projectId, title, status, priority, assignee, dueIn, description = null) => ({
  id: id(),
  project_id: projectId,
  title,
  description,
  status,
  priority,
  assignee_id: assignee.id,
  due_date: days(dueIn).slice(0, 10),
  created_by: projectId === p1.id ? priya.id : aarav.id,
});

const tasks = [
  task(p1.id, 'Collect 500 labelled street scenes', 'DONE', 'HIGH', sneha, -10),
  task(p1.id, 'Compress the speech model to 40 MB', 'IN_PROGRESS', 'HIGH', priya, 6),
  task(p1.id, 'Run a five-user field test', 'TODO', 'MEDIUM', meera, 18),
  task(p1.id, 'Review battery use with the hardware mentor', 'REVIEW', 'MEDIUM', kiran, 3),
  task(p2.id, 'Test lidar range in the corridor', 'DONE', 'MEDIUM', kiran, -6),
  task(p2.id, 'Write the route planner service', 'IN_PROGRESS', 'HIGH', sneha, 9),
  task(p2.id, 'Prepare the safety checklist', 'TODO', 'HIGH', aarav, 12),
  task(p3.id, 'Install the last four nodes', 'DONE', 'HIGH', kiran, -3),
  task(p3.id, 'Add rain correction to the dashboard', 'IN_PROGRESS', 'MEDIUM', rohan, 5),
  task(p3.id, 'Hand over to the village committee', 'TODO', 'HIGH', rohan, 19),
  task(p4.id, 'Choose the PM2.5 sensor vendor', 'IN_PROGRESS', 'HIGH', meera, 4),
  task(p4.id, 'Map ten school sites', 'TODO', 'MEDIUM', ananya, 14),
  task(p5.id, 'Test nitrate reagent shelf life', 'DONE', 'HIGH', vikram, -8),
  task(p5.id, 'Design the strip holder', 'IN_PROGRESS', 'MEDIUM', ananya, 7),
  task(p6.id, 'Import 120 cathode structures', 'DONE', 'MEDIUM', priya, -12),
  task(p6.id, 'Compare simulated voltages with papers', 'IN_PROGRESS', 'HIGH', priya, 8),
];

const resource = (labId, name, type, quantity, unit, location, notes) => ({
  id: id(),
  lab_id: labId,
  name,
  type,
  quantity,
  unit,
  location,
  notes,
});

const resources = [
  resource(aiLab.id, 'Edge GPU workstation', 'EQUIPMENT', 2, 'unit', 'Lab A, bench 3', 'Shared for model training'),
  resource(aiLab.id, 'Jetson Nano boards', 'EQUIPMENT', 6, 'unit', 'Store room', 'For rover and vision work'),
  resource(climateLab.id, 'Solar sensor kits', 'EQUIPMENT', 25, 'kit', 'Field store', 'Four kits in reserve'),
  resource(climateLab.id, 'Field travel budget', 'BUDGET', 60000, 'INR', 'Finance', 'Q3 field visits'),
  resource(bioLab.id, 'Reagent fridge', 'EQUIPMENT', 1, 'unit', 'Lab C', 'Book two days ahead'),
  resource(quantumLab.id, 'Simulation cluster hours', 'SERVICE', 5000, 'hours', 'Cloud', 'Shared allocation'),
];

const allocation = (resourceId, projectId, userId, quantity, status, note) => ({
  id: id(),
  resource_id: resourceId,
  project_id: projectId,
  user_id: userId,
  quantity,
  status,
  note,
});

const allocations = [
  allocation(resources[1].id, p1.id, priya.id, 2, 'APPROVED', 'Vision prototype units'),
  allocation(resources[2].id, p3.id, kiran.id, 8, 'APPROVED', 'Last field batch'),
  allocation(resources[0].id, p6.id, priya.id, 1, 'REQUESTED', 'Need a GPU for three days'),
  allocation(resources[4].id, p5.id, vikram.id, 1, 'APPROVED', 'Reagent storage'),
  allocation(resources[5].id, p6.id, priya.id, 400, 'REQUESTED', 'Voltage comparison runs'),
];

const idea = (title, summary, problem, solution, domain, stage, author, labId, status = 'OPEN') => ({
  id: id(),
  title,
  summary,
  problem,
  solution,
  domain,
  stage,
  status,
  author_id: author.id,
  lab_id: labId,
});

const ideas = [
  idea(
    'Voice-First Lab Notebook',
    'A notebook that records the experiment as speech and writes a clean log.',
    'Students write notes after the work and lose detail.',
    'Record short voice notes during the work. Convert them to a structured log.',
    'Artificial Intelligence',
    'PROTOTYPE',
    priya,
    aiLab.id,
    'APPROVED',
  ),
  idea(
    'Village Water Alert',
    'Send an SMS when a sensor sees unsafe water.',
    'Villages find out about unsafe water days later.',
    'Compare sensor readings with safe limits and send an SMS to the health worker.',
    'Climate',
    'PILOT',
    rohan,
    climateLab.id,
    'APPROVED',
  ),
  idea(
    'Open Strip Reader',
    'A phone camera clip that reads paper test strips.',
    'Readers cost more than the strips.',
    'A printed clip holds the strip in fixed light. The app reads the colour.',
    'Bio-Systems',
    'SHOWCASE',
    vikram,
    bioLab.id,
    'APPROVED',
  ),
  idea(
    'Shared Equipment Calendar',
    'One calendar for every machine in every lab.',
    'People walk between labs to find a free machine.',
    'Book any machine from a single page, with a wait list.',
    'Operations',
    'IDEA',
    ananya,
    aiLab.id,
  ),
  idea(
    'Student Mentor Match',
    'Match new students with a mentor in the same domain.',
    'New students do not know who to ask.',
    'A short profile and a match to one mentor for a semester.',
    'Community',
    'IDEA',
    sneha,
    null,
  ),
  idea(
    'Sodium-Ion Cathode Explorer',
    'A browser tool that compares cathode structures.',
    'Cathode data is spread across many PDFs.',
    'A single table and chart set from open datasets, updated monthly.',
    'Quantum & Materials',
    'PROTOTYPE',
    priya,
    quantumLab.id,
  ),
  idea(
    'Rain-Safe Field Box',
    'A cheap box that keeps soil sensors dry in the monsoon.',
    'Water enters the sensor housing and breaks the board.',
    'A printed box with a breathable membrane and a drain path.',
    'Climate',
    'IDEA',
    kiran,
    climateLab.id,
  ),
  idea(
    'Robotics Safety Card',
    'A one-page safety check before every rover test.',
    'Small teams skip the safety check when they are in a hurry.',
    'A printed card, a five-minute check and a sign-off in the log.',
    'Robotics',
    'PILOT',
    aarav,
    aiLab.id,
    'APPROVED',
  ),
];

const progress = [
  [p1.id, priya.id, 'Speech model now runs offline in 1.2 seconds on the small board.', 55, -2],
  [p1.id, sneha.id, 'Labelled data set is complete and reviewed.', 45, -9],
  [p2.id, kiran.id, 'Lidar works up to 18 metres in the corridor.', 25, -4],
  [p3.id, rohan.id, 'Sixteen nodes installed. Data arrives every ten minutes.', 80, -1],
  [p5.id, vikram.id, 'Strip test gives a clear result in eight minutes.', 60, -3],
  [p6.id, priya.id, 'First 40 structures match published voltages within 4%.', 35, -5],
];

const comments = [
  [ideas[0].id, ananya.id, 'Can the log include photos? Voice plus a photo would help.', -3],
  [ideas[0].id, priya.id, 'Yes. Photo capture is in the next build.', -2],
  [ideas[1].id, meera.id, 'The village committee asked for a weekly summary too.', -4],
  [ideas[2].id, vikram.id, 'The clip files are open. Any lab can print them.', -6],
  [ideas[3].id, aarav.id, 'Start with the three machines in Lab A.', -1],
];

const showcases = [
  {
    id: id(),
    idea_id: ideas[2].id,
    title: 'Open Strip Reader: 300 tests in a clinic',
    description:
      'The printed clip and app read 300 water strips with 94% agreement against the lab meter.',
    demo_url: 'https://example.org/strip-reader',
  },
  {
    id: id(),
    idea_id: ideas[6].id,
    title: 'Rain-Safe Field Box v2',
    description: 'Printed with recycled PET. Two monsoon months, zero water damage.',
    demo_url: null,
  },
];

await pool.query('BEGIN');
try {
  await pool.query(`TRUNCATE audit_logs, files, contact_messages, showcases, comments, idea_votes,
    ideas, progress_updates, allocations, resources, tasks, project_members, projects,
    lab_members, labs, users RESTART IDENTITY CASCADE`);

  for (const u of users) {
    await pool.query(
      'INSERT INTO users (id, name, email, password_hash, role, headline) VALUES ($1,$2,$3,$4,$5,$6)',
      [u.id, u.name, u.email, u.password_hash, u.role, u.headline],
    );
  }

  for (const l of labs) {
    await pool.query(
      'INSERT INTO labs (id, name, slug, domain, description, mission, created_by) VALUES ($1,$2,$3,$4,$5,$6,$7)',
      [l.id, l.name, l.slug, l.domain, l.description, l.mission, l.created_by],
    );
  }

  const memberships = [
    [aiLab.id, priya.id, 'MANAGER'],
    [aiLab.id, sneha.id, 'MEMBER'],
    [aiLab.id, kiran.id, 'MEMBER'],
    [aiLab.id, ananya.id, 'MEMBER'],
    [climateLab.id, rohan.id, 'MANAGER'],
    [climateLab.id, meera.id, 'MEMBER'],
    [climateLab.id, kiran.id, 'MEMBER'],
    [bioLab.id, vikram.id, 'MANAGER'],
    [bioLab.id, ananya.id, 'MEMBER'],
    [quantumLab.id, priya.id, 'MENTOR'],
    [quantumLab.id, sneha.id, 'MEMBER'],
  ];
  for (const [labId, userId, role] of memberships) {
    await pool.query('INSERT INTO lab_members (lab_id, user_id, role) VALUES ($1,$2,$3)', [
      labId,
      userId,
      role,
    ]);
  }

  for (const p of projects) {
    await pool.query(
      `INSERT INTO projects (id, lab_id, title, summary, domain, stage, status, progress, owner_id, start_date, due_date)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [
        p.id,
        p.lab_id,
        p.title,
        p.summary,
        p.domain,
        p.stage,
        p.status,
        p.progress,
        p.owner_id,
        p.start_date,
        p.due_date,
      ],
    );
    await pool.query(
      `INSERT INTO project_members (project_id, user_id, role) VALUES ($1,$2,'LEAD')`,
      [p.id, p.owner_id],
    );
  }

  const contributors = [
    [p1.id, sneha.id],
    [p1.id, ananya.id],
    [p1.id, meera.id],
    [p2.id, kiran.id],
    [p3.id, kiran.id],
    [p3.id, meera.id],
    [p5.id, ananya.id],
    [p6.id, sneha.id],
  ];
  for (const [projectId, userId] of contributors) {
    await pool.query(
      `INSERT INTO project_members (project_id, user_id, role) VALUES ($1,$2,'CONTRIBUTOR')
       ON CONFLICT DO NOTHING`,
      [projectId, userId],
    );
  }

  for (const t of tasks) {
    await pool.query(
      `INSERT INTO tasks (id, project_id, title, description, status, priority, assignee_id, due_date, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [t.id, t.project_id, t.title, t.description, t.status, t.priority, t.assignee_id, t.due_date, t.created_by],
    );
  }

  for (const r of resources) {
    await pool.query(
      'INSERT INTO resources (id, lab_id, name, type, quantity, unit, location, notes) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
      [r.id, r.lab_id, r.name, r.type, r.quantity, r.unit, r.location, r.notes],
    );
  }

  for (const a of allocations) {
    await pool.query(
      'INSERT INTO allocations (id, resource_id, project_id, user_id, quantity, status, note) VALUES ($1,$2,$3,$4,$5,$6,$7)',
      [a.id, a.resource_id, a.project_id, a.user_id, a.quantity, a.status, a.note],
    );
  }

  for (const [projectId, userId, summary, pct, offset] of progress) {
    await pool.query(
      'INSERT INTO progress_updates (id, project_id, user_id, summary, progress, created_at) VALUES ($1,$2,$3,$4,$5,$6)',
      [id(), projectId, userId, summary, pct, days(offset)],
    );
  }

  for (const i of ideas) {
    await pool.query(
      `INSERT INTO ideas (id, title, summary, problem, solution, domain, stage, status, author_id, lab_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [i.id, i.title, i.summary, i.problem, i.solution, i.domain, i.stage, i.status, i.author_id, i.lab_id],
    );
  }

  const votes = [
    [ideas[0].id, aarav.id],
    [ideas[0].id, sneha.id],
    [ideas[0].id, ananya.id],
    [ideas[1].id, meera.id],
    [ideas[1].id, priya.id],
    [ideas[1].id, rohan.id],
    [ideas[2].id, priya.id],
    [ideas[2].id, sneha.id],
    [ideas[2].id, kiran.id],
    [ideas[2].id, meera.id],
    [ideas[2].id, aarav.id],
    [ideas[3].id, sneha.id],
    [ideas[4].id, ananya.id],
    [ideas[4].id, kiran.id],
    [ideas[5].id, sneha.id],
    [ideas[7].id, priya.id],
    [ideas[7].id, kiran.id],
  ];
  for (const [ideaId, userId] of votes) {
    await pool.query('INSERT INTO idea_votes (idea_id, user_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [
      ideaId,
      userId,
    ]);
  }

  for (const [ideaId, userId, body, offset] of comments) {
    await pool.query(
      'INSERT INTO comments (id, idea_id, user_id, body, created_at) VALUES ($1,$2,$3,$4,$5)',
      [id(), ideaId, userId, body, days(offset)],
    );
  }

  for (const s of showcases) {
    await pool.query(
      'INSERT INTO showcases (id, idea_id, title, description, demo_url) VALUES ($1,$2,$3,$4,$5)',
      [s.id, s.idea_id, s.title, s.description, s.demo_url],
    );
  }

  await pool.query(
    `INSERT INTO audit_logs (id, user_id, action, entity, entity_id, meta, created_at) VALUES
       ($1,$2,'seed.run','system',NULL,'{"note":"demo data loaded"}',$7),
       ($3,$4,'project.update','project',$5,'{"stage":"PROTOTYPE","progress":55}',$8),
       ($6,$4,'idea.create','idea',$9,'{"title":"Voice-First Lab Notebook"}',$10)`,
    [
      id(),
      aarav.id,
      id(),
      priya.id,
      p1.id,
      id(),
      days(-1),
      days(-2),
      ideas[0].id,
      days(-3),
    ],
  );

  await pool.query('COMMIT');
  console.log('[seed] demo data loaded.');
  console.log(
    `[seed] accounts: ${useSupabaseAuth ? 'Supabase Auth' : 'local users table'} · sign in with admin@shaivika.dev and the SEED_PASSWORD you set`,
  );
} catch (err) {
  await pool.query('ROLLBACK');
  console.error('[seed] failed:', err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
