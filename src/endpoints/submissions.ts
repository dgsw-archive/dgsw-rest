import { Hono } from "hono";
import { bearerAuth } from "hono/bearer-auth";
import { bodyLimit } from "hono/body-limit";
import { z } from "zod";
import { QUOTES_LIST } from "../data/quotes-list";
import { store } from "../data/store";
import admin from "../page/admin.html";

export const submissions = new Hono<{ Bindings: Env & { ADMIN_TOKEN?: string } }>();
const input = z.object({
  name: z.string().trim().min(1).max(40),
  affiliation: z.string().trim().max(40).optional(),
  quote: z.string().trim().min(1).max(1000),
});

submissions.post("/quote/submit", bodyLimit({ maxSize: 8192 }), async (c) => {
  const parsed = input.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ success: false }, 400);
  const { name, quote, affiliation = "" } = parsed.data;
  if (QUOTES_LIST.some(q => q.name === name && q.quote === quote) ||
      !await store(c.env).submit({ name, quote, affiliation })) {
    return c.json({ success: false }, 409);
  }
  return c.json({ success: true }, 201);
});

submissions.get("/admin", (c) => c.html(admin));
submissions.use("/admin/*", async (c, next) => {
  c.header("Cache-Control", "no-store");
  const token = c.env.ADMIN_TOKEN;
  if (!token) return c.json({ success: false }, 503);
  return bearerAuth({ token })(c, next);
});

submissions.get("/admin/pending", async (c) => {
  return c.json(await store(c.env).pending());
});

submissions.post("/admin/:id/:action", async (c) => {
  const { id, action } = c.req.param();
  if (!Number.isSafeInteger(+id) || +id < 1 || (action !== "approve" && action !== "reject")) {
    return c.json({ success: false }, 400);
  }
  const success = await store(c.env).review(+id, action);
  return c.json({ success }, success ? 200 : 404);
});
