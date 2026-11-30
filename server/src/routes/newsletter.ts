import { Router } from "express";
import { newsletterLimiter } from "../middleware/rateLimiter.js";
import { validateBody } from "../middleware/validate.js";
import { Subscriber } from "../models/Subscriber.js";
import { subscribe } from "../services/subscribers.js";
import { success } from "../utils/response.js";
import { newsletterSchema } from "../validators/newsletter.js";

const router = Router();

// POST /api/newsletter  { email, consent: true }
router.post(
  "/",
  newsletterLimiter,
  validateBody(newsletterSchema),
  async (req, res) => {
    await subscribe((req.body as { email: string }).email);
    success(res, { subscribed: true });
  },
);

// GET /api/newsletter/unsubscribe/:token  -- one click, no login, always the same answer
// (Stage 6 turns this into a confirm page plus POST, so email scanners cannot unsubscribe people.)
router.get("/unsubscribe/:token", async (req, res) => {
  const token = String(req.params.token);
  if (/^[a-f0-9]{48}$/.test(token)) await Subscriber.deleteOne({ token });
  res.type("html")
    .send(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Unsubscribed</title></head>
<body style="font-family:system-ui,sans-serif;max-width:480px;margin:80px auto;padding:0 20px;text-align:center">
<h1>You are unsubscribed</h1><p>You will not receive any more marketing emails from us.</p><p><a href="/">Back to the shop</a></p></body></html>`);
});

export default router;
