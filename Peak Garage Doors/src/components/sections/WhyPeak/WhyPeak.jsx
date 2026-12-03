import { business, reasons } from '../../../data/siteData.js';
import './WhyPeak.css';

export default function WhyPeak() {
  return (
    <section id="why" className="section">
      <div className="container split">
        <div>
          <p className="eyebrow">WHY PEAK</p>
          <h2 className="section-title">A family business, not a franchise</h2>
          <p className="body-lg">{business.familyStory}</p>
        </div>
        <div className="reasons">
          {reasons.map((r) => (
            <div key={r.title} className="reason">
              <h3>{r.title}</h3>
              <p>{r.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
