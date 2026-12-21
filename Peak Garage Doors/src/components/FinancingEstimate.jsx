// "As low as $X/mo with Affirm / Klarna / Afterpay" for one amount, drawn by Stripe's
// Payment Method Messaging Element. Stripe and the lenders write the wording and the
// disclosures (and only show plans this customer and amount qualify for), which keeps
// us within financing.js's rule of never writing rates or monthly amounts ourselves.
// Shows nothing if the key isn't set, the script can't load, or no plan fits.
import { useEffect, useRef } from 'react';

let stripeScript; // load Stripe.js once per visit
function loadStripe() {
  stripeScript ||= new Promise((resolve, reject) => {
    if (window.Stripe) return resolve(window.Stripe);
    const tag = document.createElement('script');
    tag.src = 'https://js.stripe.com/v3/';
    tag.async = true;
    tag.onload = () => (window.Stripe ? resolve(window.Stripe) : reject(new Error('Stripe.js missing')));
    tag.onerror = () => {
      stripeScript = null; // allow a retry on the next visit
      reject(new Error('Stripe.js failed to load'));
    };
    document.head.appendChild(tag);
  });
  return stripeScript;
}

export default function FinancingEstimate({ publishableKey, amountCents }) {
  const box = useRef(null);

  useEffect(() => {
    if (!publishableKey || !(amountCents > 0)) return undefined;
    let element;
    let stopped = false;
    loadStripe()
      .then((Stripe) => {
        if (stopped || !box.current) return;
        element = Stripe(publishableKey)
          .elements()
          .create('paymentMethodMessaging', {
            amount: amountCents,
            currency: 'USD',
            countryCode: 'US',
            // No paymentMethodTypes: Stripe's 2026-09-30 API dropped that option, and
            // without it the lenders switched on in the Stripe dashboard are used.
          });
        element.mount(box.current);
      })
      .catch((err) => console.error(err.message)); // the estimate is extra; the page works without it
    return () => {
      stopped = true;
      element?.destroy();
    };
  }, [publishableKey, amountCents]);

  return <div ref={box} className="financing-estimate" />;
}
