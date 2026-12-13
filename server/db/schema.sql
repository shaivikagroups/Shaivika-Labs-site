-- SHAIVIKA LABS database schema (PostgreSQL)
-- Everything is idempotent so you can run it more than once.

CREATE TABLE IF NOT EXISTS users (
  id            text PRIMARY KEY,
  name          text NOT NULL,
  email         text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  role          text NOT NULL DEFAULT 'COMMUNITY'
                CHECK (role IN ('ADMIN', 'RESEARCHER', 'STUDENT', 'COMMUNITY')),
  headline      text,
  bio           text,
  avatar_url    text,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS labs (
  id          text PRIMARY KEY,
  name        text NOT NULL,
  slug        text NOT NULL UNIQUE,
  domain      text NOT NULL,
  description text,
  mission     text,
  status      text NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('PLANNING','ACTIVE','PAUSED','ARCHIVED')),
  created_by  text REFERENCES users(id) ON DELETE SET NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS lab_members (
  lab_id     text NOT NULL REFERENCES labs(id) ON DELETE CASCADE,
  user_id    text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role       text NOT NULL DEFAULT 'MEMBER' CHECK (role IN ('MANAGER','MEMBER','MENTOR')),
  joined_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (lab_id, user_id)
);

CREATE TABLE IF NOT EXISTS projects (
  id          text PRIMARY KEY,
  lab_id      text REFERENCES labs(id) ON DELETE SET NULL,
  title       text NOT NULL,
  summary     text,
  domain      text NOT NULL DEFAULT 'General',
  stage       text NOT NULL DEFAULT 'PLANNING'
              CHECK (stage IN ('PLANNING','RESEARCH','PROTOTYPE','PILOT','COMPLETED')),
  status      text NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','ON_HOLD','COMPLETED','ARCHIVED')),
  progress    integer NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  owner_id    text REFERENCES users(id) ON DELETE SET NULL,
  start_date  date,
  due_date    date,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS project_members (
  project_id text NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id    text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role       text NOT NULL DEFAULT 'CONTRIBUTOR',
  PRIMARY KEY (project_id, user_id)
);

CREATE TABLE IF NOT EXISTS tasks (
  id          text PRIMARY KEY,
  project_id  text NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title       text NOT NULL,
  description text,
  status      text NOT NULL DEFAULT 'TODO' CHECK (status IN ('TODO','IN_PROGRESS','REVIEW','DONE')),
  priority    text NOT NULL DEFAULT 'MEDIUM' CHECK (priority IN ('LOW','MEDIUM','HIGH')),
  assignee_id text REFERENCES users(id) ON DELETE SET NULL,
  due_date    date,
  created_by  text REFERENCES users(id) ON DELETE SET NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS resources (
  id          text PRIMARY KEY,
  lab_id      text REFERENCES labs(id) ON DELETE SET NULL,
  name        text NOT NULL,
  type        text NOT NULL DEFAULT 'EQUIPMENT'
              CHECK (type IN ('EQUIPMENT','SOFTWARE','BUDGET','SPACE','SERVICE')),
  quantity    integer NOT NULL DEFAULT 1,
  unit        text NOT NULL DEFAULT 'unit',
  location    text,
  notes       text,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS allocations (
  id          text PRIMARY KEY,
  resource_id text NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
  project_id  text REFERENCES projects(id) ON DELETE CASCADE,
  user_id     text REFERENCES users(id) ON DELETE SET NULL,
  quantity    integer NOT NULL DEFAULT 1,
  status      text NOT NULL DEFAULT 'REQUESTED' CHECK (status IN ('REQUESTED','APPROVED','REJECTED','RETURNED')),
  note        text,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS progress_updates (
  id         text PRIMARY KEY,
  project_id text NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id    text REFERENCES users(id) ON DELETE SET NULL,
  summary    text NOT NULL,
  progress   integer NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ideas (
  id          text PRIMARY KEY,
  title       text NOT NULL,
  summary     text,
  problem     text,
  solution    text,
  domain      text NOT NULL DEFAULT 'General',
  stage       text NOT NULL DEFAULT 'IDEA'
              CHECK (stage IN ('IDEA','PROTOTYPE','PILOT','SHOWCASE')),
  status      text NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN','IN_REVIEW','APPROVED','ARCHIVED')),
  author_id   text REFERENCES users(id) ON DELETE SET NULL,
  lab_id      text REFERENCES labs(id) ON DELETE SET NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS idea_votes (
  idea_id text NOT NULL REFERENCES ideas(id) ON DELETE CASCADE,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (idea_id, user_id)
);

CREATE TABLE IF NOT EXISTS comments (
  id         text PRIMARY KEY,
  idea_id    text NOT NULL REFERENCES ideas(id) ON DELETE CASCADE,
  user_id    text REFERENCES users(id) ON DELETE SET NULL,
  body       text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS showcases (
  id          text PRIMARY KEY,
  idea_id     text NOT NULL UNIQUE REFERENCES ideas(id) ON DELETE CASCADE,
  title       text NOT NULL,
  description text,
  demo_url    text,
  status      text NOT NULL DEFAULT 'PUBLISHED' CHECK (status IN ('DRAFT','PUBLISHED')),
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id         text PRIMARY KEY,
  name       text NOT NULL,
  email      text NOT NULL,
  subject    text,
  message    text NOT NULL,
  handled    boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS files (
  id          text PRIMARY KEY,
  key         text NOT NULL UNIQUE,
  filename    text NOT NULL,
  mime        text,
  size        integer,
  url         text NOT NULL,
  uploaded_by text REFERENCES users(id) ON DELETE SET NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE files ADD COLUMN IF NOT EXISTS project_id text REFERENCES projects(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_files_project ON files(project_id);

CREATE TABLE IF NOT EXISTS audit_logs (
  id         text PRIMARY KEY,
  user_id    text REFERENCES users(id) ON DELETE SET NULL,
  action     text NOT NULL,
  entity     text NOT NULL,
  entity_id  text,
  meta       jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tasks_project ON tasks(project_id);
CREATE INDEX IF NOT EXISTS idx_projects_lab ON projects(lab_id);
CREATE INDEX IF NOT EXISTS idx_ideas_stage ON ideas(stage);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_comments_idea ON comments(idea_id);

-- The API connects as the database owner and bypasses RLS.
-- This blocks the public "anon" key from reading the same tables through
-- Supabase's Data API.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'users','labs','lab_members','projects','project_members','tasks','resources',
    'allocations','progress_updates','ideas','idea_votes','comments','showcases',
    'contact_messages','files','audit_logs'
  ]
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
  END LOOP;
END $$;
