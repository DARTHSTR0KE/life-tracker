// wake: something changed on the laptop; tells his phones to look. The caller is a signed-in app (checked
// in there). Secret: FCM_SERVICE_ACCOUNT; without it, it says so and does nothing.
import { deps } from '../_shared/deps.ts';
import { wake } from '../_shared/live.ts';

Deno.serve((req) => wake(req, deps()));
