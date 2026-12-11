export const FORMAT = 'kalvatar-guide-v1';

export function parseGuide(body) {
  if (typeof body !== 'string' || !body.includes(FORMAT)) return null;
  try {
    const guide = JSON.parse(body);
    return guide?.format === FORMAT && Array.isArray(guide.sections) ? guide : null;
  } catch {
    return null;
  }
}
