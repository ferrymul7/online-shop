"use client";

// Checkout form (Requirements 3.1, 3.2, 4.1, 4.5). Checks the fields in the
// browser with the same rules as the order route, then sends
// { customer, items, turnstileToken, company } to /api/order.

import Link from "next/link";
import { useCallback, useRef, useState, type FormEvent } from "react";
import { Turnstile, type TurnstileHandle } from "@/components/Turnstile";
import { useCart } from "@/lib/cart";
import { priceCart, type CartProduct } from "@/lib/cart-core";
import { formatCents } from "@/lib/format";
import { CONTACT_SENTENCE, ORDER_CONFIRMATION_NOTE, PAYMENT_NOTE, SHOP_EMAIL, SHOP_PHONE, SHOP_PHONE_TEL } from "@/lib/shop";
import { checkoutPrivacyNotice } from "@/lib/site-content";
import {
  addDays,
  customerFieldErrors,
  GIFT_MESSAGE_MAX,
  makeOrderRequestSchema,
  MAX_DAYS_AHEAD,
  todayInSingapore,
  type CustomerField,
  type FieldErrors,
  type OrderResponse,
  type OrderSummary,
} from "@/lib/order-schema";
import styles from "./checkout.module.css";

const FIELD_ORDER: CustomerField[] = ["name", "phone", "email", "deliveryDate", "address", "giftMessage"];

type Props = { products: CartProduct[]; siteKey: string | undefined };

export function CheckoutForm({ products, siteKey }: Props) {
  const { ready, items, clear } = useCart();
  const turnstile = useRef<TurnstileHandle>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [token, setToken] = useState<string | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [summary, setSummary] = useState<OrderSummary | null>(null);
  const [giftLength, setGiftLength] = useState(0);

  const onToken = useCallback((t: string | null) => setToken(t), []);
  const onTurnstileError = useCallback(
    () => setFormError("The security check could not load. Please refresh the page and try again."),
    [],
  );

  if (summary) return <Confirmation summary={summary} />;
  if (!ready) return <p>Loading your cart…</p>;
  if (items.length === 0) {
    return (
      <p>
        Your cart is empty. <Link href="/">Browse our bouquets</Link>
      </p>
    );
  }

  const { lines, unavailable, subtotalCents } = priceCart(items, products);
  if (unavailable.length > 0) {
    return (
      <p>
        Some items in your cart are no longer available. <Link href="/cart">Review your cart</Link>
      </p>
    );
  }

  if (!siteKey) {
    return (
      <p role="alert">
        Checkout is not available right now. To order, please {CONTACT_SENTENCE}.
      </p>
    );
  }

  const today = todayInSingapore();

  function focusFirstError(fieldErrors: FieldErrors) {
    const first = FIELD_ORDER.find((f) => fieldErrors[f]);
    if (first) formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setFormError("");

    const data = new FormData(event.currentTarget);
    const text = (name: string) => String(data.get(name) ?? "");
    const request = {
      customer: {
        name: text("name"),
        phone: text("phone"),
        email: text("email"),
        deliveryDate: text("deliveryDate"),
        address: text("address"),
        giftMessage: text("giftMessage"),
      },
      items: items.map(({ productId, qty }) => ({ productId, qty })),
      turnstileToken: token ?? "",
      company: text("sp_extra"), // sent as `company`, the honeypot key the route checks
    };

    const parsed = makeOrderRequestSchema().safeParse(request);
    if (!parsed.success) {
      const fieldErrors = customerFieldErrors(parsed.error);
      setErrors(fieldErrors);
      focusFirstError(fieldErrors);
      if (Object.keys(fieldErrors).length === 0) setFormError("Please check your order and try again.");
      return;
    }
    setErrors({});
    if (!token) {
      setFormError("Please wait for the security check below to finish, then press Place order again.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/order", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(request),
      });
      const result = (await response.json().catch(() => null)) as OrderResponse | null;

      if (response.ok && result?.ok) {
        clear(); // Requirement 3.6: only after the order email was sent
        setSummary(result.summary);
        window.scrollTo({ top: 0 });
        return;
      }

      if (result && !result.ok && result.error === "invalid_input" && result.fieldErrors) {
        setErrors(result.fieldErrors);
        focusFirstError(result.fieldErrors);
      }
      setFormError(
        result && !result.ok
          ? result.message
          : `We couldn't send your order. Your cart is saved. Please try again in a moment, or ${CONTACT_SENTENCE}.`,
      );
    } catch {
      setFormError(
        `We couldn't reach the shop. Please check your connection and try again, or ${CONTACT_SENTENCE}. Your cart is saved.`,
      );
    } finally {
      // Each token can be checked once, so get a fresh one for the next attempt.
      turnstile.current?.reset();
      setSubmitting(false);
    }
  }

  const field = (name: CustomerField) => ({
    id: name,
    name,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
  });
  const error = (name: CustomerField) =>
    errors[name] ? (
      <span id={`${name}-error`} className={styles.error}>
        {errors[name]}
      </span>
    ) : null;

  return (
    <div className={styles.layout}>
      <form ref={formRef} className={styles.form} onSubmit={handleSubmit} noValidate>
        <fieldset className={styles.fieldset}>
          <legend>Your details</legend>
          <label className={styles.label} htmlFor="name">Name</label>
          <input {...field("name")} type="text" autoComplete="name" required maxLength={100} />
          {error("name")}

          <label className={styles.label} htmlFor="phone">WhatsApp or Phone</label>
          <input {...field("phone")} type="tel" autoComplete="tel" inputMode="tel" required placeholder="9123 4567" />
          {error("phone")}

          <label className={styles.label} htmlFor="email">Email</label>
          <input {...field("email")} type="email" autoComplete="email" required maxLength={254} />
          {error("email")}
        </fieldset>

        <fieldset className={styles.fieldset}>
          <legend>Delivery</legend>
          <label className={styles.label} htmlFor="deliveryDate">Delivery date</label>
          <input
            {...field("deliveryDate")}
            type="date"
            required
            min={today}
            max={addDays(today, MAX_DAYS_AHEAD)}
          />
          {error("deliveryDate")}

          <label className={styles.label} htmlFor="address">Delivery Recipient, address, with postal code and (optional) mobile phone number</label>
          <textarea {...field("address")} autoComplete="street-address" required rows={3} maxLength={500} />
          {error("address")}

          <label className={styles.label} htmlFor="giftMessage">
            Gift message <span className={styles.optional}>(optional)</span>
          </label>
          <textarea
            {...field("giftMessage")}
            rows={3}
            maxLength={GIFT_MESSAGE_MAX}
            onChange={(e) => setGiftLength(e.target.value.length)}
          />
          <span className={styles.hint}>
            {giftLength}/{GIFT_MESSAGE_MAX}
          </span>
          {error("giftMessage")}
        </fieldset>

        {/* Honeypot (Requirement 4.4): hidden from people, often filled in by bots. The name
            and label avoid words like "company" that browser autofill would fill in for a
            real customer, which would silently drop their order. */}
        <div className={styles.honeypot} aria-hidden="true">
          <label htmlFor="sp_extra">Leave this field empty</label>
          <input id="sp_extra" name="sp_extra" type="text" tabIndex={-1} autoComplete="off" />
        </div>

        <Turnstile ref={turnstile} siteKey={siteKey} onToken={onToken} onError={onTurnstileError} />

        {formError && (
          <p role="alert" className={styles.formError}>
            {formError}
          </p>
        )}

        <button type="submit" className={styles.submit} disabled={submitting}>
          {submitting ? "Sending your order…" : "Place order"}
        </button>
        <p className={styles.hint}>
          {ORDER_CONFIRMATION_NOTE} {PAYMENT_NOTE}
        </p>
        <p className={styles.hint}>
          {checkoutPrivacyNotice}{" "}
          <Link href="/store-policies#privacy">How we handle your personal data</Link>
        </p>
      </form>

      <aside className={styles.summary} aria-label="Order summary">
        <h2>Your order</h2>
        <ul>
          {lines.map(({ item, product, lineCents }) => (
            <li key={item.productId}>
              <span>
                {product.name} × {item.qty}
              </span>
              <span>{formatCents(lineCents)}</span>
            </li>
          ))}
        </ul>
        <p className={styles.total}>
          <span>Subtotal</span>
          <strong>{formatCents(subtotalCents)}</strong>
        </p>
        <Link href="/cart">Edit cart</Link>
      </aside>
    </div>
  );
}

function Confirmation({ summary }: { summary: OrderSummary }) {
  const date = new Intl.DateTimeFormat("en-SG", { dateStyle: "full", timeZone: "UTC" }).format(
    new Date(`${summary.deliveryDate}T00:00:00Z`),
  );
  return (
    <section className={styles.confirmation} aria-live="polite">
      <h2>Thank you, {summary.customerName}!</h2>
      <p>
        We have received your order <strong>{summary.reference}</strong> for delivery on {date}. A copy has been
        sent to your email address. {ORDER_CONFIRMATION_NOTE} {PAYMENT_NOTE}
      </p>
      <ul>
        {summary.lines.map((line) => (
          <li key={line.name}>
            <span>
              {line.name} × {line.qty}
            </span>
            <span>{formatCents(line.lineCents)}</span>
          </li>
        ))}
      </ul>
      <p className={styles.total}>
        <span>Total</span>
        <strong>{formatCents(summary.totalCents)}</strong>
      </p>
      <p>
        Questions? Email <a href={`mailto:${SHOP_EMAIL}`}>{SHOP_EMAIL}</a>, or WhatsApp or call{" "}
        <a href={`tel:${SHOP_PHONE_TEL}`}>{SHOP_PHONE}</a>.
      </p>
      <Link href="/">Continue browsing</Link>
    </section>
  );
}
