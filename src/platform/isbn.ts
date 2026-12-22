/**
 * ISBNs from a barcode or typed in. A book's barcode is an EAN-13 starting 978 or 979; older
 * books print a 10-digit ISBN. Returns the ISBN-13 (digits only), or null if it isn't a valid ISBN.
 */
export function normaliseIsbn(raw: string): string | null {
  const s = raw.replace(/[\s-]/g, '').toUpperCase();
  if (/^\d{13}$/.test(s)) {
    if (!s.startsWith('978') && !s.startsWith('979')) return null;
    return isbn13Check(s.slice(0, 12)) === s[12] ? s : null;
  }
  if (/^\d{9}[\dX]$/.test(s)) {
    const sum = [...s].reduce((acc, ch, i) => acc + (ch === 'X' ? 10 : Number(ch)) * (10 - i), 0);
    if (sum % 11 !== 0) return null;
    const twelve = `978${s.slice(0, 9)}`;
    return twelve + isbn13Check(twelve);
  }
  return null;
}

function isbn13Check(twelve: string): string {
  const sum = [...twelve].reduce((acc, ch, i) => acc + Number(ch) * (i % 2 ? 3 : 1), 0);
  return String((10 - (sum % 10)) % 10);
}
