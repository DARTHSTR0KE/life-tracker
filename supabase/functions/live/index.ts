// live: what widgets, reminders and watch need, for a phone whose app is closed. The phone shows its own
// key (checked in there), so this function is deployed without Supabase's check of a signed-in person.
import { deps } from '../_shared/deps.ts';
import { live } from '../_shared/live.ts';

Deno.serve((req) => live(req, deps()));
