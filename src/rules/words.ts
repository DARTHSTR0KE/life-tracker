const SMALL = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
/** "Six" at the start of a line; from eleven on the number itself. */
export const inWords = (n: number): string => SMALL[n] ?? n.toLocaleString('en-IN');
/** "1 day", "6 days", "Six days" with `words`. */
export const count = (n: number, one: string, more = `${one}s`, words = false): string => `${words ? inWords(n) : n.toLocaleString('en-IN')} ${n === 1 ? one : more}`;
