"use client";

import { useEffect, useRef, useState } from "react";
import { releaseStorageLease, renewStorageLease, tryAcquireStorageLease } from "@/lib/browserLock";

type LockManagerLike = {
  request<T>(name: string, options: { mode: "exclusive" }, callback: () => Promise<T>): Promise<T>;
};

const LOCK_NAME = "pomotm-game-data-writer";
const FALLBACK_KEY = "pomotm:lock:v1:pomotm-game-data-writer";
const LEASE_MILLISECONDS = 6_000;

function ownerId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  }
}

export function useGameWriterLease(): boolean {
  const [writer, setWriter] = useState(false);
  const ownerRef = useRef(ownerId());

  useEffect(() => {
    let disposed = false;
    let releaseWebLock: (() => void) | null = null;
    const locks = (navigator as Navigator & { locks?: LockManagerLike }).locks;
    if (locks) {
      void locks.request(LOCK_NAME, { mode: "exclusive" }, async () => {
        if (disposed) return;
        setWriter(true);
        await new Promise<void>((resolve) => {
          releaseWebLock = resolve;
        });
        setWriter(false);
      }).catch(() => {
        if (!disposed) setWriter(false);
      });
      return () => {
        disposed = true;
        releaseWebLock?.();
      };
    }

    const owner = ownerRef.current;
    const updateLease = () => {
      try {
        const now = Date.now();
        const held = renewStorageLease(localStorage, FALLBACK_KEY, owner, now, LEASE_MILLISECONDS)
          || tryAcquireStorageLease(localStorage, FALLBACK_KEY, owner, now, LEASE_MILLISECONDS);
        if (!disposed) setWriter(held);
      } catch {
        if (!disposed) setWriter(false);
      }
    };
    updateLease();
    const interval = window.setInterval(updateLease, 2_000);
    return () => {
      disposed = true;
      window.clearInterval(interval);
      try {
        releaseStorageLease(localStorage, FALLBACK_KEY, owner);
      } catch {
        // A replaced or unavailable lease is left untouched.
      }
    };
  }, []);

  return writer;
}
