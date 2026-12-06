// Military discount lines on a quote start with this label, so the
// "+ Military discount" button can find and replace an earlier one.
export const MILITARY_LABEL = 'Military discount';
export const isMilitaryLine = (line) => line.description.startsWith(MILITARY_LABEL);
