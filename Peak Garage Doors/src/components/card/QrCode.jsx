import { useEffect, useState } from 'react';

/**
 * Draws a QR code for `value` (a web address).
 * The QR library only downloads when a QR is actually shown, so pages without one stay fast.
 */
export default function QrCode({ value, size = 200, label }) {
  const [svg, setSvg] = useState('');

  useEffect(() => {
    let cancelled = false;
    import('qrcode')
      .then((QRCode) =>
        QRCode.toString(value, {
          type: 'svg',
          margin: 1,
          errorCorrectionLevel: 'M',
          color: { dark: '#0F1B2D', light: '#FFFFFF' },
        }),
      )
      .then((markup) => {
        if (!cancelled) setSvg(markup);
      })
      .catch(() => {});
    return () => {
      cancelled = true; // the page changed before the QR was ready
    };
  }, [value]);

  if (!svg) return <div className="qr-placeholder" style={{ width: size, height: size }} aria-hidden="true" />;

  return (
    <img
      className="qr-code"
      src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`}
      width={size}
      height={size}
      alt={label}
    />
  );
}
