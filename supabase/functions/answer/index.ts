// answer: what he tapped on a reminder, a widget or the watch while the phone's app was closed. The phone
// shows its own key (checked in there), so this function is deployed without Supabase's own check.
import { deps } from '../_shared/deps.ts';
import { answer } from '../_shared/live.ts';

Deno.serve((req) => answer(req, deps()));
