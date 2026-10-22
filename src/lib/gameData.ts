"use client";

import { getToken as getAppCheckToken } from "firebase/app-check";
import type { User } from "firebase/auth";
import { appCheck } from "@/lib/firebase";
import type { ActiveBuffs, BuffRemaining, ItemCounts, UnlockedItems } from "@/types/game";
import type { TomatoCounts } from "@/lib/config";

export type GameDataSnapshot = {
  version: 1;
  counts: TomatoCounts;
  goldenTomatoes: number;
  activeBuffs: ActiveBuffs;
  buffRemaining: BuffRemaining;
  itemCounts: ItemCounts;
  unlockedItems: UnlockedItems;
  maxAltitude: number;
  totalGoldTomatoes: number;
};

export type AccountGameData = {
  data: GameDataSnapshot;
  revision: number;
};

type GameDataResponse = {
  data: GameDataSnapshot | null;
  revision: number | null;
};

type ApiErrorResponse = {
  error?: string;
  code?: string;
};

export class GameDataApiError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "GameDataApiError";
    this.code = code;
  }
}

const gameDataApiBaseUrl = process.env.NEXT_PUBLIC_PREMIUM_API_BASE_URL?.replace(/\/+$/, "") ?? "";
const BUFF_KEYS = ["doubleDrop", "balloonBoost", "goldBoost"] as const;
const UNLOCK_KEYS = ["ufo", "bird", "balloon", "octopus"] as const;
const MAX_SAVED_COUNT = Number.MAX_SAFE_INTEGER;
const MAX_BUFF_SECONDS = 30 * 60;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function hasExactKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
  return Object.keys(value).length === keys.length && keys.every((key) => key in value);
}

function isStoredCount(value: unknown): value is number {
  return Number.isSafeInteger(value) && Number(value) >= 0 && Number(value) <= MAX_SAVED_COUNT;
}

function isNonNegativeSafeInteger(value: unknown): value is number {
  return Number.isSafeInteger(value) && Number(value) >= 0;
}

function isBuffMap(value: unknown): value is ActiveBuffs {
  return isRecord(value) && BUFF_KEYS.every((key) => typeof value[key] === "boolean");
}

function isBuffRemaining(value: unknown): value is BuffRemaining {
  return isRecord(value) && BUFF_KEYS.every((key) => (
    Number.isSafeInteger(value[key]) && Number(value[key]) >= 0 && Number(value[key]) <= MAX_BUFF_SECONDS
  ));
}

function isItemCounts(value: unknown): value is ItemCounts {
  return isRecord(value) && BUFF_KEYS.every((key) => isStoredCount(value[key]));
}

function isUnlockedItems(value: unknown): value is UnlockedItems {
  return isRecord(value) && UNLOCK_KEYS.every((key) => typeof value[key] === "boolean");
}

export function isGameDataSnapshot(value: unknown): value is GameDataSnapshot {
  if (!isRecord(value)) return false;
  const counts = value.counts;
  const activeBuffs = value.activeBuffs;
  const buffRemaining = value.buffRemaining;
  if (!hasExactKeys(value, ["version", "counts", "goldenTomatoes", "activeBuffs", "buffRemaining", "itemCounts", "unlockedItems", "maxAltitude", "totalGoldTomatoes"])
    || value.version !== 1
    || !isRecord(counts)
    || !hasExactKeys(counts, ["normal", "gold"])
    || !isStoredCount(counts.normal)
    || !isStoredCount(counts.gold)
    || Number(counts.normal) + Number(counts.gold) > MAX_SAVED_COUNT
    || !isStoredCount(value.goldenTomatoes)
    || !isBuffMap(activeBuffs)
    || !hasExactKeys(activeBuffs, BUFF_KEYS)
    || !isBuffRemaining(buffRemaining)
    || !hasExactKeys(buffRemaining, BUFF_KEYS)
    || !isItemCounts(value.itemCounts)
    || !hasExactKeys(value.itemCounts, BUFF_KEYS)
    || !isUnlockedItems(value.unlockedItems)
    || !hasExactKeys(value.unlockedItems, UNLOCK_KEYS)
    || typeof value.maxAltitude !== "number"
    || !Number.isFinite(value.maxAltitude)
    || value.maxAltitude < 0
    || !isNonNegativeSafeInteger(value.totalGoldTomatoes)) {
    return false;
  }
  return BUFF_KEYS.every((key) => activeBuffs[key] === (buffRemaining[key] > 0));
}

export function gameDataSnapshotsEqual(first: GameDataSnapshot, second: GameDataSnapshot): boolean {
  return JSON.stringify(first) === JSON.stringify(second);
}

function assertApiConfigured() {
  if (!gameDataApiBaseUrl) {
    throw new GameDataApiError("game_data_not_configured", "Game data API is not configured.");
  }
}

async function createAuthenticatedHeaders(user: User): Promise<Headers> {
  assertApiConfigured();
  const currentAppCheck = appCheck;
  if (!currentAppCheck) {
    throw new GameDataApiError("game_data_not_configured", "Firebase App Check is not configured.");
  }
  const [idToken, appCheckResult] = await Promise.all([
    user.getIdToken(),
    getAppCheckToken(currentAppCheck, false),
  ]);
  return new Headers({
    Authorization: `Bearer ${idToken}`,
    "Content-Type": "application/json",
    "X-Firebase-AppCheck": appCheckResult.token,
  });
}

async function readApiError(response: Response): Promise<GameDataApiError> {
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }
  const parsed = isRecord(payload) ? payload as ApiErrorResponse : null;
  return new GameDataApiError(
    typeof parsed?.code === "string" ? parsed.code : "game_data_request_failed",
    typeof parsed?.error === "string" ? parsed.error : "Game data request failed.",
  );
}

async function readGameDataResponse(response: Response): Promise<GameDataResponse> {
  const payload: unknown = await response.json();
  if (!isRecord(payload)) {
    throw new GameDataApiError("invalid_game_data_response", "Game data API returned an invalid response.");
  }
  if (payload.data === null && payload.revision === null) return { data: null, revision: null };
  if (!isGameDataSnapshot(payload.data)
    || !Number.isSafeInteger(payload.revision)
    || Number(payload.revision) < 1) {
    throw new GameDataApiError("invalid_game_data_response", "Game data API returned an invalid response.");
  }
  return { data: payload.data, revision: Number(payload.revision) };
}

export async function fetchAccountGameData(user: User): Promise<AccountGameData | null> {
  const headers = await createAuthenticatedHeaders(user);
  const response = await fetch(`${gameDataApiBaseUrl}/game-data`, {
    method: "GET",
    headers,
    cache: "no-store",
  });
  if (!response.ok) throw await readApiError(response);
  const result = await readGameDataResponse(response);
  return result.data && result.revision
    ? { data: result.data, revision: result.revision }
    : null;
}

export async function claimGuestGameData(user: User, data: GameDataSnapshot): Promise<AccountGameData> {
  const headers = await createAuthenticatedHeaders(user);
  const response = await fetch(`${gameDataApiBaseUrl}/game-data/claim`, {
    method: "POST",
    headers,
    body: JSON.stringify({ data }),
  });
  if (!response.ok) throw await readApiError(response);
  const result = await readGameDataResponse(response);
  if (!result.data || !result.revision) {
    throw new GameDataApiError("invalid_game_data_response", "Game data API returned an invalid response.");
  }
  return { data: result.data, revision: result.revision };
}

export async function saveAccountGameData(
  user: User,
  data: GameDataSnapshot,
  expectedRevision: number,
  reason: "sync" | "user_confirmed_replace",
): Promise<AccountGameData> {
  const headers = await createAuthenticatedHeaders(user);
  const response = await fetch(`${gameDataApiBaseUrl}/game-data`, {
    method: "PUT",
    headers,
    body: JSON.stringify({ data, expectedRevision, reason }),
  });
  if (!response.ok) throw await readApiError(response);
  const result = await readGameDataResponse(response);
  if (!result.data || !result.revision) {
    throw new GameDataApiError("invalid_game_data_response", "Game data API returned an invalid response.");
  }
  return { data: result.data, revision: result.revision };
}
