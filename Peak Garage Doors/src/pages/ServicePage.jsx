import { useEffect } from 'react';
import { Link, useParams } from 'react-router';
import { findServicePage, servicePath } from '../data/servicePages.js';
import { galleryItems } from '../data/gallery.js';
import { business, phoneHref, smsHref } from '../data/business.js';
import { serviceAreas } from '../data/serviceAreas.js';
import Estimate from '../components/sections/Estimate/Estimate.jsx';
import { financing, financingShort } from '../data/financing.js';
import NotFoundPage from './NotFoundPage.jsx';
import './ServicePage.css';

const SITE = 'https://peakgaragedoorsco.com';

// Changes the page's Google title and description while it's open, and adds
// "Service" details Google can read. Everything goes back when you leave the page.
function useServiceSeo(page) {
  useEffect(() => {
    if (!page) return undefined;
    const oldTitle = document.title;
    const description = document.querySelector('meta[name="description"]');
    const oldDescription = description?.getAttribute('content');
    document.title = page.metaTitle;
    description?.setAttribute('content', page.metaDescription);

    const data = document.createElement('script');
    data.type = 'application/ld+json';
    data.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Service',
      name: page.name,
      serviceType: page.name,
      description: page.metaDescription,
      url: `${SITE}${servicePath(page.slug)}`,
      areaServed: serviceAreas,
      provider: {
        '@type': 'HomeAndConstructionBusiness',
        name: business.name,
        url: `${SITE}/`,
        telephone: '+1-719-377-0734',
      },
    });
    document.head.appendChild(data);

    return () => {
      document.title = oldTitle;
      if (oldDescription != null) description?.setAttribute('content', oldDescription);
      data.remove();
    };
  }, [page]);
}

// A few photos from Our Work that fit this service (the "after" shot for before & afters)
const photosFor = (categories) =>
  categories
    ? galleryItems
        .filter((g) => categories.includes(g.category))
        .slice(0, 4)
        .map((g) => ({ id: g.id, src: `/gallery/${g.after || g.image}-thumb.webp`, title: g.title }))
    : [];

// /services/:slug  one page per service (spring replacement, openers, box trucks...)
export default function ServicePage() {
  const { slug } = useParams();
  const page = findServicePage(slug);
  useServiceSeo(page);

  if (!page) return <NotFoundPage />;

  const photos = photosFor(page.galleryCategory);
  const related = page.related.map(findServicePage).filter(Boolean);

  return (
    <>
      <section className="service-hero">
        <div className="container">
          <nav className="service-crumbs" aria-label="Breadcrumb">
            <Link to="/">Home</Link> <span aria-hidden="true">›</span> <Link to="/#services">Services</Link>{' '}
            <span aria-hidden="true">›</span> <span>{page.name}</span>
          </nav>
          <h1>{page.h1}</h1>
          <p className="service-intro">{page.intro}</p>
          <div className="service-cta">
            <a href={phoneHref} className="btn btn-primary">Call {business.phone}</a>
            <a href={smsHref} className="btn btn-outline">Text us</a>
            <a href="#estimate" className="btn btn-outline">Free estimate</a>
          </div>
          <ul className="service-badges">
            <li>Same-day service</li>
            <li>1-year craftsmanship warranty</li>
            <li>Family-owned since {business.founded}</li>
            <li>Military discount</li>
            {financing.available && <li>{financingShort}</li>}
            <li>Se habla español</li>
          </ul>
        </div>
      </section>

      <section className="section">
        <div className="container service-columns">
          <div>
            <h2 className="service-h2">Signs you need {page.name.toLowerCase().startsWith('24/7') ? 'emergency service' : 'this'}</h2>
            <ul className="service-list service-list-signs">
              {page.signs.map((s) => <li key={s}>{s}</li>)}
            </ul>
          </div>
          <div>
            <h2 className="service-h2">What you get</h2>
            <ul className="service-list service-list-check">
              {page.included.map((s) => <li key={s}>{s}</li>)}
            </ul>
          </div>
        </div>
      </section>

      <section className="section gray">
        <div className="container">
          <h2 className="service-h2">Good to know</h2>
          <dl className="service-facts">
            {page.facts.map((f) => (
              <div key={f.label}>
                <dt>{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>

          {photos.length > 0 && (
            <>
              <h2 className="service-h2 service-photos-title">Recent work</h2>
              <ul className="service-photos">
                {photos.map((p) => (
                  <li key={p.id}>
                    <img src={p.src} alt={p.title} loading="lazy" width="400" height="300" />
                  </li>
                ))}
              </ul>
              <Link to="/our-work" className="service-more">See more of our work →</Link>
            </>
          )}
        </div>
      </section>

      <section className="section">
        <div className="container service-narrow">
          <h2 className="service-h2">Questions</h2>
          <div className="service-faq">
            {page.faq.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>
                  {f.a}
                  {f.link && (
                    <>
                      {' '}
                      <Link to={f.link.to}>{f.link.label} →</Link>
                    </>
                  )}
                </p>
              </details>
            ))}
          </div>

          <h2 className="service-h2 service-related-title">Other services</h2>
          <ul className="service-related">
            {related.map((r) => (
              <li key={r.slug}><Link to={servicePath(r.slug)}>{r.name}</Link></li>
            ))}
            <li><Link to="/#services">All services</Link></li>
          </ul>
        </div>
      </section>

      {/* The estimate form, with this service already picked */}
      <Estimate key={page.slug} defaultService={page.estimateService} />
    </>
  );
}

