export function canUseBoostMode(isPremium: boolean, gameDataReady: boolean) {
  return isPremium && gameDataReady;
}
