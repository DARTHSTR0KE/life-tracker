/**
 * Oldest first. Rows added in the same instant (demo data, imports) fall back to the title,
 * then the id, so a list never shuffles between opens.
 */
export function byAdded(a: { created_at: string; title?: string; id: string }, b: { created_at: string; title?: string; id: string }): number {
  return a.created_at.localeCompare(b.created_at) || (a.title ?? '').localeCompare(b.title ?? '') || a.id.localeCompare(b.id);
}
