/**
 * The short note about a round that the parent area shows on the game's page, in plain English:
 * "All 4 shapes driven cleanly." or "Left the road 3 times, mostly on the circle."
 */

/** How one shape of the round went. */
export interface ShapeReport {
  /** What grown-ups call it: `circle`, `letter Ș`. */
  label: string;
  /** How many times the finger left the road. */
  departures: number;
  /** It took more than 3 × its expected time. */
  slow: boolean;
}

/** `a`, `a and b`, `a, b and c`. */
function list(items: readonly string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

function times(count: number): string {
  if (count === 1) return 'once';
  if (count === 2) return 'twice';
  return `${count} times`;
}

/** Where the finger left the road: on one shape, mostly on one, or on several. */
function where(reports: readonly ShapeReport[], total: number, unit: string): string {
  const byShape = new Map<string, number>();
  for (const { label, departures } of reports) {
    if (departures > 0) byShape.set(label, (byShape.get(label) ?? 0) + departures);
  }
  const ranked = [...byShape].sort((a, b) => b[1] - a[1]);
  const [top] = ranked;
  if (!top) return '';
  if (ranked.length === 1) return total === 1 ? `, on the ${top[0]}` : `, all on the ${top[0]}`;
  if (top[1] * 2 > total) return `, mostly on the ${top[0]}`;
  if (ranked.length <= 3) return `, on ${list(ranked.map(([label]) => `the ${label}`))}`;
  return `, on ${ranked.length} different ${unit}s`;
}

/** The note about a round of shapes or letters. */
export function roundNote(reports: readonly ShapeReport[], unit: 'shape' | 'letter'): string {
  const count = `${reports.length} ${unit}${reports.length === 1 ? '' : 's'}`;
  const total = reports.reduce((sum, report) => sum + report.departures, 0);
  const slow = [...new Set(reports.filter((r) => r.slow).map((r) => `the ${r.label}`))];
  const sentences: string[] = [];
  if (total > 0) sentences.push(`Left the road ${times(total)}${where(reports, total, unit)}.`);
  else if (slow.length === 0) sentences.push(`All ${count} driven cleanly.`);
  else sentences.push(`All ${count} driven without leaving the road.`);
  if (slow.length > 3) sentences.push(`Took a while on ${slow.length} ${unit}s.`);
  else if (slow.length > 0) sentences.push(`Took a while on ${list(slow)}.`);
  return sentences.join(' ');
}
