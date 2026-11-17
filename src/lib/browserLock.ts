export type LockStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

type LeaseRecord = {
  version: 1;
  owner: string;
  expiresAt: number;
};

type BrowserLocks = {
  request<T>(name: string, callback: () => Promise<T>): Promise<T>;
};

export type BrowserLockOptions = {
  locks?: BrowserLocks | null;
};

const DEFAULT_LEASE_MILLISECONDS = 15_000;

function parseLease(value: string | null): LeaseRecord | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value) as Partial<LeaseRecord>;
    if (parsed.version !== 1
      || typeof parsed.owner !== "string"
      || !Number.isFinite(parsed.expiresAt)) return null;
    return parsed as LeaseRecord;
  } catch {
    return null;
  }
}

export function tryAcquireStorageLease(
  storage: LockStorage,
  key: string,
  owner: string,
  now: number,
  leaseMilliseconds = DEFAULT_LEASE_MILLISECONDS,
): boolean {
  const current = parseLease(storage.getItem(key));
  if (current && current.owner !== owner && current.expiresAt > now) return false;
  const candidate: LeaseRecord = {
    version: 1,
    owner,
    expiresAt: now + leaseMilliseconds,
  };
  storage.setItem(key, JSON.stringify(candidate));
  const confirmed = parseLease(storage.getItem(key));
  return confirmed?.owner === owner && confirmed.expiresAt === candidate.expiresAt;
}

export function renewStorageLease(
  storage: LockStorage,
  key: string,
  owner: string,
  now: number,
  leaseMilliseconds = DEFAULT_LEASE_MILLISECONDS,
): boolean {
  const current = parseLease(storage.getItem(key));
  if (current?.owner !== owner || current.expiresAt <= now) return false;
  return tryAcquireStorageLease(storage, key, owner, now, leaseMilliseconds);
}

export function releaseStorageLease(storage: LockStorage, key: string, owner: string): void {
  if (parseLease(storage.getItem(key))?.owner === owner) storage.removeItem(key);
}

export async function withExclusiveBrowserLock<T>(
  name: string,
  task: () => Promise<T>,
  options: BrowserLockOptions = {},
): Promise<T> {
  const runtimeLocks = options.locks === undefined
    ? ((globalThis.navigator as Navigator & { locks?: BrowserLocks }).locks ?? null)
    : options.locks;
  if (runtimeLocks) return runtimeLocks.request(name, task);
  throw new Error(`Web Locks API is required for protected browser mutation: ${name}`);
}
