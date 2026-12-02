import { z } from 'zod';

// In a browser these schemas run under the api's Content-Security-Policy, which has no
// 'unsafe-eval'. zod probes for eval when the first object schema is built; the probe fails safely
// there, but the browser reports it as a violation on every page load. index.ts imports this
// module first, so the setting is in place before any schema exists. Node keeps the compiled parsers.
if ('document' in globalThis) z.config({ jitless: true });
