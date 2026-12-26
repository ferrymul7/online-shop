// Shop details shown to customers. Safe to import from browser code.

export const SHOP_NAME = "Seven Petals";
export const SHOP_EMAIL = "seven_petals@outlook.com";
export const SHOP_PHONE = "+65 8879 7768";
export const SHOP_PHONE_TEL = "+6588797768"; // for tel: links
export const SHOP_WHATSAPP_URL = "https://wa.me/6588797768";
export const SITE_URL = "https://www.sevenpetals.shop";
export const INSTAGRAM_URL = "https://www.instagram.com/seven_petals.sg";
export const INSTAGRAM_HANDLE = "@seven_petals.sg";

export const OPENING_HOURS =
  "Monday–Saturday, 9am–5pm; closed on Sundays and Singapore public holidays";
export const FREE_DELIVERY_AREAS = [
  "East Coast",
  "Marine Parade",
  "Siglap",
  "Eunos",
  "Marine Terrace",
] as const;
export const FREE_DELIVERY_TEXT = FREE_DELIVERY_AREAS.join(", ");
export const PREORDER_TEXT = "Please preorder at least 2 days ahead";
export const DELIVERY_SUMMARY =
  `Free delivery to ${FREE_DELIVERY_TEXT}. Islandwide delivery is available outside these areas, with the fee quoted on WhatsApp. Delivery time is arranged individually on WhatsApp.`;
export const SELF_COLLECTION_TEXT =
  "Self-collection is in East Coast, by appointment, with S$5–10 off depending on item.";

export const PAYMENT_NOTE =
  "PayNow, PayLah and PayPal are accepted. Please pay after we confirm your order details and before delivery.";

export const ORDER_CONFIRMATION_NOTE =
  "Your order is confirmed once our florist follows up with you on WhatsApp to confirm any personalisation, flower selections, delivery timing, recipient details and payment.";

export const CONTACT_SENTENCE = `contact us by email at ${SHOP_EMAIL}, or WhatsApp or call ${SHOP_PHONE}`;

export function whatsappUrl(message?: string) {
  return message
    ? `${SHOP_WHATSAPP_URL}?text=${encodeURIComponent(message)}`
    : SHOP_WHATSAPP_URL;
}
