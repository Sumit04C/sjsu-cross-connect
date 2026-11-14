import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { lt, sql } from "drizzle-orm";
import type { Request, Response } from "express";
import { db, aiRequestSessionsTable } from "@workspace/db";

export const AI_REQUEST_LIMIT_MESSAGE =
  "You have reached the limit for this 24-hour period, try again later";

const AI_SESSION_COOKIE = "edu_connect_ai_session";
const AI_REQUEST_LIMIT = 5;
const AI_REQUEST_WINDOW_MS = 24 * 60 * 60 * 1000;
const AI_SESSION_RETENTION_MS = 2 * AI_REQUEST_WINDOW_MS;

let lastCleanupAt = 0;

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error("SESSION_SECRET is required for AI session limits.");
  }
  return secret;
}

function signSessionId(sessionId: string, secret: string): string {
  return createHmac("sha256", secret).update(sessionId).digest("hex");
}

function readCookieValue(req: Request): string | undefined {
  const prefix = `${AI_SESSION_COOKIE}=`;
  const cookie = (req.headers.cookie ?? "")
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix));

  if (!cookie) return undefined;

  try {
    return decodeURIComponent(cookie.slice(prefix.length));
  } catch {
    return undefined;
  }
}

function isValidSignedSession(value: string | undefined, secret: string): string | undefined {
  if (!value) return undefined;
  const [sessionId, signature, ...extra] = value.split(".");
  if (
    extra.length ||
    !/^[a-f0-9]{64}$/i.test(sessionId ?? "") ||
    !/^[a-f0-9]{64}$/i.test(signature ?? "")
  ) {
    return undefined;
  }

  const expected = Buffer.from(signSessionId(sessionId, secret), "hex");
  const received = Buffer.from(signature, "hex");
  return expected.length === received.length && timingSafeEqual(expected, received)
    ? sessionId
    : undefined;
}

function getOrCreateSessionId(req: Request, res: Response, secret: string): string {
  const existing = isValidSignedSession(readCookieValue(req), secret);
  if (existing) return existing;

  const sessionId = randomBytes(32).toString("hex");
  const forwardedProtocol = req
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim()
    .toLowerCase();

  res.cookie(AI_SESSION_COOKIE, `${sessionId}.${signSessionId(sessionId, secret)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: req.secure || forwardedProtocol === "https" || process.env.NODE_ENV === "production",
    path: "/api/ai",
  });
  return sessionId;
}

async function cleanupExpiredSessions(req: Request): Promise<void> {
  const now = Date.now();
  if (now - lastCleanupAt < AI_REQUEST_WINDOW_MS) return;
  lastCleanupAt = now;

  try {
    await db
      .delete(aiRequestSessionsTable)
      .where(
        lt(
          aiRequestSessionsTable.updatedAt,
          new Date(now - AI_SESSION_RETENTION_MS),
        ),
      );
  } catch (error) {
    req.log.warn({ err: error }, "Could not clean expired AI session counters");
  }
}

export async function consumeAiRequestSlot(
  req: Request,
  res: Response,
): Promise<{ allowed: boolean; retryAfterSeconds?: number }> {
  const secret = getSessionSecret();
  const sessionId = getOrCreateSessionId(req, res, secret);
  const sessionHash = createHash("sha256").update(sessionId).digest("hex");

  await cleanupExpiredSessions(req);

  const [usage] = await db
    .insert(aiRequestSessionsTable)
    .values({
      sessionHash,
      windowStartedAt: new Date(),
      requestCount: 1,
    })
    .onConflictDoUpdate({
      target: aiRequestSessionsTable.sessionHash,
      set: {
        requestCount: sql`CASE
          WHEN ${aiRequestSessionsTable.windowStartedAt} <= NOW() - INTERVAL '24 hours' THEN 1
          WHEN ${aiRequestSessionsTable.requestCount} < 6 THEN ${aiRequestSessionsTable.requestCount} + 1
          ELSE 6
        END`,
        windowStartedAt: sql`CASE
          WHEN ${aiRequestSessionsTable.windowStartedAt} <= NOW() - INTERVAL '24 hours' THEN NOW()
          ELSE ${aiRequestSessionsTable.windowStartedAt}
        END`,
        updatedAt: new Date(),
      },
    })
    .returning({
      requestCount: aiRequestSessionsTable.requestCount,
      windowStartedAt: aiRequestSessionsTable.windowStartedAt,
    });

  const allowed = usage.requestCount <= AI_REQUEST_LIMIT;
  if (allowed) return { allowed: true };

  const elapsedMs = Date.now() - usage.windowStartedAt.getTime();
  return {
    allowed: false,
    retryAfterSeconds: Math.max(1, Math.ceil((AI_REQUEST_WINDOW_MS - elapsedMs) / 1000)),
  };
}
