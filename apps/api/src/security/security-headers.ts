import type { RequestHandler } from 'express';
import helmet from 'helmet';

/**
 * Only what the web app loads: its own bundle, Fontsource files and API calls ('self'); the
 * official YouTube embed; Nova's voice, played from a blob of /api/agent/speech audio. Styles
 * allow inline because the theme registry, sonner, vaul and Radix's scroll lock insert <style>
 * elements at runtime; scripts never run inline.
 */
const CONTENT_SECURITY_POLICY = {
  useDefaults: false,
  directives: {
    defaultSrc: ["'self'"],
    scriptSrc: ["'self'"],
    styleSrc: ["'self'", "'unsafe-inline'"],
    imgSrc: ["'self'"],
    fontSrc: ["'self'"],
    connectSrc: ["'self'"],
    mediaSrc: ["'self'", 'blob:'],
    frameSrc: ['https://www.youtube-nocookie.com'],
    objectSrc: ["'none'"],
    baseUri: ["'self'"],
    formAction: ["'self'"],
    frameAncestors: ["'none'"],
  },
} as const;

/** The microphone is Nova's voice input (Web Speech); nothing else asks for a device. */
const PERMISSIONS_POLICY = 'camera=(), geolocation=(), payment=(), usb=(), microphone=(self)';

/**
 * Headers on every response, API and static files alike. No `upgrade-insecure-requests` and
 * HSTS only on an HTTPS deployment: the app must keep working on http://localhost and on a
 * phone at http://<LAN address>:3000. YouTube refuses embeds that send no referrer, so the
 * referrer policy keeps the origin on cross-origin requests.
 */
export function securityHeaders(https: boolean): RequestHandler[] {
  return [
    helmet({
      contentSecurityPolicy: CONTENT_SECURITY_POLICY,
      strictTransportSecurity: https,
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
      xFrameOptions: { action: 'deny' },
    }),
    (_req, res, next) => {
      res.setHeader('Permissions-Policy', PERMISSIONS_POLICY);
      next();
    },
  ];
}
