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

function button(href: string, label: string): string {
  return `<p style="margin:24px 0"><a href="${escapeHtml(href)}" style="display:inline-block;background:#c9a227;color:#15110a;padding:12px 24px;border-radius:10px;text-decoration:none;font-weight:bold">${escapeHtml(label)}</a></p>`;
}

export interface BuiltEmail {
  subject: string;
  html: string;
  text: string;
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

export function verifyEmailEmail(
  storeName: string,
  link: string,
  code: string,
): BuiltEmail {
  return {
    subject: "Confirm your email address",
    html: wrap(
      storeName,
      `<p>Confirm your email address to finish creating your account.</p>${button(link, "Confirm email")}
<p>Or type this code on the confirmation page:</p>
<p style="font-size:28px;letter-spacing:6px;font-weight:bold;color:#e3bd45">${escapeHtml(code)}</p>
<p style="color:#b9c0cd">The link and code work for 24 hours. If you did not sign up, ignore this email.</p>`,
    ),
    text: `Confirm your email address for ${storeName}.\n\nOpen this link: ${link}\n\nOr type this code on the confirmation page: ${code}\n\nThe link and code work for 24 hours. If you did not sign up, ignore this email.`,
  };
}

export function resetPasswordEmail(
  storeName: string,
  link: string,
): BuiltEmail {
  return {
    subject: "Reset your password",
    html: wrap(
      storeName,
      `<p>We received a request to reset your password.</p>${button(link, "Choose a new password")}
<p style="color:#b9c0cd">The link works for 1 hour and only once. If you did not ask for this, ignore this email; your password has not changed.</p>`,
    ),
    text: `We received a request to reset your ${storeName} password.\n\nOpen this link: ${link}\n\nThe link works for 1 hour and only once. If you did not ask for this, ignore this email.`,
  };
}

export function accountExistsEmail(
  storeName: string,
  loginLink: string,
  resetLink: string,
): BuiltEmail {
  return {
    subject: "You already have an account",
    html: wrap(
      storeName,
      `<p>Someone tried to create an account with this email address, but you already have one.</p>${button(loginLink, "Log in")}
<p>Forgotten your password? <a href="${escapeHtml(resetLink)}" style="color:#e3bd45">Reset it here</a>.</p>
<p style="color:#b9c0cd">If this was not you, you can ignore this email.</p>`,
    ),
    text: `Someone tried to create a ${storeName} account with this email address, but you already have one.\n\nLog in: ${loginLink}\nForgotten your password? ${resetLink}\n\nIf this was not you, ignore this email.`,
  };
}
