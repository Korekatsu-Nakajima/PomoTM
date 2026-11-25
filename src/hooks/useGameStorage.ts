"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import type { User } from "firebase/auth";
import { CONFIG, type TomatoCounts } from "@/lib/config";
import { useGameWriterLease } from "@/hooks/useGameWriterLease";
import {
  claimGuestGameData,
  fetchAccountGameData,
  GameDataApiError,
  gameDataSnapshotsEqual,
  inspectGameDataSnapshot,
  isGameDataSnapshot,
  isSafeGameDataSnapshot,
  saveAccountGameData,
  type AccountGameData,
  type GameDataSnapshot,
} from "@/lib/gameData";
import {
  onlyAltitudeChanged,
  replaceSnapshotAltitude,
  selectAltitudeRecoveryCandidate,
  type AltitudeRecoveryCandidate,
  type AltitudeRecoverySource,
} from "@/lib/gameDataRecovery";
import { preserveGuestGameData, readGameDataBackup, removeGameDataBackup } from "@/lib/gameDataBackup";
import {
  ACTIVE_GAME_SNAPSHOT_STORAGE_KEY,
  commitGameSnapshot,
  inspectCommittedGameSnapshot,
  readCommittedGameSnapshot,
  readCommittedGameSnapshotForOwner,
} from "@/lib/gameSnapshotStorage";
import { hashUserId } from "@/lib/ownerHash";
import { readFirstValidJson } from "@/lib/storageCompatibility";
import type { TimerControlState } from "@/lib/tabControlTransfer";
import type { ActiveBuffs, BuffRemaining, ItemCounts, SavedCameraState, UnlockedItems } from "@/types/game";
import {
  ACCIDENTAL_POMO_PROGRESS_STORAGE_KEY,
  BUFF_DURATION_SECONDS,
  INITIAL_BUFF_REMAINING,
  INITIAL_BUFFS,
  INITIAL_UNLOCKED_ITEMS,
  MAX_ALTITUDE_STORAGE_KEY,
  MAX_SAFE_SAVED_TOMATOES,
  MIN_DYNAMIC_CAMERA_SCALE,
  PROGRESS_STORAGE_KEY,
  SAVED_CAMERA_STORAGE_KEY,
  TOTAL_GOLD_TOMATOES_STORAGE_KEY,
  UNLOCKED_EVENTS_STORAGE_KEY,
  UNLOCKED_ITEMS_STORAGE_KEY,
} from "@/constants/assets";

const ACCOUNT_OWNER_STORAGE_KEY = "pomotm:game-data-owner:v1";
const ACCOUNT_CACHE_STORAGE_PREFIX = "pomotm:game-data-cache:v1:";
const ACCOUNT_SAVE_INTERVAL_MS = 30_000;
const GAME_STORAGE_KEYS = [
  CONFIG.storageKey,
  CONFIG.accidentalPomoStorageKey,
  PROGRESS_STORAGE_KEY,
  ACCIDENTAL_POMO_PROGRESS_STORAGE_KEY,
  UNLOCKED_ITEMS_STORAGE_KEY,
  MAX_ALTITUDE_STORAGE_KEY,
  TOTAL_GOLD_TOMATOES_STORAGE_KEY,
  UNLOCKED_EVENTS_STORAGE_KEY,
] as const;

type AccountCache = {
  version: 1;
  revision: number;
  dirty: boolean;
  data: GameDataSnapshot;
};

type AltitudeQuarantineRecord = {
  source: AltitudeRecoverySource;
  ownerHash: string | null;
  data: GameDataSnapshot;
  revision: number | null;
  committedGeneration: string | null;
  recoveryAltitude: number;
  candidateSource: AltitudeRecoverySource | null;
};

type StoredProgress = {
  goldenTomatoes?: unknown;
  activeBuffs?: Partial<Record<keyof ActiveBuffs, unknown>>;
  buffRemaining?: Partial<Record<keyof BuffRemaining, unknown>>;
  itemCounts?: Partial<Record<keyof ItemCounts, unknown>>;
  unlockedItems?: Partial<Record<keyof UnlockedItems, unknown>>;
};

type UseGameStorageOptions = {
  authUser: User | null;
  authResolved: boolean;
  counts: TomatoCounts;
  setCounts: Dispatch<SetStateAction<TomatoCounts>>;
  goldenTomatoes: number;
  setGoldenTomatoes: Dispatch<SetStateAction<number>>;
  activeBuffs: ActiveBuffs;
  setActiveBuffs: Dispatch<SetStateAction<ActiveBuffs>>;
  buffRemaining: BuffRemaining;
  setBuffRemaining: Dispatch<SetStateAction<BuffRemaining>>;
  itemCounts: ItemCounts;
  setItemCounts: Dispatch<SetStateAction<ItemCounts>>;
  unlockedItems: UnlockedItems;
  setUnlockedItems: Dispatch<SetStateAction<UnlockedItems>>;
  hydrated: boolean;
  setHydrated: Dispatch<SetStateAction<boolean>>;
  maxAltitude: number;
  setMaxAltitude: Dispatch<SetStateAction<number>>;
  totalGoldTomatoes: number;
  setTotalGoldTomatoes: Dispatch<SetStateAction<number>>;
  onOwnerSessionChange: () => void;
};

export type GameDataSyncState = {
  sessionGeneration: number;
  readyForGameMutations: boolean;
  conflict: boolean;
  conflictOpen: boolean;
  resolvingConflict: boolean;
  syncError: boolean;
  backupAvailable: boolean;
  altitudeRecovery: {
    exists: boolean;
    isOpen: boolean;
    busy: boolean;
    hasError: boolean;
    detectedAltitude: number | null;
    recoveryAltitude: number | null;
    candidateSource: AltitudeRecoverySource | null;
    canRecover: boolean;
  };
  controlTransfer: {
    writer: boolean;
    supported: boolean;
    status: "idle" | "requesting" | "preparing" | "acquiring";
    error: "busy" | "save-failed" | "timeout" | "unsafe-state" | null;
    incomingReady: boolean;
    receivedAvailable: boolean;
    request: () => void;
    clearError: () => void;
    rejectIncoming: () => void;
    completeIncoming: (timer: TimerControlState, boostModeEnabled: boolean) => Promise<boolean>;
    takeReceived: () => {
      timer: TimerControlState;
      boostModeEnabled: boolean;
    } | null;
  };
  closeConflict: () => void;
  reopenConflict: () => void;
  retrySync: () => void;
  useAccountData: () => Promise<void>;
  useDeviceData: () => Promise<void>;
  restoreGuestBackup: () => Promise<void>;
  discardGuestBackup: () => void;
  closeAltitudeRecovery: () => void;
  reopenAltitudeRecovery: () => void;
  recoverAltitude: () => Promise<void>;
};

const EMPTY_GAME_DATA: GameDataSnapshot = {
  version: 1,
  counts: { normal: 0, gold: 0 },
  goldenTomatoes: 0,
  activeBuffs: INITIAL_BUFFS,
  buffRemaining: INITIAL_BUFF_REMAINING,
  itemCounts: { doubleDrop: 0, balloonBoost: 0, goldBoost: 0 },
  unlockedItems: INITIAL_UNLOCKED_ITEMS,
  maxAltitude: 0,
  totalGoldTomatoes: 0,
};

export const saveLocalStorage = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    return;
  }
};

const readStoredItemCount = (value: unknown) => {
  const count = Number(value);
  return Number.isSafeInteger(count) && count >= 0 && count <= MAX_SAFE_SAVED_TOMATOES ? count : 0;
};

const normalizeStoredCounts = (saved: unknown): TomatoCounts | null => {
  if (typeof saved === "object" && saved !== null) {
    const value = saved as Partial<TomatoCounts>;
    const normal = Number(value.normal);
    const gold = Number(value.gold);
    const valid = Number.isSafeInteger(normal)
      && Number.isSafeInteger(gold)
      && normal >= 0
      && gold >= 0
      && normal + gold <= MAX_SAFE_SAVED_TOMATOES;
    if (valid) return { normal, gold };
  }
  return null;
};

const readStoredCounts = (): TomatoCounts => {
  return readFirstValidJson(localStorage, [CONFIG.storageKey, CONFIG.accidentalPomoStorageKey], normalizeStoredCounts)
    ?? { normal: 0, gold: 0 };
};

function normalizeStoredProgress(value: unknown): StoredProgress | null {
  return value && typeof value === "object" ? value as StoredProgress : null;
}

function readLegacyLocalGameData(): GameDataSnapshot {
  const counts = readStoredCounts();
  const progress = readFirstValidJson(
    localStorage,
    [PROGRESS_STORAGE_KEY, ACCIDENTAL_POMO_PROGRESS_STORAGE_KEY],
    normalizeStoredProgress,
  );

  const storedGoldenTomatoes = Number(progress?.goldenTomatoes);
  const goldenTomatoes = Number.isSafeInteger(storedGoldenTomatoes)
    && storedGoldenTomatoes >= 0
    && storedGoldenTomatoes <= MAX_SAFE_SAVED_TOMATOES
    ? storedGoldenTomatoes
    : 0;
  const doubleDropActive = Boolean(progress?.activeBuffs?.doubleDrop);
  const balloonBoostActive = Boolean(progress?.activeBuffs?.balloonBoost);
  const goldBoostActive = Boolean(progress?.activeBuffs?.goldBoost);
  const readRemaining = (active: boolean, value: unknown) => {
    if (!active) return 0;
    const remaining = Number(value);
    return Number.isSafeInteger(remaining) && remaining >= 0 && remaining <= BUFF_DURATION_SECONDS
      ? remaining
      : BUFF_DURATION_SECONDS;
  };
  const buffRemaining: BuffRemaining = {
    doubleDrop: readRemaining(doubleDropActive, progress?.buffRemaining?.doubleDrop),
    balloonBoost: readRemaining(balloonBoostActive, progress?.buffRemaining?.balloonBoost),
    goldBoost: readRemaining(goldBoostActive, progress?.buffRemaining?.goldBoost),
  };
  const activeBuffs: ActiveBuffs = {
    doubleDrop: doubleDropActive && buffRemaining.doubleDrop > 0,
    balloonBoost: balloonBoostActive && buffRemaining.balloonBoost > 0,
    goldBoost: goldBoostActive && buffRemaining.goldBoost > 0,
  };
  const itemCounts: ItemCounts = {
    doubleDrop: readStoredItemCount(progress?.itemCounts?.doubleDrop),
    balloonBoost: readStoredItemCount(progress?.itemCounts?.balloonBoost),
    goldBoost: readStoredItemCount(progress?.itemCounts?.goldBoost),
  };
  const unlockedItems: UnlockedItems = {
    ufo: progress?.unlockedItems?.ufo === true,
    bird: progress?.unlockedItems?.bird === true,
    balloon: progress?.unlockedItems?.balloon === true,
    octopus: progress?.unlockedItems?.octopus === true,
  };
  for (const key of [UNLOCKED_ITEMS_STORAGE_KEY, UNLOCKED_EVENTS_STORAGE_KEY]) {
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem(key) ?? "null");
      if (!parsed || typeof parsed !== "object") continue;
      const value = parsed as Partial<UnlockedItems>;
      unlockedItems.ufo ||= value.ufo === true;
      unlockedItems.bird ||= value.bird === true;
      unlockedItems.balloon ||= value.balloon === true;
      unlockedItems.octopus ||= value.octopus === true;
    } catch {
      continue;
    }
  }
  const storedMaxAltitude = Number(localStorage.getItem(MAX_ALTITUDE_STORAGE_KEY));
  const maxAltitude = Number.isFinite(storedMaxAltitude) && storedMaxAltitude >= 0 ? storedMaxAltitude : 0;
  const storedTotalGoldTomatoes = Number(localStorage.getItem(TOTAL_GOLD_TOMATOES_STORAGE_KEY));
  const totalGoldTomatoes = Number.isSafeInteger(storedTotalGoldTomatoes) && storedTotalGoldTomatoes >= 0
    ? storedTotalGoldTomatoes
    : 0;

  return {
    version: 1,
    counts,
    goldenTomatoes,
    activeBuffs,
    buffRemaining,
    itemCounts,
    unlockedItems,
    maxAltitude,
    totalGoldTomatoes,
  };
}

function hasMeaningfulGameData(data: GameDataSnapshot): boolean {
  return !gameDataSnapshotsEqual(data, EMPTY_GAME_DATA);
}

function writeLocalGameData(data: GameDataSnapshot, ownerHash: string | null): boolean {
  if (!isSafeGameDataSnapshot(data)) return false;
  try {
    commitGameSnapshot(localStorage, ownerHash, data, isSafeGameDataSnapshot);
  } catch {
    return false;
  }
  saveLocalStorage(CONFIG.storageKey, data.counts);
  saveLocalStorage(PROGRESS_STORAGE_KEY, {
    goldenTomatoes: data.goldenTomatoes,
    activeBuffs: data.activeBuffs,
    buffRemaining: data.buffRemaining,
    itemCounts: data.itemCounts,
    unlockedItems: data.unlockedItems,
  });
  saveLocalStorage(UNLOCKED_ITEMS_STORAGE_KEY, {
    ufo: data.unlockedItems.ufo,
    octopus: data.unlockedItems.octopus,
  });
  saveLocalStorage(MAX_ALTITUDE_STORAGE_KEY, data.maxAltitude);
  saveLocalStorage(TOTAL_GOLD_TOMATOES_STORAGE_KEY, data.totalGoldTomatoes);
  saveLocalStorage(UNLOCKED_EVENTS_STORAGE_KEY, data.unlockedItems);
  return true;
}

function clearActiveGameData() {
  try {
    commitGameSnapshot(localStorage, null, EMPTY_GAME_DATA, isSafeGameDataSnapshot);
  } catch {
    return;
  }
  for (const key of GAME_STORAGE_KEYS) {
    try {
      localStorage.removeItem(key);
    } catch {
      return;
    }
  }
  try {
    localStorage.removeItem(ACCOUNT_OWNER_STORAGE_KEY);
  } catch {
    return;
  }
}

function readOwnerHash(): string | null {
  try {
    const value = localStorage.getItem(ACCOUNT_OWNER_STORAGE_KEY);
    return value && /^[a-f0-9]{64}$/.test(value) ? value : null;
  } catch {
    return null;
  }
}

function writeOwnerHash(ownerHash: string) {
  try {
    localStorage.setItem(ACCOUNT_OWNER_STORAGE_KEY, ownerHash);
  } catch {
    return;
  }
}

function cacheKey(ownerHash: string) {
  return `${ACCOUNT_CACHE_STORAGE_PREFIX}${ownerHash}`;
}

function readAccountCache(ownerHash: string): AccountCache | null {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(cacheKey(ownerHash)) ?? "null");
    if (!parsed || typeof parsed !== "object") return null;
    const value = parsed as Partial<AccountCache>;
    if (value.version !== 1
      || !Number.isSafeInteger(value.revision)
      || Number(value.revision) < 1
      || typeof value.dirty !== "boolean"
      || !isGameDataSnapshot(value.data)) return null;
    return { version: 1, revision: Number(value.revision), dirty: value.dirty, data: value.data };
  } catch {
    return null;
  }
}

function writeAccountCache(ownerHash: string, data: GameDataSnapshot, revision: number, dirty: boolean) {
  saveLocalStorage(cacheKey(ownerHash), { version: 1, revision, dirty, data } satisfies AccountCache);
}

export async function loadCurrentGoldenTomatoes(authUser: User | null): Promise<number> {
  if (!authUser) {
    const committed = readCommittedGameSnapshot(localStorage, isGameDataSnapshot);
    if (committed) return readCommittedGameSnapshotForOwner(localStorage, null, isGameDataSnapshot)?.data.goldenTomatoes ?? 0;
    return readLegacyLocalGameData().goldenTomatoes;
  }

  const ownerHash = await hashUserId(authUser.uid);
  const cached = readAccountCache(ownerHash);
  if (cached?.dirty) return cached.data.goldenTomatoes;

  try {
    const accountData = await fetchAccountGameData(authUser);
    return accountData?.data.goldenTomatoes ?? cached?.data.goldenTomatoes ?? 0;
  } catch (error) {
    if (cached) return cached.data.goldenTomatoes;
    throw error;
  }
}

function normalizeSnapshot(
  counts: TomatoCounts,
  goldenTomatoes: number,
  activeBuffs: ActiveBuffs,
  buffRemaining: BuffRemaining,
  itemCounts: ItemCounts,
  unlockedItems: UnlockedItems,
  maxAltitude: number,
  totalGoldTomatoes: number,
): GameDataSnapshot {
  const normalizedRemaining: BuffRemaining = {
    doubleDrop: activeBuffs.doubleDrop ? buffRemaining.doubleDrop : 0,
    balloonBoost: activeBuffs.balloonBoost ? buffRemaining.balloonBoost : 0,
    goldBoost: activeBuffs.goldBoost ? buffRemaining.goldBoost : 0,
  };
  return {
    version: 1,
    counts,
    goldenTomatoes,
    activeBuffs: {
      doubleDrop: normalizedRemaining.doubleDrop > 0,
      balloonBoost: normalizedRemaining.balloonBoost > 0,
      goldBoost: normalizedRemaining.goldBoost > 0,
    },
    buffRemaining: normalizedRemaining,
    itemCounts,
    unlockedItems,
    maxAltitude,
    totalGoldTomatoes,
  };
}

function cloneSnapshot(data: GameDataSnapshot): GameDataSnapshot {
  return {
    version: data.version,
    counts: { ...data.counts },
    goldenTomatoes: data.goldenTomatoes,
    activeBuffs: { ...data.activeBuffs },
    buffRemaining: { ...data.buffRemaining },
    itemCounts: { ...data.itemCounts },
    unlockedItems: { ...data.unlockedItems },
    maxAltitude: data.maxAltitude,
    totalGoldTomatoes: data.totalGoldTomatoes,
  };
}

export const saveSavedCameraState = (savedCamera: SavedCameraState) => {
  try {
    localStorage.setItem(SAVED_CAMERA_STORAGE_KEY, JSON.stringify(savedCamera));
  } catch {
    return;
  }
};

export const loadSavedCameraState = (): SavedCameraState | null => {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(SAVED_CAMERA_STORAGE_KEY) ?? "null");
    if (!parsed || typeof parsed !== "object") return null;
    const value = parsed as Partial<SavedCameraState>;
    if (!Number.isFinite(value.scale) || !Number.isFinite(value.offsetY)) return null;
    return {
      scale: Math.min(1, Math.max(MIN_DYNAMIC_CAMERA_SCALE, Number(value.scale))),
      offsetY: Math.max(0, Number(value.offsetY)),
    };
  } catch {
    return null;
  }
};

export function useGameStorage({
  authUser,
  authResolved,
  counts,
  setCounts,
  goldenTomatoes,
  setGoldenTomatoes,
  activeBuffs,
  setActiveBuffs,
  buffRemaining,
  setBuffRemaining,
  itemCounts,
  setItemCounts,
  unlockedItems,
  setUnlockedItems,
  hydrated,
  setHydrated,
  maxAltitude,
  setMaxAltitude,
  totalGoldTomatoes,
  setTotalGoldTomatoes,
  onOwnerSessionChange,
}: UseGameStorageOptions): GameDataSyncState {
  const writerLease = useGameWriterLease();
  const writer = writerLease.writer;
  const [observedWriter, setObservedWriter] = useState(writer);
  const sessionIdentity = authUser?.uid ?? "guest";
  const [sessionGeneration, setSessionGeneration] = useState(0);
  const [readyIdentity, setReadyIdentity] = useState<string | null>(null);
  const [conflict, setConflict] = useState<AccountGameData | null>(null);
  const [conflictOpen, setConflictOpen] = useState(false);
  const [resolvingConflict, setResolvingConflict] = useState(false);
  const [syncError, setSyncError] = useState(false);
  const [backupAvailable, setBackupAvailable] = useState(false);
  const [altitudeQuarantine, setAltitudeQuarantineState] = useState<AltitudeQuarantineRecord | null>(null);
  const [altitudeRecoveryOpen, setAltitudeRecoveryOpen] = useState(false);
  const [altitudeRecoveryBusy, setAltitudeRecoveryBusy] = useState(false);
  const [altitudeRecoveryError, setAltitudeRecoveryError] = useState(false);
  const [snapshotBlocked, setSnapshotBlocked] = useState(false);
  const [retryNonce, setRetryNonce] = useState(0);
  const generationRef = useRef(0);
  const authUidRef = useRef<string | null>(authUser?.uid ?? null);
  const sessionIdentityRef = useRef<string | undefined>(undefined);
  const currentSnapshotRef = useRef<GameDataSnapshot>(EMPTY_GAME_DATA);
  const accountOwnedRef = useRef(false);
  const ownerHashRef = useRef<string | null>(null);
  const expectedActiveOwnerRef = useRef<string | null | undefined>(undefined);
  const revisionRef = useRef<number | null>(null);
  const lastSyncedRef = useRef<string | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savingOwnerRef = useRef<string | null>(null);
  const flushRef = useRef<() => Promise<boolean>>(async () => false);
  const altitudeQuarantineRef = useRef<AltitudeQuarantineRecord | null>(null);

  const setAltitudeQuarantine = useCallback((record: AltitudeQuarantineRecord | null) => {
    altitudeQuarantineRef.current = record;
    setAltitudeQuarantineState(record);
  }, []);

  useEffect(() => {
    authUidRef.current = authUser?.uid ?? null;
  }, [authUser]);

  useEffect(() => {
    queueMicrotask(() => setObservedWriter(writer));
  }, [writer]);

  const isOperationCurrent = useCallback((uid: string, generation: number) => (
    authUidRef.current === uid && generationRef.current === generation
  ), []);

  const applySnapshot = useCallback((data: GameDataSnapshot, persist = true) => {
    if (!isSafeGameDataSnapshot(data)) {
      throw new Error("Unsafe game snapshot cannot enter runtime state.");
    }
    currentSnapshotRef.current = data;
    setCounts(data.counts);
    setGoldenTomatoes(data.goldenTomatoes);
    setActiveBuffs(data.activeBuffs);
    setBuffRemaining(data.buffRemaining);
    setItemCounts(data.itemCounts);
    setUnlockedItems(data.unlockedItems);
    setMaxAltitude(data.maxAltitude);
    setTotalGoldTomatoes(data.totalGoldTomatoes);
    if (persist && !writeLocalGameData(data, ownerHashRef.current)) setSyncError(true);
  }, [setActiveBuffs, setBuffRemaining, setCounts, setGoldenTomatoes, setItemCounts, setMaxAltitude, setTotalGoldTomatoes, setUnlockedItems]);

  const quarantineSnapshot = useCallback((
    data: GameDataSnapshot,
    source: AltitudeRecoverySource,
    ownerHash: string | null,
    revision: number | null,
    committedGeneration: string | null,
    candidates: readonly AltitudeRecoveryCandidate[],
  ) => {
    const candidate = selectAltitudeRecoveryCandidate(candidates, ownerHash);
    const recoveryAltitude = candidate?.altitude ?? 0;
    const safeRuntimeCopy = replaceSnapshotAltitude(data, recoveryAltitude);
    ownerHashRef.current = ownerHash;
    revisionRef.current = revision;
    accountOwnedRef.current = false;
    applySnapshot(safeRuntimeCopy, false);
    setAltitudeQuarantine({
      source,
      ownerHash,
      data: cloneSnapshot(data),
      revision,
      committedGeneration,
      recoveryAltitude,
      candidateSource: candidate?.source ?? null,
    });
    setAltitudeRecoveryError(false);
    setAltitudeRecoveryOpen(true);
    setConflict(null);
    setConflictOpen(false);
    setSyncError(false);
    setHydrated(true);
    setReadyIdentity(sessionIdentity);
  }, [applySnapshot, sessionIdentity, setAltitudeQuarantine, setHydrated]);

  const establishOwnership = useCallback((ownerHash: string, accountData: AccountGameData) => {
    if (!isSafeGameDataSnapshot(accountData.data)) {
      throw new Error("Unsafe account game snapshot cannot be established.");
    }
    if (!writeLocalGameData(accountData.data, ownerHash)) {
      throw new Error("Account game snapshot could not be committed locally.");
    }
    ownerHashRef.current = ownerHash;
    expectedActiveOwnerRef.current = ownerHash;
    revisionRef.current = accountData.revision;
    accountOwnedRef.current = true;
    lastSyncedRef.current = JSON.stringify(accountData.data);
    writeOwnerHash(ownerHash);
    writeAccountCache(ownerHash, accountData.data, accountData.revision, false);
    applySnapshot(accountData.data, false);
    setConflict(null);
    setConflictOpen(false);
    setSyncError(false);
  }, [applySnapshot]);

  useEffect(() => {
    if (!authResolved) return;
    if (sessionIdentityRef.current !== sessionIdentity) {
      sessionIdentityRef.current = sessionIdentity;
      setSessionGeneration((current) => current + 1);
      setResolvingConflict(false);
      onOwnerSessionChange();
    }
    const generation = ++generationRef.current;
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    queueMicrotask(() => {
      if (generation !== generationRef.current) return;
      setHydrated(false);
      setReadyIdentity(null);
      setConflict(null);
      setConflictOpen(false);
      setSyncError(false);
      setBackupAvailable(false);
      setAltitudeQuarantine(null);
      setAltitudeRecoveryOpen(false);
      setAltitudeRecoveryBusy(false);
      setAltitudeRecoveryError(false);
      setSnapshotBlocked(false);
    });
    accountOwnedRef.current = false;
    ownerHashRef.current = null;
    expectedActiveOwnerRef.current = undefined;
    revisionRef.current = null;
    lastSyncedRef.current = null;

    const initialize = async () => {
      const committedInspection = inspectCommittedGameSnapshot(localStorage, isGameDataSnapshot);
      if (committedInspection.status === "invalid-envelope"
        || committedInspection.status === "invalid-data"
        || committedInspection.status === "unsupported-version") {
        applySnapshot(EMPTY_GAME_DATA, false);
        setSnapshotBlocked(true);
        setSyncError(true);
        setHydrated(true);
        setReadyIdentity(sessionIdentity);
        return;
      }
      const committed = committedInspection.status === "valid" ? committedInspection.snapshot : null;
      const storedOwnerHash = committed?.ownerHash ?? readOwnerHash();
      const legacyData = readLegacyLocalGameData();
      let localData = committed?.data ?? legacyData;
      let localDataExists = hasMeaningfulGameData(localData);

      const targetOwnerHash = authUser ? await hashUserId(authUser.uid) : null;
      if (generation !== generationRef.current) return;
      expectedActiveOwnerRef.current = targetOwnerHash;

      if (!writer) {
        const selected = storedOwnerHash === targetOwnerHash ? localData : EMPTY_GAME_DATA;
        if (inspectGameDataSnapshot(selected) === "altitude-anomaly") {
          quarantineSnapshot(
            selected,
            committed ? "canonical" : "legacy",
            targetOwnerHash,
            null,
            committed?.generation ?? null,
            [{ source: "legacy", ownerHash: targetOwnerHash, altitude: legacyData.maxAltitude, revision: null }],
          );
          return;
        }
        applySnapshot(selected, false);
        setHydrated(true);
        setReadyIdentity(sessionIdentity);
        return;
      }

      if (!authUser) {
        if (storedOwnerHash) {
          clearActiveGameData();
          localData = EMPTY_GAME_DATA;
        }
        if (generation !== generationRef.current) return;
        if (inspectGameDataSnapshot(localData) === "altitude-anomaly") {
          quarantineSnapshot(
            localData,
            committed ? "canonical" : "legacy",
            null,
            null,
            committed?.generation ?? null,
            [{ source: "legacy", ownerHash: null, altitude: legacyData.maxAltitude, revision: null }],
          );
          return;
        }
        applySnapshot(localData);
        setHydrated(true);
        setReadyIdentity(sessionIdentity);
        return;
      }

      const ownerHash = targetOwnerHash;
      if (!ownerHash) return;
      setBackupAvailable(Boolean(readGameDataBackup(localStorage, ownerHash, isGameDataSnapshot)));
      const targetCache = readAccountCache(ownerHash);
      const activeBelongsToTarget = storedOwnerHash === ownerHash;
      const activeBelongsToAnotherAccount = Boolean(storedOwnerHash && storedOwnerHash !== ownerHash);
      if (activeBelongsToAnotherAccount) {
        clearActiveGameData();
        localData = EMPTY_GAME_DATA;
        localDataExists = false;
      }

      try {
        const serverData = await fetchAccountGameData(authUser);
        if (generation !== generationRef.current) return;

        const accountCandidates: AltitudeRecoveryCandidate[] = [
          ...(serverData ? [{
            source: "server" as const,
            ownerHash,
            altitude: serverData.data.maxAltitude,
            revision: serverData.revision,
          }] : []),
          ...(targetCache ? [{
            source: "account-cache" as const,
            ownerHash,
            altitude: targetCache.data.maxAltitude,
            revision: targetCache.revision,
          }] : []),
          ...(activeBelongsToTarget ? [{
            source: (committed ? "canonical" : "legacy") as AltitudeRecoverySource,
            ownerHash,
            altitude: localData.maxAltitude,
            revision: targetCache?.revision ?? serverData?.revision ?? null,
          }] : []),
        ];
        const backup = readGameDataBackup(localStorage, ownerHash, isGameDataSnapshot);
        if (backup) accountCandidates.push({
          source: "backup",
          ownerHash,
          altitude: backup.data.maxAltitude,
          revision: null,
        });

        if ((activeBelongsToTarget || !storedOwnerHash)
          && inspectGameDataSnapshot(localData) === "altitude-anomaly") {
          quarantineSnapshot(
            localData,
            committed ? "canonical" : "legacy",
            storedOwnerHash,
            targetCache?.revision ?? null,
            committed?.generation ?? null,
            storedOwnerHash === ownerHash ? accountCandidates : [{
              source: "legacy",
              ownerHash: storedOwnerHash,
              altitude: legacyData.maxAltitude,
              revision: null,
            }],
          );
          return;
        }

        if (targetCache
          && (activeBelongsToTarget || !localDataExists)
          && inspectGameDataSnapshot(targetCache.data) === "altitude-anomaly") {
          quarantineSnapshot(
            targetCache.data,
            "account-cache",
            ownerHash,
            targetCache.revision,
            activeBelongsToTarget ? committed?.generation ?? null : null,
            accountCandidates,
          );
          return;
        }

        if (serverData && inspectGameDataSnapshot(serverData.data) === "altitude-anomaly") {
          quarantineSnapshot(
            serverData.data,
            "server",
            ownerHash,
            serverData.revision,
            activeBelongsToTarget ? committed?.generation ?? null : null,
            accountCandidates,
          );
          return;
        }

        if (!storedOwnerHash && localDataExists && serverData) {
          applySnapshot(localData);
          ownerHashRef.current = ownerHash;
          setConflict(serverData);
          setConflictOpen(true);
          setHydrated(true);
          setReadyIdentity(sessionIdentity);
          return;
        }

        if (activeBelongsToTarget || (!localDataExists && targetCache)) {
          const cached = targetCache ?? {
            version: 1 as const,
            revision: serverData?.revision ?? 1,
            dirty: false,
            data: localData,
          };
          if (!serverData) {
            const claimed = await claimGuestGameData(authUser, cached.data);
            if (generation !== generationRef.current) return;
            establishOwnership(ownerHash, claimed);
          } else if (cached.dirty && cached.revision !== serverData.revision) {
            ownerHashRef.current = ownerHash;
            revisionRef.current = cached.revision;
            applySnapshot(cached.data);
            setConflict(serverData);
            setConflictOpen(true);
          } else if (cached.dirty && !gameDataSnapshotsEqual(cached.data, serverData.data)) {
            const saved = await saveAccountGameData(authUser, cached.data, serverData.revision, "sync");
            if (generation !== generationRef.current) return;
            establishOwnership(ownerHash, saved);
          } else {
            establishOwnership(ownerHash, serverData);
          }
          setHydrated(true);
          setReadyIdentity(sessionIdentity);
          return;
        }

        if (serverData) {
          establishOwnership(ownerHash, serverData);
          setHydrated(true);
          setReadyIdentity(sessionIdentity);
          return;
        }
        const claimed = await claimGuestGameData(authUser, localData);
        if (generation !== generationRef.current) return;
        establishOwnership(ownerHash, claimed);
        setHydrated(true);
        setReadyIdentity(sessionIdentity);
      } catch (error) {
        if (generation !== generationRef.current) return;
        const fallbackIsGuest = localDataExists && !storedOwnerHash;
        const fallbackCache = fallbackIsGuest ? null : targetCache;
        const fallback = fallbackCache?.data ?? localData;
        if (fallbackCache) {
          ownerHashRef.current = ownerHash;
          revisionRef.current = fallbackCache.revision;
          writeOwnerHash(ownerHash);
        }
        if (error instanceof GameDataApiError && error.code === "game_data_conflict") {
          try {
            const latest = await fetchAccountGameData(authUser);
            if (generation !== generationRef.current) return;
            if (latest) {
              ownerHashRef.current = ownerHash;
              revisionRef.current = targetCache?.revision ?? null;
              applySnapshot(fallback);
              setConflict(latest);
              setConflictOpen(true);
              setHydrated(true);
              setReadyIdentity(sessionIdentity);
              return;
            }
          } catch {
            if (generation !== generationRef.current) return;
          }
        }
        if (activeBelongsToTarget && fallbackCache) {
          accountOwnedRef.current = true;
        }
        if (inspectGameDataSnapshot(fallback) === "altitude-anomaly") {
          quarantineSnapshot(
            fallback,
            fallbackCache ? "account-cache" : (committed ? "canonical" : "legacy"),
            fallbackCache ? ownerHash : storedOwnerHash,
            fallbackCache?.revision ?? null,
            committed?.generation ?? null,
            [{
              source: fallbackCache ? "account-cache" : (committed ? "canonical" : "legacy"),
              ownerHash: fallbackCache ? ownerHash : storedOwnerHash,
              altitude: fallback.maxAltitude,
              revision: fallbackCache?.revision ?? null,
            }],
          );
          setSyncError(true);
          return;
        }
        applySnapshot(fallback);
        setSyncError(true);
        setHydrated(true);
        setReadyIdentity(sessionIdentity);
      }
    };

    void Promise.resolve().then(initialize);
    return () => {
      generationRef.current += 1;
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
    };
  }, [applySnapshot, authResolved, authUser, establishOwnership, onOwnerSessionChange, quarantineSnapshot, retryNonce, sessionIdentity, setAltitudeQuarantine, setHydrated, writer]);

  useEffect(() => {
    if (writer) return;
    const mirrorLatest = (event: StorageEvent) => {
      if (event.storageArea !== localStorage || event.key !== ACTIVE_GAME_SNAPSHOT_STORAGE_KEY) return;
      const expectedOwner = expectedActiveOwnerRef.current;
      if (expectedOwner === undefined) return;
      const committed = readCommittedGameSnapshotForOwner(localStorage, expectedOwner, isGameDataSnapshot);
      if (!committed) return;
      if (inspectGameDataSnapshot(committed.data) === "altitude-anomaly") {
        quarantineSnapshot(
          committed.data,
          "canonical",
          expectedOwner,
          null,
          committed.generation,
          [],
        );
        return;
      }
      applySnapshot(committed.data, false);
      setHydrated(true);
    };
    window.addEventListener("storage", mirrorLatest);
    return () => window.removeEventListener("storage", mirrorLatest);
  }, [applySnapshot, quarantineSnapshot, setHydrated, writer]);

  const flushAccountData = useCallback(async (): Promise<boolean> => {
    const ownerHash = ownerHashRef.current;
    const revision = revisionRef.current;
    if (!writer || altitudeQuarantineRef.current || snapshotBlocked || !authUser || !accountOwnedRef.current || !ownerHash || !revision || conflict) return false;
    if (savingOwnerRef.current) {
      if (!saveTimerRef.current) {
        saveTimerRef.current = setTimeout(() => {
          saveTimerRef.current = null;
          void flushRef.current();
        }, 1_000);
      }
      return false;
    }
    const snapshot = currentSnapshotRef.current;
    if (JSON.stringify(snapshot) === lastSyncedRef.current) return true;
    savingOwnerRef.current = ownerHash;
    let shouldRetry = false;
    let succeeded = false;
    try {
      const saved = await saveAccountGameData(authUser, snapshot, revision, "sync");
      if (ownerHashRef.current !== ownerHash || !accountOwnedRef.current) return false;
      revisionRef.current = saved.revision;
      lastSyncedRef.current = JSON.stringify(saved.data);
      const latestSnapshot = currentSnapshotRef.current;
      if (gameDataSnapshotsEqual(latestSnapshot, snapshot)) {
        writeAccountCache(ownerHash, saved.data, saved.revision, false);
      } else {
        writeAccountCache(ownerHash, latestSnapshot, saved.revision, true);
        shouldRetry = true;
      }
      setSyncError(false);
      succeeded = true;
    } catch (error) {
      if (ownerHashRef.current !== ownerHash || !accountOwnedRef.current) return false;
      writeAccountCache(ownerHash, currentSnapshotRef.current, revision, true);
      setSyncError(true);
      if (error instanceof GameDataApiError && error.code === "game_data_conflict") {
        try {
          const latest = await fetchAccountGameData(authUser);
          if (latest && ownerHashRef.current === ownerHash && accountOwnedRef.current) {
            if (inspectGameDataSnapshot(latest.data) === "altitude-anomaly") {
              quarantineSnapshot(
                latest.data,
                "server",
                ownerHash,
                latest.revision,
                null,
                [{
                  source: "account-cache",
                  ownerHash,
                  altitude: currentSnapshotRef.current.maxAltitude,
                  revision,
                }],
              );
            } else {
              setConflict(latest);
              setConflictOpen(true);
            }
          }
        } catch {
          return false;
        }
      } else {
        shouldRetry = true;
      }
    } finally {
      if (savingOwnerRef.current === ownerHash) savingOwnerRef.current = null;
      if (shouldRetry && !saveTimerRef.current && ownerHashRef.current === ownerHash) {
        saveTimerRef.current = setTimeout(() => {
          saveTimerRef.current = null;
          void flushRef.current();
        }, ACCOUNT_SAVE_INTERVAL_MS);
      }
    }
    return succeeded;
  }, [authUser, conflict, quarantineSnapshot, snapshotBlocked, writer]);

  useEffect(() => {
    flushRef.current = flushAccountData;
  }, [flushAccountData]);

  const completeIncomingControlTransfer = useCallback(async (
    timer: TimerControlState,
    boostModeEnabled: boolean,
  ): Promise<boolean> => {
    const incoming = writerLease.incomingTransfer;
    if (!writer
      || !incoming?.targetReady
      || altitudeQuarantineRef.current
      || snapshotBlocked
      || conflict
      || resolvingConflict
      || altitudeRecoveryBusy) {
      writerLease.rejectIncomingTransfer("unsafe-state");
      return false;
    }

    const snapshot = normalizeSnapshot(
      counts,
      goldenTomatoes,
      activeBuffs,
      buffRemaining,
      itemCounts,
      unlockedItems,
      maxAltitude,
      totalGoldTomatoes,
    );
    currentSnapshotRef.current = snapshot;
    const ownerHash = expectedActiveOwnerRef.current;
    if (ownerHash === undefined
      || !writeLocalGameData(snapshot, ownerHash)) {
      writerLease.rejectIncomingTransfer("save-failed");
      return false;
    }
    const verified = readCommittedGameSnapshotForOwner(localStorage, ownerHash, isSafeGameDataSnapshot);
    if (!verified || !gameDataSnapshotsEqual(verified.data, snapshot)) {
      writerLease.rejectIncomingTransfer("save-failed");
      return false;
    }

    if (authUser && !await flushAccountData()) {
      writerLease.rejectIncomingTransfer("save-failed");
      return false;
    }

    return writerLease.releaseIncomingTransfer({
      version: 1,
      ownerHash,
      timer,
      boostModeEnabled,
    });
  }, [
    altitudeRecoveryBusy,
    activeBuffs,
    authUser,
    buffRemaining,
    conflict,
    counts,
    flushAccountData,
    goldenTomatoes,
    itemCounts,
    maxAltitude,
    resolvingConflict,
    snapshotBlocked,
    totalGoldTomatoes,
    unlockedItems,
    writer,
    writerLease,
  ]);

  useEffect(() => {
    if (!hydrated || !writer || writerLease.incomingTransfer || altitudeQuarantine || snapshotBlocked) return;
    const snapshot = normalizeSnapshot(
      counts,
      goldenTomatoes,
      activeBuffs,
      buffRemaining,
      itemCounts,
      unlockedItems,
      maxAltitude,
      totalGoldTomatoes,
    );
    currentSnapshotRef.current = snapshot;
    if (!writeLocalGameData(snapshot, ownerHashRef.current)) setSyncError(true);
    const ownerHash = ownerHashRef.current;
    const revision = revisionRef.current;
    if (!authUser || !ownerHash || !revision || conflict) return;
    if (JSON.stringify(snapshot) === lastSyncedRef.current) return;
    writeAccountCache(ownerHash, snapshot, revision, true);
    if (!accountOwnedRef.current) return;
    if (saveTimerRef.current) return;
    saveTimerRef.current = setTimeout(() => {
      saveTimerRef.current = null;
      void flushRef.current();
    }, ACCOUNT_SAVE_INTERVAL_MS);
  }, [activeBuffs, altitudeQuarantine, authUser, buffRemaining, conflict, counts, goldenTomatoes, hydrated, itemCounts, maxAltitude, snapshotBlocked, totalGoldTomatoes, unlockedItems, writer, writerLease.incomingTransfer]);

  const useAccountData = useCallback(async () => {
    if (!authUser || !conflict || altitudeQuarantineRef.current || resolvingConflict || !writer) return;
    const operationUser = authUser;
    const operationUid = operationUser.uid;
    const generation = generationRef.current;
    setResolvingConflict(true);
    setSyncError(false);
    try {
      const ownerHash = await hashUserId(operationUid);
      if (!isOperationCurrent(operationUid, generation)) return;
      preserveGuestGameData(localStorage, ownerHash, cloneSnapshot(currentSnapshotRef.current), isGameDataSnapshot);
      setBackupAvailable(true);
      const latest = await fetchAccountGameData(operationUser);
      if (!isOperationCurrent(operationUid, generation)) return;
      if (!latest) throw new GameDataApiError("game_data_missing", "Account game data no longer exists.");
      if (inspectGameDataSnapshot(latest.data) === "altitude-anomaly") {
        quarantineSnapshot(latest.data, "server", ownerHash, latest.revision, null, []);
        return;
      }
      establishOwnership(ownerHash, latest);
    } catch {
      if (isOperationCurrent(operationUid, generation)) setSyncError(true);
    } finally {
      if (isOperationCurrent(operationUid, generation)) setResolvingConflict(false);
    }
  }, [authUser, conflict, establishOwnership, isOperationCurrent, quarantineSnapshot, resolvingConflict, writer]);

  const useDeviceData = useCallback(async () => {
    if (!authUser || !conflict || altitudeQuarantineRef.current || resolvingConflict || !writer) return;
    const operationUser = authUser;
    const operationUid = operationUser.uid;
    const generation = generationRef.current;
    const operationSnapshot = cloneSnapshot(currentSnapshotRef.current);
    setResolvingConflict(true);
    setSyncError(false);
    try {
      const ownerHash = await hashUserId(operationUid);
      if (!isOperationCurrent(operationUid, generation)) return;
      preserveGuestGameData(localStorage, ownerHash, cloneSnapshot(currentSnapshotRef.current), isGameDataSnapshot);
      setBackupAvailable(true);
      const latest = await fetchAccountGameData(operationUser);
      if (!isOperationCurrent(operationUid, generation)) return;
      if (latest && inspectGameDataSnapshot(latest.data) === "altitude-anomaly") {
        quarantineSnapshot(latest.data, "server", ownerHash, latest.revision, null, []);
        return;
      }
      const saved = latest
        ? await saveAccountGameData(operationUser, operationSnapshot, latest.revision, "user_confirmed_replace")
        : await claimGuestGameData(operationUser, operationSnapshot);
      if (!isOperationCurrent(operationUid, generation)) return;
      establishOwnership(ownerHash, saved);
      removeGameDataBackup(localStorage, ownerHash);
      setBackupAvailable(false);
    } catch (error) {
      if (!isOperationCurrent(operationUid, generation)) return;
      setSyncError(true);
      if (error instanceof GameDataApiError && error.code === "game_data_conflict") {
        try {
          const latest = await fetchAccountGameData(operationUser);
          if (isOperationCurrent(operationUid, generation) && latest) setConflict(latest);
        } catch {
          return;
        }
      }
    } finally {
      if (isOperationCurrent(operationUid, generation)) setResolvingConflict(false);
    }
  }, [authUser, conflict, establishOwnership, isOperationCurrent, quarantineSnapshot, resolvingConflict, writer]);

  const restoreGuestBackup = useCallback(async () => {
    if (!authUser || resolvingConflict || !writer) return;
    const operationUser = authUser;
    const operationUid = operationUser.uid;
    const generation = generationRef.current;
    setResolvingConflict(true);
    setSyncError(false);
    try {
      const ownerHash = await hashUserId(operationUid);
      if (!isOperationCurrent(operationUid, generation)) return;
      const backup = readGameDataBackup(localStorage, ownerHash, isGameDataSnapshot);
      if (!backup) {
        setBackupAvailable(false);
        return;
      }
      const latest = await fetchAccountGameData(operationUser);
      if (!isOperationCurrent(operationUid, generation)) return;
      if (!latest) throw new GameDataApiError("game_data_missing", "Account game data no longer exists.");
      if (inspectGameDataSnapshot(latest.data) === "altitude-anomaly") {
        quarantineSnapshot(
          latest.data,
          "server",
          ownerHash,
          latest.revision,
          null,
          [{
            source: "backup",
            ownerHash,
            altitude: backup.data.maxAltitude,
            revision: null,
          }],
        );
        return;
      }
      if (inspectGameDataSnapshot(backup.data) === "altitude-anomaly") {
        quarantineSnapshot(
          backup.data,
          "backup",
          ownerHash,
          latest.revision,
          null,
          [{
            source: "server",
            ownerHash,
            altitude: latest.data.maxAltitude,
            revision: latest.revision,
          }],
        );
        return;
      }
      ownerHashRef.current = ownerHash;
      revisionRef.current = latest.revision;
      accountOwnedRef.current = false;
      applySnapshot(cloneSnapshot(backup.data));
      setConflict(latest);
      setConflictOpen(true);
    } catch {
      if (isOperationCurrent(operationUid, generation)) setSyncError(true);
    } finally {
      if (isOperationCurrent(operationUid, generation)) setResolvingConflict(false);
    }
  }, [applySnapshot, authUser, isOperationCurrent, quarantineSnapshot, resolvingConflict, writer]);

  const discardGuestBackup = useCallback(() => {
    const operationUser = authUidRef.current;
    if (!operationUser) return;
    void hashUserId(operationUser).then((ownerHash) => {
      if (authUidRef.current !== operationUser) return;
      removeGameDataBackup(localStorage, ownerHash);
      setBackupAvailable(false);
    }).catch(() => setSyncError(true));
  }, []);

  const recoverAltitude = useCallback(async () => {
    const quarantined = altitudeQuarantineRef.current;
    if (!quarantined || altitudeRecoveryBusy || !writer) return;
    const generation = generationRef.current;
    setAltitudeRecoveryBusy(true);
    setAltitudeRecoveryError(false);
    try {
      let latestBase = quarantined.data;
      if (quarantined.ownerHash === null) {
        if (quarantined.source === "canonical") {
          const current = readCommittedGameSnapshotForOwner(localStorage, null, isGameDataSnapshot);
          if (!current
            || current.generation !== quarantined.committedGeneration
            || !gameDataSnapshotsEqual(current.data, quarantined.data)) {
            throw new Error("Device game data changed before recovery.");
          }
          latestBase = current.data;
        } else {
          const current = readLegacyLocalGameData();
          if (!gameDataSnapshotsEqual(current, quarantined.data)) {
            throw new Error("Legacy game data changed before recovery.");
          }
          latestBase = current;
        }

        const repaired = replaceSnapshotAltitude(latestBase, quarantined.recoveryAltitude);
        if (!onlyAltitudeChanged(latestBase, repaired) || !writeLocalGameData(repaired, null)) {
          throw new Error("Recovered device game data could not be committed.");
        }
        const verified = readCommittedGameSnapshotForOwner(localStorage, null, isSafeGameDataSnapshot);
        if (!verified || !gameDataSnapshotsEqual(verified.data, repaired)) {
          throw new Error("Recovered device game data could not be verified.");
        }
        if (generation !== generationRef.current) return;
        applySnapshot(repaired, false);
        setAltitudeQuarantine(null);
        setAltitudeRecoveryOpen(false);
        setSyncError(false);
        setRetryNonce((current) => current + 1);
        return;
      }

      if (!authUser) throw new Error("The account session ended before recovery.");
      const operationUser = authUser;
      const operationUid = operationUser.uid;
      const ownerHash = await hashUserId(operationUid);
      if (!isOperationCurrent(operationUid, generation) || ownerHash !== quarantined.ownerHash) {
        throw new Error("The account owner changed before recovery.");
      }
      if (quarantined.source === "canonical") {
        const current = readCommittedGameSnapshotForOwner(localStorage, ownerHash, isGameDataSnapshot);
        if (!current
          || current.generation !== quarantined.committedGeneration
          || !gameDataSnapshotsEqual(current.data, quarantined.data)) {
          throw new Error("Account device data changed before recovery.");
        }
      } else if (quarantined.source === "account-cache") {
        const current = readAccountCache(ownerHash);
        if (!current
          || current.revision !== quarantined.revision
          || !gameDataSnapshotsEqual(current.data, quarantined.data)) {
          throw new Error("Account cache changed before recovery.");
        }
      } else if (quarantined.source === "backup") {
        const current = readGameDataBackup(localStorage, ownerHash, isGameDataSnapshot);
        if (!current || !gameDataSnapshotsEqual(current.data, quarantined.data)) {
          throw new Error("Game data backup changed before recovery.");
        }
      } else if (quarantined.source === "legacy") {
        const current = readLegacyLocalGameData();
        if (!gameDataSnapshotsEqual(current, quarantined.data)) {
          throw new Error("Legacy game data changed before recovery.");
        }
      }
      const latest = await fetchAccountGameData(operationUser);
      if (!isOperationCurrent(operationUid, generation)) return;
      if (quarantined.source === "server") {
        if (!latest
          || latest.revision !== quarantined.revision
          || !gameDataSnapshotsEqual(latest.data, quarantined.data)) {
          throw new Error("Account game data changed before recovery.");
        }
        latestBase = latest.data;
      } else if (quarantined.revision !== null
        && latest
        && latest.revision !== quarantined.revision) {
        throw new Error("Account game data changed before recovery.");
      } else if (latest && quarantined.revision === null) {
        throw new Error("Account revision could not be verified for recovery.");
      }

      const repaired = replaceSnapshotAltitude(latestBase, quarantined.recoveryAltitude);
      if (!onlyAltitudeChanged(latestBase, repaired)) {
        throw new Error("Recovery attempted to modify non-altitude game data.");
      }
      if (quarantined.source === "backup" && latest) {
        if (!writeLocalGameData(repaired, ownerHash)) {
          throw new Error("Recovered backup could not be committed locally.");
        }
        const verified = readCommittedGameSnapshotForOwner(localStorage, ownerHash, isSafeGameDataSnapshot);
        if (!verified || !gameDataSnapshotsEqual(verified.data, repaired)) {
          throw new Error("Recovered backup could not be verified locally.");
        }
        ownerHashRef.current = ownerHash;
        revisionRef.current = latest.revision;
        accountOwnedRef.current = false;
        writeOwnerHash(ownerHash);
        applySnapshot(repaired, false);
        setConflict(latest);
        setConflictOpen(true);
        setAltitudeQuarantine(null);
        setAltitudeRecoveryOpen(false);
        setSyncError(false);
        return;
      }
      const saved = latest
        ? await saveAccountGameData(operationUser, repaired, latest.revision, "user_confirmed_replace")
        : await claimGuestGameData(operationUser, repaired);
      if (!isOperationCurrent(operationUid, generation)) return;
      if (!isSafeGameDataSnapshot(saved.data) || !onlyAltitudeChanged(latestBase, saved.data)) {
        throw new Error("Recovered account game data could not be verified.");
      }
      establishOwnership(ownerHash, saved);
      setAltitudeQuarantine(null);
      setAltitudeRecoveryOpen(false);
      setSyncError(false);
    } catch {
      if (generation === generationRef.current) setAltitudeRecoveryError(true);
    } finally {
      if (generation === generationRef.current) setAltitudeRecoveryBusy(false);
    }
  }, [altitudeRecoveryBusy, applySnapshot, authUser, establishOwnership, isOperationCurrent, setAltitudeQuarantine, writer]);

  const readyForGameMutations = authResolved
    && hydrated
    && writer
    && observedWriter === writer
    && writerLease.incomingTransfer === null
    && altitudeQuarantine === null
    && !snapshotBlocked
    && readyIdentity === sessionIdentity;
  const takeReceivedTransfer = () => {
    const payload = writerLease.receivedPayload;
    if (!readyForGameMutations || !payload) return null;
    writerLease.consumeReceivedPayload();
    if (payload.ownerHash !== expectedActiveOwnerRef.current) {
      setSyncError(true);
      return null;
    }
    return {
      timer: payload.timer,
      boostModeEnabled: payload.boostModeEnabled,
    };
  };

  return {
    sessionGeneration,
    readyForGameMutations,
    conflict: conflict !== null,
    conflictOpen,
    resolvingConflict,
    syncError,
    backupAvailable,
    altitudeRecovery: {
      exists: altitudeQuarantine !== null,
      isOpen: altitudeRecoveryOpen,
      busy: altitudeRecoveryBusy,
      hasError: altitudeRecoveryError,
      detectedAltitude: altitudeQuarantine?.data.maxAltitude ?? null,
      recoveryAltitude: altitudeQuarantine?.recoveryAltitude ?? null,
      candidateSource: altitudeQuarantine?.candidateSource ?? null,
      canRecover: writer && writerLease.incomingTransfer === null,
    },
    controlTransfer: {
      writer,
      supported: writerLease.transferSupported,
      status: writerLease.transferStatus,
      error: writerLease.transferError,
      incomingReady: writerLease.incomingTransfer?.targetReady ?? false,
      receivedAvailable: readyForGameMutations && writerLease.receivedPayload !== null,
      request: writerLease.requestTransfer,
      clearError: writerLease.clearTransferError,
      rejectIncoming: () => writerLease.rejectIncomingTransfer("unsafe-state"),
      completeIncoming: completeIncomingControlTransfer,
      takeReceived: takeReceivedTransfer,
    },
    closeConflict: () => setConflictOpen(false),
    reopenConflict: () => setConflictOpen(true),
    retrySync: () => setRetryNonce((current) => current + 1),
    useAccountData,
    useDeviceData,
    restoreGuestBackup,
    discardGuestBackup,
    closeAltitudeRecovery: () => {
      if (!altitudeRecoveryBusy) setAltitudeRecoveryOpen(false);
    },
    reopenAltitudeRecovery: () => setAltitudeRecoveryOpen(true),
    recoverAltitude,
  };
}
