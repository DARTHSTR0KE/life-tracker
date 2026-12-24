/** Is this key meant for a text field, a dialog or a shortcut with Ctrl? Then the screen leaves it alone. */
export function typing(e: KeyboardEvent): boolean {
  if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return true;
  const t = e.target as HTMLElement | null;
  return !!t?.closest?.('input, textarea, select, [contenteditable], [role="dialog"]') || !!document.querySelector('[role="dialog"]');
}
