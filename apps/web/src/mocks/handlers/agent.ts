import { agentStreamRequestSchema, apiRoutes } from '@eps/contracts';
import { HttpResponse, http } from 'msw';
import { toSse } from '../agent/script';
import { traceFor } from '../agent/traces';
import { delay, parseBody } from './http';

/** Set to "offline" in sessionStorage to see Nova's offline state on mocks. */
const OFFLINE_SWITCH = 'eps-mock-nova';

export const agentHandlers = [
  http.post(apiRoutes.agentStream.path, async ({ request }) => {
    if (sessionStorage.getItem(OFFLINE_SWITCH) === 'offline') return HttpResponse.error();
    const body = await parseBody(request, agentStreamRequestSchema);
    if (body.error) return body.error;
    const trace = traceFor(body.data);
    const encoder = new TextEncoder();
    let cancelled = false;
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        for (const { after, event } of trace) {
          await delay(after);
          if (cancelled) return;
          controller.enqueue(encoder.encode(toSse(event)));
        }
        controller.close();
      },
      cancel() {
        cancelled = true;
      },
    });
    return new HttpResponse(stream, {
      headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' },
    });
  }),
];
