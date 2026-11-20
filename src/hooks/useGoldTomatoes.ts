"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { User } from "firebase/auth";
import { ACCIDENTAL_POMO_PROGRESS_STORAGE_KEY, PROGRESS_STORAGE_KEY } from "@/constants/assets";
import { loadCurrentGoldenTomatoes } from "@/hooks/useGameStorage";

const ACCOUNT_OWNER_STORAGE_KEY = "pomotm:game-data-owner:v1";
const ACCOUNT_CACHE_STORAGE_PREFIX = "pomotm:game-data-cache:v1:";

type UseGoldTomatoesOptions = {
  authUser: User | null;
  authResolved: boolean;
};

export type GoldTomatoesState = {
  value: number | null;
  loading: boolean;
  error: boolean;
  retry: () => void;
};

export function useGoldTomatoes({ authUser, authResolved }: UseGoldTomatoesOptions): GoldTomatoesState {
  const [value, setValue] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retryVersion, setRetryVersion] = useState(0);
  const generationRef = useRef(0);
  const retry = useCallback(() => setRetryVersion((current) => current + 1), []);

  useEffect(() => {
    const refreshFromExistingStorage = (event: StorageEvent) => {
      if (event.key === PROGRESS_STORAGE_KEY
        || event.key === ACCIDENTAL_POMO_PROGRESS_STORAGE_KEY
        || event.key === ACCOUNT_OWNER_STORAGE_KEY
        || event.key?.startsWith(ACCOUNT_CACHE_STORAGE_PREFIX)) retry();
    };
    window.addEventListener("storage", refreshFromExistingStorage);
    window.addEventListener("focus", retry);
    return () => {
      window.removeEventListener("storage", refreshFromExistingStorage);
      window.removeEventListener("focus", retry);
    };
  }, [retry]);

  useEffect(() => {
    if (!authResolved) return;
    const generation = ++generationRef.current;
    const timeout = window.setTimeout(() => {
      if (generation !== generationRef.current) return;
      setLoading(true);
      setError(false);
    }, 0);

    void loadCurrentGoldenTomatoes(authUser)
      .then((nextValue) => {
        if (generation !== generationRef.current) return;
        setValue(nextValue);
        setLoading(false);
      })
      .catch(() => {
        if (generation !== generationRef.current) return;
        setValue(null);
        setError(true);
        setLoading(false);
      });

    return () => {
      window.clearTimeout(timeout);
      generationRef.current += 1;
    };
  }, [authResolved, authUser, retryVersion]);

  return { value, loading, error, retry };
}
