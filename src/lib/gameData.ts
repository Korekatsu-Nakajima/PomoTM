"use client";

import { getToken as getAppCheckToken } from "firebase/app-check";
import type { User } from "firebase/auth";
import { appCheck } from "@/lib/firebase";
import {
  gameDataSnapshotsEqual,
  inspectGameDataSnapshot,
  isGameDataSnapshot,
  isSafeGameDataSnapshot,
  type GameDataSnapshot,
  type GameDataSnapshotInspection,
} from "@/lib/gameDataSnapshot";

export {
  gameDataSnapshotsEqual,
  inspectGameDataSnapshot,
  isGameDataSnapshot,
  isSafeGameDataSnapshot,
  type GameDataSnapshot,
  type GameDataSnapshotInspection,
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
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
  if (!isSafeGameDataSnapshot(data)) {
    throw new GameDataApiError("invalid_game_data", "Game data contains an unsafe altitude.");
  }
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
  if (!isSafeGameDataSnapshot(data)) {
    throw new GameDataApiError("invalid_game_data", "Game data contains an unsafe altitude.");
  }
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
