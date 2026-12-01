export {};

declare global {
  namespace Express {
    interface Request {
      /** Set by SessionMiddleware from the `eps_sid` cookie. */
      sessionId?: string;
    }
  }
}
