/** Neutral placeholder until the user adds their own character image (Phase 7). */
export function Silhouette({ size = 56 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" aria-hidden focusable="false">
      <rect width="56" height="56" rx="12" fill="var(--surface-2)" />
      <circle cx="28" cy="21" r="9" fill="var(--text-faint)" />
      <path d="M10 52c2-11 9-17 18-17s16 6 18 17" fill="var(--text-faint)" />
    </svg>
  );
}
