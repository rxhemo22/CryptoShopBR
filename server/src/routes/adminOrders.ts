import { Router } from "express";
import { Order, toAdminOrderDto } from "../models/Order.js";
import { changeStatus, expireStale } from "../services/orders.js";
import { error, success } from "../utils/response.js";
import { isObjectId } from "../utils/text.js";

const router = Router(); // mounted behind requireAdmin in app.ts

// GET /api/admin/orders
router.get("/", async (_req, res) => {
  await expireStale();
  const list = await Order.find().sort({ createdAt: -1 }).limit(200);
  success(res, list.map(toAdminOrderDto));
});

// PATCH /api/admin/orders/:id/status  { status: 'paid' | 'shipped' | 'cancelled', txReference? }
router.patch("/:id/status", async (req, res) => {
  const id = String(req.params.id);
  const to = req.body?.status;
  if (!isObjectId(id)) {
    error(res, "Order not found", 404);
    return;
  }
  if (to !== "paid" && to !== "shipped" && to !== "cancelled") {
    error(res, "Status must be paid, shipped or cancelled.", 400);
    return;
  }
  const tx =
    typeof req.body?.txReference === "string"
      ? req.body.txReference.trim().slice(0, 200)
      : "";
  const result = await changeStatus(id, to, tx);
  if (!result.ok) {
    error(res, result.error, result.status);
    return;
  }
  success(res, toAdminOrderDto(result.order));
});

export default router;
