/**
 * identity.ts — lightweight "who is this" for a trusted internal tool.
 *
 * There are no accounts or passwords. Each browser picks a name once, stores it
 * locally, and sends it on every API call as the X-User-Name header. The server
 * stamps that name onto the rows a caller creates so a shared list stays
 * attributable when several people are working at the same time.
 *
 * This is organizational, not access control: anyone can send any name. It
 * answers "who saved this?", not "is this person allowed to?". Swapping it for
 * real sessions later means changing only currentUser().
 */
import type { RequestHandler, Request } from "express";

export const USER_NAME_HEADER = "x-user-name";

// Long enough for "Firstname Lastname" with room to spare; guards against a
// client stuffing an unbounded string into every row it touches.
const MAX_NAME_LENGTH = 60;

declare module "express-serve-static-core" {
  interface Request {
    /** Display name of the caller, or null when the browser hasn't set one. */
    userName: string | null;
  }
}

/**
 * Header values travel as latin1, so the client percent-encodes the name to keep
 * non-ASCII intact. Undo that, collapse whitespace, and cap the length. Returns
 * null for anything missing or blank so callers get one "unknown" shape.
 */
function parseUserName(raw: string | undefined): string | null {
  if (!raw) return null;
  let decoded: string;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    decoded = raw; // malformed escape — fall back to the literal header value
  }
  const cleaned = decoded.replace(/\s+/g, " ").trim().slice(0, MAX_NAME_LENGTH);
  return cleaned || null;
}

export const identify: RequestHandler = (req, _res, next) => {
  req.userName = parseUserName(req.get(USER_NAME_HEADER));
  next();
};

/** The caller's name, for stamping onto rows they create. */
export function currentUser(req: Request): string | null {
  return req.userName ?? null;
}
