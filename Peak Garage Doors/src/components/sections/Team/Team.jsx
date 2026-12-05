import { team } from '../../../data/team.js';
import { toTel, toSms } from '../../../utils/phone.js';
import './Team.css';

const initials = (name) =>
  name
    .replace(/\./g, '')
    .split(' ')
    .filter((w) => w && w !== 'Jr')
    .map((w) => w[0])
    .slice(0, 2)
    .join('');

export default function Team() {
  return (
    <section id="team" className="section gray">
      <div className="container">
        <p className="eyebrow">MEET THE TEAM</p>
        <h2 className="section-title">The family behind every job</h2>
        <div className="team-grid">
          {team.map((m) => (
            <article key={m.name} className="team-card">
              <div className="avatar" aria-hidden="true">{initials(m.name)}</div>
              <div className="team-info">
                <h3>{m.name}</h3>
                <p className="team-role">{m.role}</p>
                {m.note && <p className="team-role">{m.note}</p>}
                {m.phone && (
                  <div className="team-contact">
                  <a href={toTel(m.phone)} className="team-phone" aria-label={`Call ${m.name} at ${m.phone}`}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" />
                    </svg>
                    {m.phone}
                  </a>
                  {m.text && (
                    <a href={toSms(m.phone)} className="team-phone team-text" aria-label={`Text ${m.name} at ${m.phone}`}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12z" />
                      </svg>
                      Text
                    </a>
                  )}
                  </div>
                )}
                {m.email && (
                  <a href={`mailto:${m.email}`} className="team-email" aria-label={`Email ${m.name} at ${m.email}`}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect x="2" y="4" width="20" height="16" rx="2" />
                      <path d="m22 7-10 6L2 7" />
                    </svg>
                    {/* <wbr> lets a long email wrap after the @ instead of mid-word */}
                    <span>
                      {m.email.split('@')[0]}@<wbr />
                      {m.email.split('@')[1]}
                    </span>
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
