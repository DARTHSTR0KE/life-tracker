// The window of the pop-up follows what it shows (rules/panel.ts): one change of size at most, and
// never an in-between picture.
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { setPanelWindowSize } from '../../platform/desktop';
import { panelBox, windowSteps, sameBox, type PanelShow } from '../../rules/panel';

export function usePanelWindow(want: PanelShow): { view: PanelShow; /** What Ro says has room above the strip. */ above: boolean } {
  const [drawn, setDrawn] = useState(want);
  const [above, setAbove] = useState(true);
  const now = useRef<PanelShow | null>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const key = JSON.stringify(want);
  // One after another, so that two quick changes can't get into each other.
  useEffect(() => {
    queue.current = queue.current.then(async () => {
      for (const step of now.current ? windowSteps(now.current, want) : (['draw', 'resize'] as const)) {
        if (step === 'draw') flushSync(() => setDrawn(want));
        else {
          const box = panelBox(want);
          const room = await setPanelWindowSize(box).catch(() => true);
          if (box.above) setAbove(room);
        }
      }
      now.current = want;
    }).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  // As big as before: what is in it may change at once.
  return { view: sameBox(panelBox(want), panelBox(drawn)) ? want : drawn, above };
}
