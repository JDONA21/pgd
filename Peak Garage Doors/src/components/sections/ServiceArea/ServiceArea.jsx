import { serviceAreas } from '../../../data/serviceAreas.js';
import './ServiceArea.css';

export default function ServiceArea() {
  return (
    <section id="area" className="section gray">
      <div className="container">
        <h2 className="section-title">Proudly serving the Pikes Peak region</h2>
        <ul className="pills">
          {serviceAreas.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
        <p className="muted">Not sure if we cover your area? Give us a call.</p>
      </div>
    </section>
  );
}
