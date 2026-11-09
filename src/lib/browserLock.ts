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
  storage?: LockStorage;
  locks?: BrowserLocks | null;
  now?: () => number;
  sleep?: (milliseconds: number) => Promise<void>;
  leaseMilliseconds?: number;
  timeoutMilliseconds?: number;
  owner?: string;
};

const LEASE_PREFIX = "pomotm:lock:v1:";
const DEFAULT_LEASE_MILLISECONDS = 15_000;
const DEFAULT_TIMEOUT_MILLISECONDS = 10_000;

function randomOwner(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  }
}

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

  const storage = options.storage ?? globalThis.localStorage;
  const now = options.now ?? Date.now;
  const sleep = options.sleep ?? ((milliseconds: number) => new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  }));
  const leaseMilliseconds = options.leaseMilliseconds ?? DEFAULT_LEASE_MILLISECONDS;
  const timeoutMilliseconds = options.timeoutMilliseconds ?? DEFAULT_TIMEOUT_MILLISECONDS;
  const owner = options.owner ?? randomOwner();
  const key = `${LEASE_PREFIX}${name}`;
  const deadline = now() + timeoutMilliseconds;

  while (!tryAcquireStorageLease(storage, key, owner, now(), leaseMilliseconds)) {
    if (now() >= deadline) throw new Error(`Timed out waiting for browser lock: ${name}`);
    await sleep(50);
  }

  const heartbeat = setInterval(() => {
    try {
      renewStorageLease(storage, key, owner, now(), leaseMilliseconds);
    } catch {
      // The task performs its own ownership checks before destructive cleanup.
    }
  }, Math.max(250, Math.floor(leaseMilliseconds / 3)));

  try {
    return await task();
  } finally {
    clearInterval(heartbeat);
    try {
      releaseStorageLease(storage, key, owner);
    } catch {
      // An expired or replaced lease must never be removed by its former owner.
    }
  }
}
