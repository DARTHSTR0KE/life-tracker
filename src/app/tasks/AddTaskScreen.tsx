import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import type { TaskList } from '../../rules/tasks';
import { AddTask } from './AddTask';

/** The + of the bar. Back to where he was when it is added. */
export function AddTaskScreen() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const first = useLocation().key === 'default';
  return (
    <AddTask
      start={{ title: params.get('text') ?? undefined, noteId: params.get('note'), list: (params.get('list') as TaskList | null) ?? undefined }}
      onClose={() => (first ? navigate('/', { replace: true }) : navigate(-1))}
    />
  );
}
