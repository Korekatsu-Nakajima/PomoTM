import { isSafeAltitude } from "./altitudeSafety.ts";

export const ALTITUDE_CHECKPOINT_INTERVAL_METERS = 500;

export type AltitudeCheckpointProgress = {
  currentAltitude: number;
  nextCheckpoint: number;
  progressPercentage: number;
};

export function getAltitudeCheckpointProgress(
  altitude: number,
): AltitudeCheckpointProgress {
  const currentAltitude = isSafeAltitude(altitude) && altitude > 0 ? altitude : 0;
  const nextCheckpoint = (
    Math.floor(currentAltitude / ALTITUDE_CHECKPOINT_INTERVAL_METERS) + 1
  ) * ALTITUDE_CHECKPOINT_INTERVAL_METERS;
  const progressPercentage = Math.min(
    100,
    Math.max(0, (currentAltitude / nextCheckpoint) * 100),
  );

  return {
    currentAltitude,
    nextCheckpoint,
    progressPercentage,
  };
}
