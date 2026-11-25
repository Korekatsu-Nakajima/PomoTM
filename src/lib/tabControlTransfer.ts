import type { TimerMode } from "@/lib/config";
import type { TimerDurations } from "@/lib/timerPresets";

export const GAME_WRITER_LOCK_NAME = "pomotm-game-data-writer";
export const GAME_CONTROL_CHANNEL_NAME = "pomotm-game-control-transfer";
export const GAME_CONTROL_RESERVATION_MS = 30_000;

export type ControlTransferReservation = {
  requesterTabId: string;
  expiresAt: number;
};

export function shouldYieldToReservedTransfer(
  reservation: ControlTransferReservation | null,
  tabId: string,
  now: number,
): boolean {
  return Boolean(reservation
    && reservation.expiresAt > now
    && reservation.requesterTabId !== tabId);
}

export type TimerControlState = {
  version: 1;
  mode: TimerMode;
  remaining: number;
  running: boolean;
  durations: TimerDurations;
  autoLoopEnabled: boolean;
  PomoSessionStarted: boolean;
  PomoSessionEligible: boolean;
};

export type GameControlTransferPayload = {
  version: 1;
  ownerHash: string | null;
  timer: TimerControlState;
  boostModeEnabled: boolean;
};

export type GameControlTransferFailure = "busy" | "save-failed" | "timeout" | "unsafe-state";

export type GameControlMessage =
  | { type: "request"; requestId: string; requesterTabId: string }
  | { type: "prepare"; requestId: string; requesterTabId: string; expiresAt: number }
  | { type: "ready"; requestId: string; requesterTabId: string }
  | { type: "handoff"; requestId: string; requesterTabId: string; payload: GameControlTransferPayload }
  | { type: "acquired"; requestId: string; requesterTabId: string }
  | { type: "cancel"; requestId: string; requesterTabId: string }
  | { type: "rejected"; requestId: string; requesterTabId: string; reason: GameControlTransferFailure };

const isPositiveDuration = (value: unknown) => Number.isSafeInteger(value) && Number(value) > 0 && Number(value) <= 24 * 60 * 60;

export function isTimerControlState(value: unknown): value is TimerControlState {
  if (!value || typeof value !== "object") return false;
  const state = value as Partial<TimerControlState>;
  return state.version === 1
    && (state.mode === "Pomo" || state.mode === "break")
    && Number.isSafeInteger(state.remaining)
    && Number(state.remaining) >= 0
    && isPositiveDuration(state.durations?.Pomo)
    && isPositiveDuration(state.durations?.break)
    && Number(state.remaining) <= Number(state.durations?.[state.mode])
    && typeof state.running === "boolean"
    && typeof state.autoLoopEnabled === "boolean"
    && typeof state.PomoSessionStarted === "boolean"
    && typeof state.PomoSessionEligible === "boolean";
}

export function isGameControlTransferPayload(value: unknown): value is GameControlTransferPayload {
  if (!value || typeof value !== "object") return false;
  const payload = value as Partial<GameControlTransferPayload>;
  return payload.version === 1
    && (payload.ownerHash === null || typeof payload.ownerHash === "string")
    && typeof payload.boostModeEnabled === "boolean"
    && isTimerControlState(payload.timer);
}

export function isGameControlMessage(value: unknown): value is GameControlMessage {
  if (!value || typeof value !== "object") return false;
  const message = value as Partial<GameControlMessage>;
  if (typeof message.type !== "string"
    || typeof message.requestId !== "string"
    || typeof message.requesterTabId !== "string") return false;
  if (message.type === "prepare") {
    return Number.isFinite(message.expiresAt) && Number(message.expiresAt) > 0;
  }
  if (message.type === "handoff") return isGameControlTransferPayload(message.payload);
  if (message.type === "rejected") {
    return ["busy", "save-failed", "timeout", "unsafe-state"].includes(String(message.reason));
  }
  return ["request", "ready", "acquired", "cancel"].includes(message.type);
}
