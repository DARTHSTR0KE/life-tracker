// Compares two drawings: generated ids and spacing don't matter, numbers may differ by a tenth and
// colours by one step per channel (rounding).
const TOKEN = /#[0-9A-Fa-f]{6}\b|-?\d*\.?\d+|[^\s\d#.-]+|[#.-]/g;

function tokens(svg: string): string[] {
  const named = svg.replace(/(id="|url\(#)([a-zA-Z]\w*)/g, '$1id');
  return named.replace(/\s*\/>/g, '/>').match(TOKEN) ?? [];
}

function same(a: string, b: string): boolean {
  if (a === b) return true;
  if (/^#\w{6}$/.test(a) && /^#\w{6}$/.test(b)) return [1, 3, 5].every((i) => Math.abs(parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)) <= 1);
  const [x, y] = [Number(a), Number(b)];
  return Number.isFinite(x) && Number.isFinite(y) && Math.abs(x - y) <= 0.11;
}

/** Where the two drawings differ (empty when they are the same picture). */
export function differences(mine: string, expected: string): string[] {
  const [a, b] = [tokens(mine), tokens(expected)];
  const out: string[] = [];
  for (let i = 0; i < Math.max(a.length, b.length) && out.length < 5; i++) {
    if (!same(a[i] ?? '', b[i] ?? '')) out.push(`#${i}: got ${a.slice(Math.max(0, i - 6), i + 6).join(' ')} | want ${b.slice(Math.max(0, i - 6), i + 6).join(' ')}`);
  }
  return out;
}
