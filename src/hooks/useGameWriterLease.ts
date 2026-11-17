"use client";

import { useEffect, useRef, useState } from "react";

type LockManagerLike = {
  request<T>(name: string, options: { mode: "exclusive" }, callback: () => Promise<T>): Promise<T>;
};

const LOCK_NAME = "pomotm-game-data-writer";

export function useGameWriterLease(): boolean {
  const [writer, setWriter] = useState(false);
  const releaseRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    let disposed = false;
    const locks = (navigator as Navigator & { locks?: LockManagerLike }).locks;
    if (!locks) {
      queueMicrotask(() => {
        if (!disposed) setWriter(false);
      });
      return () => {
        disposed = true;
      };
    }
    void locks.request(LOCK_NAME, { mode: "exclusive" }, async () => {
      if (disposed) return;
      setWriter(true);
      await new Promise<void>((resolve) => {
        releaseRef.current = resolve;
      });
      releaseRef.current = null;
      if (!disposed) setWriter(false);
    }).catch(() => {
      if (!disposed) setWriter(false);
    });
    return () => {
      disposed = true;
      releaseRef.current?.();
      releaseRef.current = null;
    };
  }, []);

  return writer;
}
