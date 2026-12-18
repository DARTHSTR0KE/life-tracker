/** Neutral placeholder until the user adds their own character image (Phase 7). */
export function Silhouette({ size = 56, plain = false }: { size?: number; plain?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" aria-hidden focusable="false">
      {!plain && <rect width="56" height="56" rx="12" fill="var(--surface-2)" />}
      <circle cx="28" cy="21" r="9" fill={plain ? 'currentColor' : 'var(--text-faint)'} />
      <path d="M10 56c2-12 9-19 18-19s16 7 18 19" fill={plain ? 'currentColor' : 'var(--text-faint)'} />
    </svg>
  );
}
