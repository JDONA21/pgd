// Remembers that a customer opened a door designer, so we can remind them to
// add their screenshot when they come back to our tab.
// sessionStorage lasts until the tab closes. It can throw in some private
// browsing modes, so every read and write is wrapped in try/catch.
const KEY = 'pgd-designing';

export function markDesigning(brand) {
  try {
    sessionStorage.setItem(KEY, brand);
  } catch {
    // storage blocked: the reminder just won't show
  }
}

export function getDesigning() {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function clearDesigning() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // nothing to clear
  }
}
