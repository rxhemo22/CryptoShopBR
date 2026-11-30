import { Router } from "express";
import { lookupLimiter, orderLimiter } from "../middleware/rateLimiter.js";
import { validateBody } from "../middleware/validate.js";
import { Order, toOrderDto } from "../models/Order.js";
import {
  changeStatus,
  createOrder,
  type NewOrderInput,
} from "../services/orders.js";
import { created, error, success } from "../utils/response.js";
import {
  IDEMPOTENCY_KEY,
  lookupSchema,
  orderSchema,
} from "../validators/order.js";

const router = Router();

type Lookup = { orderNumber: string; email: string };

// POST /api/orders  (public, guest checkout; header "Idempotency-Key" prevents duplicate orders)
router.post("/", orderLimiter, validateBody(orderSchema), async (req, res) => {
  const rawKey = req.get("idempotency-key");
  if (rawKey !== undefined && !IDEMPOTENCY_KEY.test(rawKey)) {
    error(res, "Invalid Idempotency-Key header.", 400);
    return;
  }
  const result = await createOrder(req.body as NewOrderInput, rawKey);
  if (!result.ok) {
    error(res, result.error, result.status);
    return;
  }
  created(res, toOrderDto(result.order));
});

// POST /api/orders/lookup  { orderNumber, email }
router.post(
  "/lookup",
  lookupLimiter,
  validateBody(lookupSchema),
  async (req, res) => {
    const { orderNumber, email } = req.body as Lookup;
    const order =
      orderNumber && email
        ? await Order.findOne({ orderNumber, "customer.email": email })
        : null;
    if (!order) {
      error(res, "No order found with that number and email.", 404);
      return;
    }
    success(res, toOrderDto(order));
  },
);

// POST /api/orders/cancel  { orderNumber, email }  -- customers can cancel their own unpaid order
router.post(
  "/cancel",
  lookupLimiter,
  validateBody(lookupSchema),
  async (req, res) => {
    const { orderNumber, email } = req.body as Lookup;
    const order =
      orderNumber && email
        ? await Order.findOne({ orderNumber, "customer.email": email })
        : null;
    if (!order) {
      error(res, "No order found with that number and email.", 404);
      return;
    }
    if (order.status !== "awaiting_payment") {
      error(
        res,
        "This order can no longer be cancelled here. Please contact us.",
        409,
      );
      return;
    }
    const result = await changeStatus(
      order.id as string,
      "cancelled",
      "",
      "Cancelled by customer",
    );
    if (!result.ok) {
      error(res, result.error, result.status);
      return;
    }
    success(res, toOrderDto(result.order));
  },
);

export default router;
