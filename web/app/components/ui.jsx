export const LABELS = {
  IDEA: 'Idea',
  PROTOTYPE: 'Prototype',
  PILOT: 'MVP & Pilot',
  SHOWCASE: 'Showcase',
  PLANNING: 'Planning',
  RESEARCH: 'Research',
  COMPLETED: 'Completed',
  ACTIVE: 'Active',
  ON_HOLD: 'On hold',
  ARCHIVED: 'Archived',
  TODO: 'To do',
  IN_PROGRESS: 'In progress',
  REVIEW: 'Review',
  DONE: 'Done',
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  OPEN: 'Open',
  IN_REVIEW: 'In review',
  APPROVED: 'Approved',
  REQUESTED: 'Requested',
  REJECTED: 'Rejected',
  RETURNED: 'Returned',
  ADMIN: 'Admin',
  RESEARCHER: 'Researcher',
  STUDENT: 'Student',
  COMMUNITY: 'Community',
  MANAGER: 'Manager',
  MEMBER: 'Member',
  MENTOR: 'Mentor',
  LEAD: 'Lead',
  CONTRIBUTOR: 'Contributor',
};

const TONES = {
  IDEA: 'gray',
  PLANNING: 'gray',
  OPEN: 'blue',
  IN_REVIEW: 'amber',
  PROTOTYPE: 'blue',
  RESEARCH: 'blue',
  PILOT: 'purple',
  SHOWCASE: 'green',
  APPROVED: 'green',
  COMPLETED: 'green',
  DONE: 'green',
  ACTIVE: 'green',
  RETURNED: 'green',
  IN_PROGRESS: 'blue',
  REVIEW: 'amber',
  TODO: 'gray',
  ON_HOLD: 'amber',
  REQUESTED: 'amber',
  HIGH: 'red',
  MEDIUM: 'amber',
  LOW: 'gray',
  REJECTED: 'red',
  ADMIN: 'purple',
};

export const label = (value) => LABELS[value] || value || '';

export const plural = (count, word) => `${count} ${word}${Number(count) === 1 ? '' : 's'}`;

export function Badge({ value, tone, children }) {
  const key = value || children;
  return (
    <span className={`badge badge-${tone || TONES[key] || 'gray'}`}>
      {children || label(value)}
    </span>
  );
}

export function Progress({ value = 0, tone = '' }) {
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <div className={`progress ${tone}`} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <i style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Avatar({ name = '?', size }) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
  return (
    <span className="avatar" style={size ? { width: size, height: size } : undefined}>
      {initials || '?'}
    </span>
  );
}

export function Empty({ children = 'Nothing here yet.' }) {
  return <div className="empty">{children}</div>;
}

export function Stat({ value, label: text }) {
  return (
    <div className="stat">
      <b>{value}</b>
      <span>{text}</span>
    </div>
  );
}

export function SectionHead({ title, children, action }) {
  return (
    <div className="section-head" style={{ maxWidth: 'none' }}>
      <div className="row-between">
        <h2>{title}</h2>
        {action}
      </div>
      {children ? <p className="mt-2">{children}</p> : null}
    </div>
  );
}
