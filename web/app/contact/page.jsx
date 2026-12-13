'use client';

import { useState } from 'react';
import { api } from '../lib/api';
import { IconMail, IconPin, IconClock, IconArrowRight } from '../components/icons';

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [status, setStatus] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);

  const update = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setStatus({ type: '', text: '' });
    try {
      const data = await api('/public/contact', { method: 'POST', body: form, auth: false });
      setStatus({ type: 'ok', text: data.message || 'Message sent.' });
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      setStatus({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <section className="page-head">
        <div className="container">
          <span className="eyebrow">Contact</span>
          <h1 className="mt-3">Talk to the lab</h1>
          <p>Ask about a lab, a project, a visit or a partnership. Every message is stored and reviewed.</p>
        </div>
      </section>

      <section className="section">
        <div className="container split">
          <div className="panel">
            <div className="panel-head">
              <h2>Send a message</h2>
            </div>
            <div className="panel-body">
              {status.type === 'error' && <div className="form-error">{status.text}</div>}
              {status.type === 'ok' && <div className="form-ok">{status.text}</div>}
              <form onSubmit={submit}>
                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="name">Your name</label>
                    <input id="name" value={form.name} onChange={update('name')} required />
                  </div>
                  <div className="field">
                    <label htmlFor="email">Email</label>
                    <input id="email" type="email" value={form.email} onChange={update('email')} required />
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="subject">Subject</label>
                  <input id="subject" value={form.subject} onChange={update('subject')} placeholder="Lab visit, partnership, question…" />
                </div>
                <div className="field">
                  <label htmlFor="message">Message</label>
                  <textarea id="message" rows={5} value={form.message} onChange={update('message')} required />
                </div>
                <button className="btn btn-primary" disabled={busy}>
                  {busy ? 'Sending…' : 'Send message'}
                  {!busy && <IconArrowRight size={16} />}
                </button>
              </form>
            </div>
          </div>

          <div className="stack">
            <div className="card">
              <div className="icon-badge">
                <IconPin size={19} />
              </div>
              <h3>Visit</h3>
              <p>SHAIVIKA LABS, Innovation Block, Campus Road. Visits are by appointment on weekdays.</p>
            </div>
            <div className="card">
              <div className="icon-badge green">
                <IconMail size={19} />
              </div>
              <h3>Email</h3>
              <p>hello@shaivikalabs.example</p>
            </div>
            <div className="card">
              <div className="icon-badge purple">
                <IconClock size={19} />
              </div>
              <h3>Reply time</h3>
              <p>The team reads messages each working day and replies within two days.</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
