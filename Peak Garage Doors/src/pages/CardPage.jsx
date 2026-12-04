import { useEffect } from 'react';
import { useParams } from 'react-router';
import { business } from '../data/business.js';
import { getCard } from '../data/cards.js';
import BusinessCard from '../components/card/BusinessCard.jsx';
import NotFoundPage from './NotFoundPage.jsx';

// Business card page: /card (company) and /card/:slug (a team member, e.g. /card/joseph).
// It has no header or footer so it looks like a card when someone scans the QR.
export default function CardPage() {
  const { slug = '' } = useParams();
  const card = getCard(slug);

  useEffect(() => {
    if (!card) return;
    window.scrollTo({ top: 0, behavior: 'instant' });
    const homeTitle = document.title;
    document.title = card.isCompany ? `${business.name} | Contact Card` : `${card.name} | ${business.name}`;
    return () => {
      document.title = homeTitle;
    };
  }, [card]);

  if (!card) return <NotFoundPage />;
  return <BusinessCard card={card} />;
}
