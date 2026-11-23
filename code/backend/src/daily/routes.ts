import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { ApiError } from "../lib/errors";
import { type AppEnv, getSessionUser, requireAuth } from "../lib/session";
import { finishDailyAttempt, getDailyChallenge, startDailyAttempt } from "./challenge";

export const dailyRoutes = new Hono<AppEnv>();

dailyRoutes.get("/", async (c) => {
  const user = await getSessionUser(c.req.raw.headers);
  c.header("Cache-Control", "private, no-store");
  return c.json(getDailyChallenge(user?.id));
});

dailyRoutes.post("/start", requireAuth, (c) => {
  if (!c.req.header("Content-Type")?.startsWith("application/json")) {
    throw ApiError.badRequest("invalid_input", "Use a JSON request.");
  }
  return c.json(startDailyAttempt(c.get("user")), 201);
});

dailyRoutes.post(
  "/finish",
  requireAuth,
  bodyLimit({ maxSize: 2048 }),
  async (c) => {
    if (!c.req.header("Content-Type")?.startsWith("application/json")) {
      throw ApiError.badRequest("invalid_input", "Use a JSON request.");
    }
    const body = await c.req.json().catch(() => null);
    if (typeof body?.attemptId !== "string" || body.attemptId.length !== 36 ||
        typeof body?.text !== "string" || body.text.length > 500) {
      throw ApiError.badRequest("invalid_input", "An attempt and typed passage are required.");
    }
    return c.json(finishDailyAttempt(c.get("user").id, body.attemptId, body.text));
  },
);
