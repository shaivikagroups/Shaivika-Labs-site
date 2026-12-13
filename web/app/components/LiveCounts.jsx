'use client';

import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { Stat } from './ui';

// Refresh public numbers while the page is open and visible.
function useLive(fetcher, initial, pick, intervalMs = 10000) {
  const [value, setValue] = useState(initial);

  useEffect(() => {
    let alive = true;

    const refresh = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const data = await fetcher();
        if (alive) setValue(pick(data) ?? {});
      } catch {
        // Keep the last good numbers when the API is unreachable.
      }
    };

    refresh();
    const timer = window.setInterval(refresh, intervalMs);
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', refresh);
    return () => {
      alive = false;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', refresh);
    };
  }, [fetcher, pick, intervalMs]);

  return value;
}

const STAGES = [
  ['IDEA', 'Idea'],
  ['PROTOTYPE', 'Prototype'],
  ['PILOT', 'Pilot'],
  ['SHOWCASE', 'Showcase'],
];

const fetchIdeas = () => api('/ideas', { auth: false });
const pickPipeline = (data) => data?.pipeline || {};
const fetchStats = () => api('/public/stats', { auth: false });
const pickStats = (data) => data || {};

export function LivePipeline({ initial = {} }) {
  const pipeline = useLive(fetchIdeas, initial, pickPipeline);

  return (
    <div className="pipeline-mini" aria-live="polite">
      {STAGES.map(([key, name]) => (
        <div key={key}>
          <strong>{pipeline[key] ?? 0}</strong>
          <span>{name}</span>
        </div>
      ))}
    </div>
  );
}

export function LiveStats({ initial = {} }) {
  const stats = useLive(fetchStats, initial, pickStats);

  return (
    <div className="stat-row" aria-live="polite">
      <Stat value={stats.labs ?? 0} label="Active labs" />
      <Stat value={stats.projects ?? 0} label="Projects" />
      <Stat value={stats.ideas ?? 0} label="Ideas submitted" />
      <Stat value={stats.members ?? 0} label="Members" />
    </div>
  );
}
