import { steps } from '../../../data/siteData.js';
import './HowItWorks.css';

export default function HowItWorks() {
  return (
    <section className="section dark">
      <div className="container">
        <h2 className="section-title">How it works</h2>
        <div className="steps">
          {steps.map((s, i) => (
            <div key={s.title} className="step">
              <span className="num">{String(i + 1).padStart(2, '0')}</span>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
