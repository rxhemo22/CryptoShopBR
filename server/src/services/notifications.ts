import type { OrderDoc } from "../models/Order.js";
import { getSettings } from "../models/Settings.js";
import { sendEmail } from "./email/index.js";
import { escapeHtml, orderConfirmEmail, wrap } from "./email/templates.js";

/** Called when an order becomes paid. Failures are logged and never break the payment. */
export async function notifyNewOrder(order: OrderDoc): Promise<void> {
  try {
    const settings = await getSettings();
    const { subject, html } = orderConfirmEmail(
      {
        orderNumber: order.orderNumber,
        items: order.items,
        totalCents: order.totalCents,
        currency: order.currency,
        customer: order.customer,
      },
      settings.storeName,
    );
    await sendEmail({ to: order.customer.email, subject, html });

    if (
      settings.contact &&
      /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(settings.contact)
    ) {
      const lines = order.items
        .map((i) => `${i.qty} x ${escapeHtml(i.name)}`)
        .join("<br>");
      await sendEmail({
        to: settings.contact,
        subject: `New paid order ${order.orderNumber}: ${(order.totalCents / 100).toFixed(2)} ${order.currency}`,
        html: wrap(
          settings.storeName,
          `<p>New paid order <strong>${escapeHtml(order.orderNumber)}</strong></p>
<p>${escapeHtml(order.customer.name)}, ${escapeHtml(order.customer.phone)}<br>${escapeHtml(order.customer.email)}</p>
<p>${lines}</p>
<p>${escapeHtml(order.address.line1)}, ${escapeHtml(order.address.postalCode)} ${escapeHtml(order.address.city)}, ${escapeHtml(order.address.country)}</p>`,
        ),
      });
    }
  } catch (err) {
    console.error("[notifications] notifyNewOrder failed:", err);
  }
}
