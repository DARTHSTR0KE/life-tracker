// One task opens as a page on the phone and as a sheet over whatever is there on the laptop.
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { create } from 'zustand';
import { useWide } from '../../theme/useWide';

export const useOneTask = create<{ id: string | null; steps: boolean; show: (id: string, steps?: boolean) => void; hide: () => void }>()((set) => ({
  id: null,
  steps: false,
  show: (id, steps = false) => set({ id, steps }),
  hide: () => set({ id: null, steps: false }),
}));

export function useOpenTask(): (id: string) => void {
  const wide = useWide();
  const navigate = useNavigate();
  return useMemo(() => (wide ? (id) => useOneTask.getState().show(id) : (id) => navigate(`/tasks/${id}`)), [wide, navigate]);
}
