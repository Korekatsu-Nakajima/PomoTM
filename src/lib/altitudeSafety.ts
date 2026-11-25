export const MAX_SAFE_ALTITUDE_METERS = 1_000_000;
export const MAX_SAFE_ALTITUDE_CHANGE_METERS = 10_000;

export type AltitudeBodyGeometry = {
  position: { x: number; y: number };
  bounds: {
    min: { x: number; y: number };
    max: { x: number; y: number };
  };
};

export function isSafeAltitude(value: unknown): value is number {
  return typeof value === "number"
    && Number.isFinite(value)
    && value >= 0
    && value <= MAX_SAFE_ALTITUDE_METERS;
}

export function isSafeAltitudeTransition(previous: number, next: number): boolean {
  return isSafeAltitude(previous)
    && isSafeAltitude(next)
    && Math.abs(next - previous) < MAX_SAFE_ALTITUDE_CHANGE_METERS;
}

export function altitudeFromSurfaceY(canvasHeight: number, surfaceY: number): number | null {
  if (!Number.isFinite(canvasHeight) || canvasHeight <= 0 || !Number.isFinite(surfaceY)) return null;
  const altitude = Math.max(0, Math.floor((canvasHeight - surfaceY) * 0.5));
  return isSafeAltitude(altitude) ? altitude : null;
}

export function isSafeAltitudeBodyGeometry(
  body: AltitudeBodyGeometry,
  canvasHeight: number,
): boolean {
  const values = [
    body.position.x,
    body.position.y,
    body.bounds.min.x,
    body.bounds.min.y,
    body.bounds.max.x,
    body.bounds.max.y,
  ];
  if (!values.every(Number.isFinite)) return false;
  if (body.bounds.min.x > body.bounds.max.x || body.bounds.min.y > body.bounds.max.y) return false;
  if (body.position.x < body.bounds.min.x || body.position.x > body.bounds.max.x) return false;
  if (body.position.y < body.bounds.min.y || body.position.y > body.bounds.max.y) return false;
  return altitudeFromSurfaceY(canvasHeight, body.bounds.min.y) !== null;
}
