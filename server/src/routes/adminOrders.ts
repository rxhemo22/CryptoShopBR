import { Router } from "express";
import { validateBody } from "../middleware/validate.js";
import { Order, toAdminOrderDto } from "../models/Order.js";
import { changeStatus, expireStale } from "../services/orders.js";
import { error, success } from "../utils/response.js";
import { isObjectId } from "../utils/text.js";
import { orderStatusSchema } from "../validators/admin.js";

const router = Router(); // mounted behind the admin guard in app.ts

// GET /api/admin/orders
router.get("/", async (_req, res) => {
  await expireStale();
  const list = await Order.find().sort({ createdAt: -1 }).limit(200);
  success(res, list.map(toAdminOrderDto));
});

// PATCH /api/admin/orders/:id/status  { status: 'paid' | 'shipped' | 'cancelled', txReference? }
router.patch(
  "/:id/status",
  validateBody(orderStatusSchema),
  async (req, res) => {
    const id = String(req.params.id);
    if (!isObjectId(id)) {
      error(res, "Order not found", 404);
      return;
    }
    const { status, txReference } = req.body as {
      status: "paid" | "shipped" | "cancelled";
      txReference?: string;
    };
    const result = await changeStatus(id, status, txReference ?? "");
    if (!result.ok) {
      error(res, result.error, result.status);
      return;
    }
    success(res, toAdminOrderDto(result.order));
  },
);

export default router;
