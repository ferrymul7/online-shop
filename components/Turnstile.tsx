"use client";

// Cloudflare Turnstile widget (Requirement 4.1). The widget mode (Managed) is set
// on the widget in the Cloudflare dashboard; the page only needs the site key.
// Tokens expire after 5 minutes: the widget refreshes them itself
// (`refresh-expired: auto`), and the parent is told so it never sends an expired
// token (Requirement 4.5). After each order attempt the parent calls reset(),
// because a token can be checked only once.

import Script from "next/script";
import { useCallback, useEffect, useImperativeHandle, useRef, type Ref } from "react";

type TurnstileOptions = {
  sitekey: string;
  action?: string;
  theme?: "light" | "dark" | "auto";
  size?: "normal" | "flexible" | "compact";
  "refresh-expired"?: "auto" | "manual" | "never";
  callback?: (token: string) => void;
  "expired-callback"?: () => void;
  "error-callback"?: (code: string) => boolean | void;
  "timeout-callback"?: () => void;
};

type TurnstileApi = {
  render: (container: HTMLElement, options: TurnstileOptions) => string;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

export type TurnstileHandle = { reset: () => void };

type Props = {
  siteKey: string;
  onToken: (token: string | null) => void;
  onError?: (code: string) => void;
  ref?: Ref<TurnstileHandle>;
};

const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

export function Turnstile({ siteKey, onToken, onError, ref }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const callbacks = useRef({ onToken, onError });

  useEffect(() => {
    callbacks.current = { onToken, onError };
  }, [onToken, onError]);

  const renderWidget = useCallback(() => {
    if (!window.turnstile || !container.current || widgetId.current) return;
    widgetId.current = window.turnstile.render(container.current, {
      sitekey: siteKey,
      action: "order",
      theme: "light",
      size: "flexible",
      "refresh-expired": "auto",
      callback: (token) => callbacks.current.onToken(token),
      "expired-callback": () => callbacks.current.onToken(null),
      "timeout-callback": () => callbacks.current.onToken(null),
      "error-callback": (code) => {
        callbacks.current.onToken(null);
        callbacks.current.onError?.(code);
      },
    });
  }, [siteKey]);

  useImperativeHandle(ref, () => ({
    reset: () => {
      callbacks.current.onToken(null);
      if (window.turnstile && widgetId.current) window.turnstile.reset(widgetId.current);
    },
  }));

  useEffect(() => {
    renderWidget(); // when the script is already loaded (client-side navigation)
    return () => {
      if (window.turnstile && widgetId.current) window.turnstile.remove(widgetId.current);
      widgetId.current = null;
    };
  }, [renderWidget]);

  return (
    <>
      <Script src={SCRIPT_SRC} strategy="afterInteractive" onReady={renderWidget} />
      <div ref={container} />
    </>
  );
}
