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
  isGameDataSnapshot,
  saveAccountGameData,
  type AccountGameData,
  type GameDataSnapshot,
} from "@/lib/gameData";
import { preserveGuestGameData, readGameDataBackup, removeGameDataBackup } from "@/lib/gameDataBackup";
import {
  ACTIVE_GAME_SNAPSHOT_STORAGE_KEY,
  commitGameSnapshot,
  readCommittedGameSnapshot,
  readCommittedGameSnapshotForOwner,
} from "@/lib/gameSnapshotStorage";
import { hashUserId } from "@/lib/ownerHash";
import { readFirstValidJson } from "@/lib/storageCompatibility";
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
  closeConflict: () => void;
  reopenConflict: () => void;
  retrySync: () => void;
  useAccountData: () => Promise<void>;
  useDeviceData: () => Promise<void>;
  restoreGuestBackup: () => Promise<void>;
  discardGuestBackup: () => void;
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
  try {
    commitGameSnapshot(localStorage, ownerHash, data, isGameDataSnapshot);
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
    commitGameSnapshot(localStorage, null, EMPTY_GAME_DATA, isGameDataSnapshot);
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
  const writer = useGameWriterLease();
  const sessionIdentity = authUser?.uid ?? "guest";
  const [sessionGeneration, setSessionGeneration] = useState(0);
  const [readyIdentity, setReadyIdentity] = useState<string | null>(null);
  const [conflict, setConflict] = useState<AccountGameData | null>(null);
  const [conflictOpen, setConflictOpen] = useState(false);
  const [resolvingConflict, setResolvingConflict] = useState(false);
  const [syncError, setSyncError] = useState(false);
  const [backupAvailable, setBackupAvailable] = useState(false);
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
  const flushRef = useRef<() => Promise<void>>(async () => undefined);

  useEffect(() => {
    authUidRef.current = authUser?.uid ?? null;
  }, [authUser]);

  const isOperationCurrent = useCallback((uid: string, generation: number) => (
    authUidRef.current === uid && generationRef.current === generation
  ), []);

  const applySnapshot = useCallback((data: GameDataSnapshot, persist = true) => {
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

  const establishOwnership = useCallback((ownerHash: string, accountData: AccountGameData) => {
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
    });
    accountOwnedRef.current = false;
    ownerHashRef.current = null;
    expectedActiveOwnerRef.current = undefined;
    revisionRef.current = null;
    lastSyncedRef.current = null;

    const initialize = async () => {
      const committed = readCommittedGameSnapshot(localStorage, isGameDataSnapshot);
      const storedOwnerHash = committed?.ownerHash ?? readOwnerHash();
      let localData = committed?.data ?? readLegacyLocalGameData();
      let localDataExists = hasMeaningfulGameData(localData);

      const targetOwnerHash = authUser ? await hashUserId(authUser.uid) : null;
      if (generation !== generationRef.current) return;
      expectedActiveOwnerRef.current = targetOwnerHash;

      if (!writer) {
        applySnapshot(storedOwnerHash === targetOwnerHash ? localData : EMPTY_GAME_DATA, false);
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
  }, [applySnapshot, authResolved, authUser, establishOwnership, onOwnerSessionChange, retryNonce, sessionIdentity, setHydrated, writer]);

  useEffect(() => {
    if (writer) return;
    const mirrorLatest = (event: StorageEvent) => {
      if (event.storageArea !== localStorage || event.key !== ACTIVE_GAME_SNAPSHOT_STORAGE_KEY) return;
      const expectedOwner = expectedActiveOwnerRef.current;
      if (expectedOwner === undefined) return;
      const committed = readCommittedGameSnapshotForOwner(localStorage, expectedOwner, isGameDataSnapshot);
      if (!committed) return;
      applySnapshot(committed.data, false);
      setHydrated(true);
    };
    window.addEventListener("storage", mirrorLatest);
    return () => window.removeEventListener("storage", mirrorLatest);
  }, [applySnapshot, setHydrated, writer]);

  const flushAccountData = useCallback(async () => {
    const ownerHash = ownerHashRef.current;
    const revision = revisionRef.current;
    if (!writer || !authUser || !accountOwnedRef.current || !ownerHash || !revision || conflict) return;
    if (savingOwnerRef.current) {
      if (!saveTimerRef.current) {
        saveTimerRef.current = setTimeout(() => {
          saveTimerRef.current = null;
          void flushRef.current();
        }, 1_000);
      }
      return;
    }
    const snapshot = currentSnapshotRef.current;
    if (JSON.stringify(snapshot) === lastSyncedRef.current) return;
    savingOwnerRef.current = ownerHash;
    let shouldRetry = false;
    try {
      const saved = await saveAccountGameData(authUser, snapshot, revision, "sync");
      if (ownerHashRef.current !== ownerHash || !accountOwnedRef.current) return;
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
    } catch (error) {
      if (ownerHashRef.current !== ownerHash || !accountOwnedRef.current) return;
      writeAccountCache(ownerHash, currentSnapshotRef.current, revision, true);
      setSyncError(true);
      if (error instanceof GameDataApiError && error.code === "game_data_conflict") {
        try {
          const latest = await fetchAccountGameData(authUser);
          if (latest && ownerHashRef.current === ownerHash && accountOwnedRef.current) {
            setConflict(latest);
            setConflictOpen(true);
          }
        } catch {
          return;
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
  }, [authUser, conflict, writer]);

  useEffect(() => {
    flushRef.current = flushAccountData;
  }, [flushAccountData]);

  useEffect(() => {
    if (!hydrated || !writer) return;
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
  }, [activeBuffs, authUser, buffRemaining, conflict, counts, goldenTomatoes, hydrated, itemCounts, maxAltitude, totalGoldTomatoes, unlockedItems, writer]);

  const useAccountData = useCallback(async () => {
    if (!authUser || !conflict || resolvingConflict || !writer) return;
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
      establishOwnership(ownerHash, latest);
    } catch {
      if (isOperationCurrent(operationUid, generation)) setSyncError(true);
    } finally {
      if (isOperationCurrent(operationUid, generation)) setResolvingConflict(false);
    }
  }, [authUser, conflict, establishOwnership, isOperationCurrent, resolvingConflict, writer]);

  const useDeviceData = useCallback(async () => {
    if (!authUser || !conflict || resolvingConflict || !writer) return;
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
  }, [authUser, conflict, establishOwnership, isOperationCurrent, resolvingConflict, writer]);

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
  }, [applySnapshot, authUser, isOperationCurrent, resolvingConflict, writer]);

  const discardGuestBackup = useCallback(() => {
    const operationUser = authUidRef.current;
    if (!operationUser) return;
    void hashUserId(operationUser).then((ownerHash) => {
      if (authUidRef.current !== operationUser) return;
      removeGameDataBackup(localStorage, ownerHash);
      setBackupAvailable(false);
    }).catch(() => setSyncError(true));
  }, []);

  return {
    sessionGeneration,
    readyForGameMutations: authResolved
      && hydrated
      && writer
      && readyIdentity === sessionIdentity,
    conflict: conflict !== null,
    conflictOpen,
    resolvingConflict,
    syncError,
    backupAvailable,
    closeConflict: () => setConflictOpen(false),
    reopenConflict: () => setConflictOpen(true),
    retrySync: () => setRetryNonce((current) => current + 1),
    useAccountData,
    useDeviceData,
    restoreGuestBackup,
    discardGuestBackup,
  };
}
