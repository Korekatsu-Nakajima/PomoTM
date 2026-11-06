export const BOOST_CARRIER_POLICY = Object.freeze({
  maxConcurrentCarriers: 3,
  entryDurationMs: 2_200,
  hoverDurationMinMs: 12_000,
  hoverDurationMaxMs: 20_000,
  exitDurationMs: 3_000,
  dropsTomatoes: false,
});

export function canUseBoostMode(isPremium: boolean, gameDataReady: boolean) {
  return isPremium && gameDataReady;
}

export function shouldShowBoostCarriers(
  authorizedBoostEnabled: boolean,
  isTimerRunning: boolean,
  pageHidden: boolean,
) {
  return authorizedBoostEnabled && isTimerRunning && !pageHidden;
}
