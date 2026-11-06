"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { User } from "firebase/auth";
import { fetchPremiumStatus } from "@/lib/premium";

export type PremiumEntitlementState = "loading" | "standard" | "premium" | "error";

export function usePremiumEntitlement(authUser: User | null, authResolved: boolean) {
  const [state, setState] = useState<PremiumEntitlementState>("loading");
  const [retryVersion, setRetryVersion] = useState(0);
  const generationRef = useRef(0);
  const retry = useCallback(() => setRetryVersion((current) => current + 1), []);

  useEffect(() => {
    if (!authResolved) return;
    const generation = ++generationRef.current;
    if (!authUser) {
      setState("standard");
      return;
    }

    const currentUser = authUser;
    setState("loading");
    void fetchPremiumStatus(currentUser)
      .then((status) => {
        if (generation !== generationRef.current) return;
        setState(status.isPremium ? "premium" : "standard");
      })
      .catch(() => {
        if (generation !== generationRef.current) return;
        setState("error");
      });

    return () => {
      generationRef.current += 1;
    };
  }, [authResolved, authUser, retryVersion]);

  return { state, retry };
}
