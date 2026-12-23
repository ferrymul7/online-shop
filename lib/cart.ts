"use client";

// Browser cart store (Requirements 2.1–2.4). The cart lives in localStorage only
// and is never sent to AWS until the customer places an order. Components read
// it with useCart(); other tabs pick up changes through the `storage` event.

import { useSyncExternalStore } from "react";
import {
  addItem,
  CART_STORAGE_KEY,
  itemCount,
  parseCart,
  removeItem,
  serializeCart,
  setQty,
  type CartItem,
} from "./cart-core";

const EMPTY: CartItem[] = [];
const listeners = new Set<() => void>();
let items: CartItem[] | null = null; // loaded on first read in the browser

function load(): CartItem[] {
  try {
    return parseCart(window.localStorage.getItem(CART_STORAGE_KEY));
  } catch {
    return EMPTY; // storage blocked (for example, some private browsing modes)
  }
}

function notify() {
  for (const listener of listeners) listener();
}

function onStorage(event: StorageEvent) {
  if (event.key !== null && event.key !== CART_STORAGE_KEY) return;
  items = parseCart(event.newValue);
  notify();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): CartItem[] {
  if (items === null) items = load();
  return items;
}

function getServerSnapshot(): CartItem[] {
  return EMPTY;
}

function update(next: CartItem[]) {
  items = next;
  try {
    if (next.length > 0) window.localStorage.setItem(CART_STORAGE_KEY, serializeCart(next));
    else window.localStorage.removeItem(CART_STORAGE_KEY);
  } catch {
    // Storage is full or blocked: the cart still works until the tab closes.
  }
  notify();
}

const noopSubscribe = () => () => {};

export function useCart() {
  const current = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  // False during server rendering and hydration, true once the browser cart is read.
  const ready = useSyncExternalStore(noopSubscribe, () => true, () => false);

  return {
    ready,
    items: current,
    count: itemCount(current),
    add: (productId: string, qty = 1) => update(addItem(getSnapshot(), productId, qty)),
    setQty: (productId: string, qty: number) => update(setQty(getSnapshot(), productId, qty)),
    remove: (productId: string) => update(removeItem(getSnapshot(), productId)),
    clear: () => update(EMPTY),
  };
}
