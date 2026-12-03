// Erreur avec code HTTP, renvoyée telle quelle au client
export class HttpError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}
export const bad = (message, status = 400) => new HttpError(message, status);
