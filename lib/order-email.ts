// Order email to the shop owner (Requirement 3.5): subject, plain text and HTML.
// Every customer-supplied value is escaped in the HTML and stripped of line breaks
// in the subject.

import { formatCents } from "./format";
import type { Customer, OrderSummaryLine } from "./order-schema";
import { ORDER_CONFIRMATION_NOTE, PAYMENT_NOTE, SHOP_EMAIL, SHOP_PHONE } from "./shop";

export type OrderEmail = { subject: string; text: string; html: string };

export type OrderEmailInput = {
  reference: string;
  customer: Customer;
  lines: OrderSummaryLine[];
  totalCents: number;
  receivedAt: Date;
};

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function oneLine(value: string): string {
  return value.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
}

export function formatDeliveryDate(isoDate: string): string {
  return new Intl.DateTimeFormat("en-SG", { dateStyle: "full", timeZone: "UTC" }).format(
    new Date(`${isoDate}T00:00:00Z`),
  );
}

function formatReceived(at: Date): string {
  return new Intl.DateTimeFormat("en-SG", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Singapore",
  }).format(at);
}

export function buildOrderEmail({ reference, customer, lines, totalCents, receivedAt }: OrderEmailInput): OrderEmail {
  const delivery = formatDeliveryDate(customer.deliveryDate);
  const received = formatReceived(receivedAt);
  const subject = oneLine(`New order ${reference}: ${customer.name}, delivery ${delivery}`).slice(0, 200);

  const itemLines = lines.map(
    (l) => `- ${l.qty} x ${oneLine(l.name)} @ ${formatCents(l.unitCents)} = ${formatCents(l.lineCents)}`,
  );
  const text = [
    `New order ${reference}`,
    `Received: ${received} (Singapore time)`,
    "",
    `Delivery date: ${delivery}`,
    "Delivery recipient, address and postal code:",
    customer.address,
    "",
    `Customer: ${oneLine(customer.name)}`,
    `WhatsApp or Phone: ${oneLine(customer.phone)}`,
    `Email: ${customer.email}`,
    "",
    "Gift message:",
    customer.giftMessage || "(none)",
    "",
    "Items:",
    ...itemLines,
    `Total: ${formatCents(totalCents)}`,
    "",
    "Prices were taken from the catalog when the order was received.",
    `The customer was told: "${PAYMENT_NOTE}"`,
    "Reply to this email to answer the customer.",
  ].join("\n");

  const e = escapeHtml;
  const multiline = (v: string) => e(v).replace(/\r?\n/g, "<br>");
  const rows = lines
    .map(
      (l) =>
        `<tr><td style="padding:4px 12px 4px 0">${e(l.name)}</td>` +
        `<td style="padding:4px 12px;text-align:right">${l.qty}</td>` +
        `<td style="padding:4px 12px;text-align:right">${e(formatCents(l.unitCents))}</td>` +
        `<td style="padding:4px 0 4px 12px;text-align:right">${e(formatCents(l.lineCents))}</td></tr>`,
    )
    .join("");
  const html = `<!doctype html>
<html><body style="font-family:Arial,Helvetica,sans-serif;color:#171717;line-height:1.5">
<h2 style="margin:0 0 4px">New order ${e(reference)}</h2>
<p style="margin:0 0 16px;color:#555">Received ${e(received)} (Singapore time)</p>
<h3 style="margin:16px 0 4px">Delivery</h3>
<p style="margin:0"><strong>${e(delivery)}</strong><br>${multiline(customer.address)}</p>
<h3 style="margin:16px 0 4px">Customer</h3>
<p style="margin:0">${e(customer.name)}<br>
<a href="tel:${e(customer.phone.replace(/[^0-9+]/g, ""))}">${e(customer.phone)}</a><br>
<a href="mailto:${e(customer.email)}">${e(customer.email)}</a></p>
<h3 style="margin:16px 0 4px">Gift message</h3>
<p style="margin:0">${customer.giftMessage ? multiline(customer.giftMessage) : "<em>(none)</em>"}</p>
<h3 style="margin:16px 0 4px">Items</h3>
<table style="border-collapse:collapse">
<tr><th style="text-align:left;padding:4px 12px 4px 0">Bouquet</th><th style="padding:4px 12px">Qty</th><th style="padding:4px 12px">Unit price</th><th style="padding:4px 0 4px 12px">Line total</th></tr>
${rows}
<tr><td colspan="3" style="padding:8px 12px 4px 0;border-top:1px solid #ddd"><strong>Total</strong></td><td style="padding:8px 0 4px 12px;border-top:1px solid #ddd;text-align:right"><strong>${e(formatCents(totalCents))}</strong></td></tr>
</table>
<p style="margin:16px 0 0;color:#555">Prices were taken from the catalog when the order was received.
The customer was told: &ldquo;${e(PAYMENT_NOTE)}&rdquo; Reply to this email to answer the customer.</p>
</body></html>`;

  return { subject, text, html };
}


export function buildCustomerOrderEmail({ reference, customer, lines, totalCents }: OrderEmailInput): OrderEmail {
  const delivery = formatDeliveryDate(customer.deliveryDate);
  const subject = oneLine(`Seven Petals: we received your order ${reference}`).slice(0, 200);
  const itemLines = lines.map(
    (l) => `- ${l.qty} x ${oneLine(l.name)} @ ${formatCents(l.unitCents)} = ${formatCents(l.lineCents)}`,
  );
  const text = [
    `Thank you, ${oneLine(customer.name)}!`,
    "",
    `We have received your order ${reference} for delivery on ${delivery}.`,
    ORDER_CONFIRMATION_NOTE,
    PAYMENT_NOTE,
    "",
    "Delivery recipient, address and postal code:",
    customer.address,
    "",
    "Gift message:",
    customer.giftMessage || "(none)",
    "",
    "Items:",
    ...itemLines,
    `Total: ${formatCents(totalCents)}`,
    "",
    `Questions? WhatsApp or call ${SHOP_PHONE}, or email ${SHOP_EMAIL} with your order reference.`,
    "",
    "Seven Petals Florist",
  ].join("\n");
  const e = escapeHtml;
  const multiline = (v: string) => e(v).replace(/\r?\n/g, "<br>");
  const rows = lines
    .map(
      (l) =>
        `<tr><td style="padding:4px 12px 4px 0">${e(l.name)}</td>` +
        `<td style="padding:4px 12px;text-align:right">${l.qty}</td>` +
        `<td style="padding:4px 12px;text-align:right">${e(formatCents(l.unitCents))}</td>` +
        `<td style="padding:4px 0 4px 12px;text-align:right">${e(formatCents(l.lineCents))}</td></tr>`,
    )
    .join("");
  const html = `<!doctype html>
<html><body style="font-family:Arial,Helvetica,sans-serif;color:#171717;line-height:1.5">
<h2 style="margin:0 0 4px">Thank you, ${e(customer.name)}!</h2>
<p style="margin:0 0 12px">We have received your order <strong>${e(reference)}</strong> for delivery on <strong>${e(delivery)}</strong>.</p>
<p style="margin:0 0 12px">${e(ORDER_CONFIRMATION_NOTE)} ${e(PAYMENT_NOTE)}</p>
<h3 style="margin:16px 0 4px">Delivery</h3>
<p style="margin:0">${multiline(customer.address)}</p>
<h3 style="margin:16px 0 4px">Gift message</h3>
<p style="margin:0">${customer.giftMessage ? multiline(customer.giftMessage) : "<em>(none)</em>"}</p>
<h3 style="margin:16px 0 4px">Items</h3>
<table style="border-collapse:collapse">
<tr><th style="text-align:left;padding:4px 12px 4px 0">Bouquet</th><th style="padding:4px 12px">Qty</th><th style="padding:4px 12px">Unit price</th><th style="padding:4px 0 4px 12px">Line total</th></tr>
${rows}
<tr><td colspan="3" style="padding:8px 12px 4px 0;border-top:1px solid #ddd"><strong>Total</strong></td><td style="padding:8px 0 4px 12px;border-top:1px solid #ddd;text-align:right"><strong>${e(formatCents(totalCents))}</strong></td></tr>
</table>
<p style="margin:16px 0 0;color:#555">Questions? WhatsApp or call ${e(SHOP_PHONE)}, or email ${e(SHOP_EMAIL)} with your order reference.</p>
<p style="margin:12px 0 0">Seven Petals Florist</p>
</body></html>`;
  return { subject, text, html };
}
