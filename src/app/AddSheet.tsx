import { useState } from 'react';
import { NewTaskSheet, WhatToAdd } from './NewTaskSheet';
import { PlanSheet } from './plans/PlanSheet';

/** What the round + opens: a new task, or a plan. */
export function AddSheet({ onClose }: { onClose: () => void }) {
  const [plan, setPlan] = useState(false);
  const [title, setTitle] = useState('');
  const swap = (t: string) => {
    setTitle(t);
    setPlan(!plan);
  };
  return plan ? <PlanSheet open title={title} top={(t) => <WhatToAdd value="plan" onChange={() => swap(t)} />} onClose={onClose} /> : <NewTaskSheet startTitle={title} onPlan={swap} onClose={onClose} />;
}
