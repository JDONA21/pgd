// A link that opens an address in Maps (Google Maps app or website; works on iPhone and Android).
export const mapsHref = (address) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
