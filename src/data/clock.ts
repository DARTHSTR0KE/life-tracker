let clock: () => Date = () => new Date();

/** Tests can freeze time. */
export function setClock(fn: () => Date): void {
  clock = fn;
}

export function now(): Date {
  return clock();
}
