/** Escapes text before it is placed in an HTML email, so a customer name can never inject markup. */
export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function money(cents: number, currency: string): string {
  return `${(cents / 100).toFixed(2)} ${escapeHtml(currency)}`;
}

export function wrap(storeName: string, body: string): string {
  return `<!doctype html><html><body style="margin:0;background:#0a0e17;padding:24px;font-family:Arial,Helvetica,sans-serif">
<div style="max-width:600px;margin:auto;background:#0f1522;border:1px solid #2b3550;border-radius:12px;padding:28px;color:#f5efe6">
<h2 style="margin:0 0 16px;color:#c9a227">${escapeHtml(storeName)}</h2>${body}</div></body></html>`;
}

export function orderConfirmEmail(
  order: {
    orderNumber: string;
    items: { name: string; qty: number; priceCents: number }[];
    totalCents: number;
    currency: string;
    customer: { name: string };
  },
  storeName: string,
) {
  const rows = order.items
    .map(
      (i) =>
        `<tr><td style="padding:6px 0">${escapeHtml(i.name)}</td><td style="padding:6px 8px">${i.qty}</td><td style="padding:6px 0;text-align:right">${money(i.priceCents * i.qty, order.currency)}</td></tr>`,
    )
    .join("");
  const html = wrap(
    storeName,
    `<p>Thank you for your order, <strong>${escapeHtml(order.customer.name)}</strong>.</p>
<p>Order number: <strong>${escapeHtml(order.orderNumber)}</strong></p>
<table style="width:100%;border-collapse:collapse;color:#f5efe6">${rows}</table>
<p style="margin-top:16px">Total: <strong>${money(order.totalCents, order.currency)}</strong></p>`,
  );
  return { subject: `Order confirmed: ${order.orderNumber}`, html };
}
