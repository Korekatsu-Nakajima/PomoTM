import type { TomatoCounts } from "./config.ts";
import type { ActiveBuffs, BuffRemaining, ItemCounts, UnlockedItems } from "../types/game.ts";
import { isSafeAltitude } from "./altitudeSafety.ts";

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

export type GameDataSnapshotInspection = "valid" | "altitude-anomaly" | "invalid";

export function inspectGameDataSnapshot(value: unknown): GameDataSnapshotInspection {
  if (!isGameDataSnapshot(value)) return "invalid";
  return isSafeAltitude(value.maxAltitude) ? "valid" : "altitude-anomaly";
}

export function isSafeGameDataSnapshot(value: unknown): value is GameDataSnapshot {
  return inspectGameDataSnapshot(value) === "valid";
}

export function gameDataSnapshotsEqual(first: GameDataSnapshot, second: GameDataSnapshot): boolean {
  return JSON.stringify(first) === JSON.stringify(second);
}
