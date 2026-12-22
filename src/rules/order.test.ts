import { describe, expect, it } from 'vitest';
import { byAdded } from './order';

describe('byAdded', () => {
  it('orders by time added, then by title when added in the same instant, so lists never shuffle', () => {
    const t = '2026-12-22T10:00:00.000Z';
    const rows = [
      { id: 'b', created_at: t, title: 'Project Hail Mary' },
      { id: 'a', created_at: t, title: 'Atomic Habits' },
      { id: 'c', created_at: '2026-12-21T10:00:00.000Z', title: 'Zed' },
    ];
    expect([...rows].sort(byAdded).map((r) => r.title)).toEqual(['Zed', 'Atomic Habits', 'Project Hail Mary']);
    expect([...rows].reverse().sort(byAdded).map((r) => r.title)).toEqual(['Zed', 'Atomic Habits', 'Project Hail Mary']);
  });
});
