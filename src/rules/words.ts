const SMALL = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
/** "Six" at the start of a line; from eleven on the number itself. */
export const inWords = (n: number): string => SMALL[n] ?? n.toLocaleString('en-IN');
const TEENS = ['Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
/** Written out as far as it reads well: "Eleven", "Twenty-three". From a hundred on the number. */
export const spelled = (n: number): string => (n <= 10 || n > 99 ? inWords(n) : n < 20 ? TEENS[n - 11] : `${TENS[Math.floor(n / 10) - 2]}${n % 10 ? `-${SMALL[n % 10].toLowerCase()}` : ''}`);
/** "1 day", "6 days", "Six days" with `words`. */
export const count = (n: number, one: string, more = `${one}s`, words = false): string => `${words ? inWords(n) : n.toLocaleString('en-IN')} ${n === 1 ? one : more}`;
