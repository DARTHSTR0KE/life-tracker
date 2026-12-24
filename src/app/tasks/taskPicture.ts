import { isCallTask } from '../../rules/scene';
import type { PictureName } from '../../scenes/pictures';

/** What he is seen doing next to one task. */
export const taskPicture = (title: string): PictureName =>
  isCallTask(title) ? 'call' : /^(re)?pack(ing)?\b/i.test(title.trim()) ? 'pack' : /\b(gym|work ?out|leg day)\b/i.test(title) ? 'gym' : /^read\b/i.test(title.trim()) ? 'read' : 'work';
