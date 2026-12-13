'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { Badge, Empty, label } from '../../components/ui';

const FUNNEL = [
  ['submitted', 'Ideas submitted'],
  ['in_build', 'In build'],
  ['piloted', 'Piloted'],
  ['showcased', 'Showcased'],
];

export default function AnalyticsPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [needLogin, setNeedLogin] = useState(false);

  useEffect(() => {
    api('/ideas/meta/analytics')
      .then(setData)
      .catch((err) => {
        if (err.status === 401) setNeedLogin(true);
        else setError(err.message);
      });
  }, []);

  const totals = data?.conversions || {};
  const maxStage = Math.max(1, ...(data?.stages || []).map((s) => s.total));
  const funnelMax = Math.max(1, ...FUNNEL.map(([key]) => totals[key] || 0));
  const domainMax = Math.max(1, ...(data?.domains || []).map((d) => d.ideas));

  return (
    <>
      <section className="page-head">
        <div className="container">
          <Link href="/innovation" className="tiny muted">
            ← Innovation board
          </Link>
          <span className="eyebrow mt-3" style={{ display: 'inline-flex' }}>
            Analytics & reports
          </span>
          <h1 className="mt-3">Innovation workspace analytics</h1>
          <p>Live numbers from the database. No separate report to update.</p>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 28 }}>
        <div className="container stack">
          {needLogin && (
            <div className="card" style={{ textAlign: 'center' }}>
              <h3>Sign in to see analytics</h3>
              <p className="mt-2">Analytics is part of the workspace and needs an account.</p>
              <Link href="/login" className="btn btn-primary mt-3">
                Sign in
              </Link>
            </div>
          )}
          {error && <div className="form-error">{error}</div>}

          {data && (
            <>
              <div className="stat-row" style={{ marginTop: 0 }}>
                {FUNNEL.map(([key, text]) => (
                  <div className="stat" key={key}>
                    <b>{totals[key] ?? 0}</b>
                    <span>{text}</span>
                  </div>
                ))}
              </div>

              <div className="split">
                <div className="panel">
                  <div className="panel-head">
                    <h2>Ideas by stage</h2>
                  </div>
                  <div className="panel-body stack">
                    {(data.stages || []).map((row) => (
                      <div key={row.stage}>
                        <div className="row-between tiny">
                          <span>{label(row.stage)}</span>
                          <strong>{row.total}</strong>
                        </div>
                        <div className="progress mt-2">
                          <i style={{ width: `${(row.total / maxStage) * 100}%` }} />
                        </div>
                      </div>
                    ))}
                    {!data.stages?.length && <Empty>No data yet.</Empty>}
                  </div>
                </div>

                <div className="panel">
                  <div className="panel-head">
                    <h2>Conversion funnel</h2>
                  </div>
                  <div className="panel-body stack">
                    {FUNNEL.map(([key, text]) => (
                      <div key={key}>
                        <div className="row-between tiny">
                          <span>{text}</span>
                          <strong>{totals[key] ?? 0}</strong>
                        </div>
                        <div className="progress green mt-2">
                          <i style={{ width: `${((totals[key] || 0) / funnelMax) * 100}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="panel">
                <div className="panel-head">
                  <h2>Ideas and votes by domain</h2>
                  <span className="row">
                    <Badge tone="blue">{totals.votes ?? 0} votes</Badge>
                    <Badge tone="purple">{totals.comments ?? 0} comments</Badge>
                  </span>
                </div>
                <div style={{ overflowX: 'auto' }}>
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Domain</th>
                        <th>Ideas</th>
                        <th>Votes</th>
                        <th>Share of ideas</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(data.domains || []).map((row) => (
                        <tr key={row.domain}>
                          <td>
                            <strong>{row.domain}</strong>
                          </td>
                          <td className="num">{row.ideas}</td>
                          <td className="num">{row.votes}</td>
                          <td style={{ minWidth: 180 }}>
                            <div className="progress purple">
                              <i style={{ width: `${(row.ideas / domainMax) * 100}%` }} />
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {!data.domains?.length && <Empty>No domain data.</Empty>}
                </div>
              </div>

              <div className="panel">
                <div className="panel-head">
                  <h2>Ideas per month</h2>
                </div>
                <div className="panel-body">
                  <div className="row" style={{ alignItems: 'flex-end', gap: 14, minHeight: 140 }}>
                    {(data.engagement || []).map((row) => {
                      const max = Math.max(1, ...(data.engagement || []).map((r) => r.ideas));
                      return (
                        <div key={row.month} style={{ textAlign: 'center', flex: 1 }}>
                          <div
                            title={`${row.ideas} ideas`}
                            style={{
                              height: `${Math.max(8, (row.ideas / max) * 110)}px`,
                              width: '100%',
                              maxWidth: 64,
                              margin: '0 auto',
                              background: 'linear-gradient(180deg, #60a5fa, #1d4ed8)',
                              borderRadius: 8,
                            }}
                          />
                          <div className="tiny muted mt-2">
                            {new Date(row.month).toLocaleDateString(undefined, {
                              month: 'short',
                              year: '2-digit',
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  {!data.engagement?.length && <Empty>No monthly data.</Empty>}
                </div>
              </div>
            </>
          )}
        </div>
      </section>
    </>
  );
}
