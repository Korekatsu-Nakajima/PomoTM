export interface SupplyIntervalScheduler<T> {
  set: (callback: () => void, intervalMs: number) => T;
  clear: (handle: T) => void;
}

export function shouldUseHighVolumeTomatoSupply(
  isDebugMode: boolean,
  debugSupplyEnabled: boolean,
  authorizedBoostEnabled: boolean,
) {
  return (isDebugMode && debugSupplyEnabled) || authorizedBoostEnabled;
}

export function replaceHighVolumeSupplyInterval<T>(
  current: T | null,
  enabled: boolean,
  onSupply: () => void,
  scheduler: SupplyIntervalScheduler<T>,
  intervalMs: number,
): T | null {
  if (current !== null) scheduler.clear(current);
  return enabled
    ? scheduler.set(onSupply, intervalMs)
    : null;
}
