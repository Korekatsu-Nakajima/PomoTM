"use client";

import { useSyncExternalStore } from "react";

const activeLinkingOperations = new Set<symbol>();
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

export function beginAccountLinking(): symbol {
  const token = Symbol("account-linking");
  activeLinkingOperations.add(token);
  emit();
  return token;
}

export function finishAccountLinking(token: symbol): void {
  if (!activeLinkingOperations.delete(token)) return;
  emit();
}

export function isAccountLinkingActive(): boolean {
  return activeLinkingOperations.size > 0;
}

export function finishAccountLinkingAfterSignOut(): void {
  if (activeLinkingOperations.size === 0) return;
  activeLinkingOperations.clear();
  emit();
}

export function subscribeAccountLinking(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useAccountLinkingActive(): boolean {
  return useSyncExternalStore(subscribeAccountLinking, isAccountLinkingActive, () => false);
}
