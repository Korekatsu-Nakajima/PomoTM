"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useSelectedLayoutSegment } from "next/navigation";
import { onAuthStateChanged, type User } from "firebase/auth";
import { useStudyProgress } from "@/hooks/useStudyProgress";
import { auth } from "@/lib/firebase";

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
  const [authUser, setAuthUser] = useState<User | null>(() => verifiedUser(auth?.currentUser ?? null));
  const [authResolved, setAuthResolved] = useState(false);
  const studyProgress = useStudyProgress({ authUser, authResolved });

  useEffect(() => {
    if (!auth) {
      setAuthUser(null);
      setAuthResolved(true);
      return;
    }
    return onAuthStateChanged(auth, (user) => {
      setAuthUser(verifiedUser(user));
      setAuthResolved(true);
    });
  }, []);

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
    </StudyRuntimeContext.Provider>
  );
}

export function useStudyRuntime(): StudyRuntimeContextValue {
  const runtime = useContext(StudyRuntimeContext);
  if (!runtime) throw new Error("useStudyRuntime must be used within StudyRuntimeProvider");
  return runtime;
}
