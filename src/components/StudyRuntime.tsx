"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useSelectedLayoutSegment } from "next/navigation";
import { onAuthStateChanged, type User } from "firebase/auth";
import { useStudyProgress } from "@/hooks/useStudyProgress";
import { finishAccountLinkingAfterSignOut, isAccountLinkingActive, useAccountLinkingActive } from "@/lib/authLifecycle";
import { auth } from "@/lib/firebase";
import { GuestStudyImportModal } from "@/components/GuestStudyImportModal";

type StudyRuntimeContextValue = {
  authResolved: boolean;
  authUser: User | null;
  studyActive: boolean;
  studyProgress: ReturnType<typeof useStudyProgress>;
};

const StudyRuntimeContext = createContext<StudyRuntimeContextValue | null>(null);

function verifiedUser(user: User | null): User | null {
  if (!user) return null;
  const usesPasswordProvider = user.providerData.some(
    (provider) => provider.providerId === "password",
  );
  return usesPasswordProvider && !user.emailVerified ? null : user;
}

export function StudyRuntimeProvider({
  children,
  study,
}: {
  children: ReactNode;
  study: ReactNode;
}) {
  const studySegment = useSelectedLayoutSegment("study");
  const studyActive = studySegment === "study";
  const accountLinking = useAccountLinkingActive();
  const [authUser, setAuthUser] = useState<User | null>(() => verifiedUser(auth?.currentUser ?? null));
  const [authResolved, setAuthResolved] = useState(false);
  const studyProgress = useStudyProgress({ authUser, authResolved });

  useEffect(() => {
    if (accountLinking) {
      queueMicrotask(() => setAuthResolved(false));
      return;
    }
    if (!auth) {
      const timeout = window.setTimeout(() => {
        setAuthUser(null);
        setAuthResolved(true);
      }, 0);
      return () => window.clearTimeout(timeout);
    }
    return onAuthStateChanged(auth, (user) => {
      if (isAccountLinkingActive()) {
        if (user) return;
        finishAccountLinkingAfterSignOut();
      }
      setAuthUser(verifiedUser(user));
      setAuthResolved(true);
    });
  }, [accountLinking]);

  const value = useMemo<StudyRuntimeContextValue>(() => ({
    authResolved,
    authUser,
    studyActive,
    studyProgress,
  }), [authResolved, authUser, studyActive, studyProgress]);

  return (
    <StudyRuntimeContext.Provider value={value}>
      <div
        aria-hidden={studyActive || undefined}
        className={studyActive ? "invisible pointer-events-none" : undefined}
        inert={studyActive || undefined}
      >
        {children}
      </div>
      <div className={studyActive ? "fixed inset-0 z-[70]" : undefined}>
        {study}
      </div>
      <GuestStudyImportModal progress={studyProgress} />
    </StudyRuntimeContext.Provider>
  );
}

export function useStudyRuntime(): StudyRuntimeContextValue {
  const runtime = useContext(StudyRuntimeContext);
  if (!runtime) throw new Error("useStudyRuntime must be used within StudyRuntimeProvider");
  return runtime;
}
